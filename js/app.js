/**
 * GradeYard v1.3.1 — Offline-First Mobile PWA Application Controller (Harrison AI Agents / Harrison Arbitrage LLC)
 * Implements all 7 Phase-1 screens + v1.1 Fixed 5-Gal Bucket Reticle
 * and Photo Tap-to-Count Yard Material Inventory.
 */

import {
  initDatabase,
  getProfile,
  saveProfile,
  DEFAULT_LOGO_BASE64,
  getAllMaterials,
  saveMaterial,
  deleteMaterial,
  getAllUnitItems,
  saveUnitItem,
  deleteUnitItem,
  getAllJobsites,
  saveJobsite,
  deleteJobsite,
  getAllVolumeScans,
  saveVolumeScan,
  deleteVolumeScan,
  getAllItemCounts,
  saveItemCount,
  deleteItemCount,
  getAllSlopeRuns,
  saveSlopeRun,
  deleteSlopeRun,
  getAllUtilityPins,
  saveUtilityPin,
  deleteUtilityPin,
  exportDatabaseJSON,
  restoreDatabaseJSON,
  resetDemoData
} from './db.js';

import {
  BUCKET_5GAL_HEIGHT_FT,
  calcMaterialEstimate,
  angleToGradePct,
  angleToPitchInPerFt,
  formatPitchFraction,
  calcElevationDropFt,
  classifyGradeStatus,
  haversineDistanceFt,
  latLngOffsetFt
} from './math-engine.js';

import {
  SlopeSensorController,
  GpsWatcher,
  WakeLockController,
  GPS_ACCURACY_WARN_FT,
  getSingleGpsFix,
  compressImageFile,
  compressSquareLogoFile
} from './sensors.js';

import {
  UTILITY_META,
  LEGAL_811_NOTICE,
  buildBrandedPdfBlob,
  shareOrDownloadPdf
} from './pdf-export.js';

/* Fixed 5-Gallon Bucket Reticle Constants (v1.1) */
const BUCKET_RETICLE_HEIGHT_PCT = 24; // 24% of viewfinder height = 14.5 in (1.2083 ft)
const BASELINE_FLOOR_Y_PCT = 88;      // Floor reference line at 88% from top (bottom: 12%)

/* ==================== Application State ==================== */
const state = {
  screen: 'jobs', // jobs | job-detail | volume | slope | pins | pdf-export | settings
  activeJobId: null,
  profile: null,
  materials: [],
  unitItems: [],
  jobsites: [],
  allScans: [],
  allCounts: [],
  allRuns: [],
  allPins: [],

  // Screen 1 filters
  searchQuery: '',
  statusFilter: 'All',

  // Screen 3 Materials tab sub-mode: 'bulk' | 'count'
  matTabMode: 'bulk',

  // Screen 3A Bulk Volume Estimator state
  vol: {
    label: '',
    shapeType: 'cone',
    inputMode: 'manual', // manual | camera
    dimensions: {
      d: 14,
      d_bottom: 16,
      d_top: 8,
      h: 5,
      l: 40,
      w_top: 2,
      w_bottom: 1.5,
      depth: 2
    },
    materialKey: 'crushed_stone_57',
    density: 2800,
    swellPct: 15,
    unitPrice: 42.0,
    priceUnit: 'ton',
    truckCapacity: 15,
    photoDataUrl: null,
    // v1.1 Fixed Bucket Reticle + Single Target Line + Zoom
    measTopPct: 36, // Single horizontal amber line (5%..86%)
    cameraZoom: 1.0,
    cameraStream: null,
    cameraBgUrl: null
  },

  // Screen 3B Discrete Yard Item Counter state (v1.1)
  cnt: {
    label: '',
    itemKey: 'rcp_18_8ft',
    unitType: 'joint',
    unitLengthFt: 8,
    unitPrice: 265.0,
    count: 0,
    notes: '',
    photoDataUrl: null,
    markers: [] // [{ xPct, yPct, num }]
  },

  // Screen 4 Slope HUD state
  slope: {
    sensorState: 'idle',
    sensorMsg: 'Tap "Enable Motion Sensors" to start live IMU HUD',
    axis: 'beta',
    simMode: false,
    simDeg: 0.92,
    smoothDeg: 0,
    rawDeg: 0,
    tareOffsetDeg: 0,
    wakeActive: false,
    runActive: false,
    runLabel: '',
    startPoint: null,
    lastFix: null,
    gpsDistFt: 0,
    manualDistFt: '',
    samples: []
  },

  // Screen 5 Utility Pins state
  pins: {
    selectedType: 'water'
  },

  // Screen 6 PDF Export options
  pdfOpts: {
    includeVolumes: true,
    includeCounts: true,
    includeSlopes: true,
    includePins: true,
    includePhotos: true
  }
};

/* ==================== Hardware Controllers ==================== */
let slopeController = null;
let gpsWatcher = null;
let wakeLock = null;
let toastTimer = null;

/* ==================== Utilities ==================== */
function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtMoney(n) {
  return '$' + (Number(n) || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function fmtRelDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
    ' ' +
    d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function openModal(html) {
  const backdrop = document.getElementById('modal-backdrop');
  const sheet = document.getElementById('modal-sheet');
  sheet.innerHTML = html;
  backdrop.classList.add('open');
  backdrop.setAttribute('aria-hidden', 'false');
}

function closeModal() {
  const backdrop = document.getElementById('modal-backdrop');
  backdrop.classList.remove('open');
  backdrop.setAttribute('aria-hidden', 'true');
  document.getElementById('modal-sheet').innerHTML = '';
}

function stopCameraStream() {
  if (state.vol.cameraStream) {
    for (const track of state.vol.cameraStream.getTracks()) {
      track.stop();
    }
    state.vol.cameraStream = null;
  }
}

/**
 * Renders numbered count markers directly onto a JPEG Data URL for permanent PDF/record storage.
 */
function burnMarkersOntoPhoto(dataUrl, markers) {
  return new Promise((resolve) => {
    if (!dataUrl || !markers || markers.length === 0) {
      resolve(dataUrl || null);
      return;
    }
    const img = new Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const radius = Math.max(14, Math.round(Math.min(img.width, img.height) * 0.024));
      ctx.font = `900 ${Math.round(radius * 1.15)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const m of markers) {
        const x = (m.xPct / 100) * img.width;
        const y = (m.yPct / 100) * img.height;
        ctx.fillStyle = '#c5a059';
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = Math.max(2, Math.round(radius * 0.18));
        ctx.strokeStyle = '#2b4c6f';
        ctx.stroke();

        ctx.fillStyle = '#0d0d0d';
        ctx.fillText(String(m.num), x, y + 1);
      }

      resolve(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.src = dataUrl;
  });
}

/* ==================== Data Refresh ==================== */
async function refreshData() {
  const [profile, materials, unitItems, jobsites, allScans, allCounts, allRuns, allPins] =
    await Promise.all([
      getProfile(),
      getAllMaterials(),
      getAllUnitItems(),
      getAllJobsites(),
      getAllVolumeScans(),
      getAllItemCounts(),
      getAllSlopeRuns(),
      getAllUtilityPins()
    ]);

  state.profile = profile;
  state.materials = materials;
  state.unitItems = unitItems;
  state.jobsites = jobsites;
  state.allScans = allScans;
  state.allCounts = allCounts;
  state.allRuns = allRuns;
  state.allPins = allPins;

  if (state.profile) {
    state.vol.truckCapacity = Number(state.profile.truck_capacity_yd3) || 15;
  }
  if (!state.materials.some((m) => m.key === state.vol.materialKey) && state.materials.length > 0) {
    applyMaterialToVol(state.materials[0]);
  }
  if (!state.unitItems.some((u) => u.key === state.cnt.itemKey) && state.unitItems.length > 0) {
    applyUnitItemToCounter(state.unitItems[0]);
  }
  updateHeader();
}

function applyMaterialToVol(mat) {
  if (!mat) return;
  state.vol.materialKey = mat.key;
  state.vol.density = Number(mat.density_lbs_yd3) || 2800;
  state.vol.swellPct = Number(mat.swell_pct) || 0;
  state.vol.unitPrice = Number(mat.unit_price) || 0;
  state.vol.priceUnit = mat.price_unit === 'yd3' ? 'yd3' : 'ton';
}

function applyUnitItemToCounter(item) {
  if (!item) return;
  state.cnt.itemKey = item.key;
  state.cnt.unitType = item.unit_type || 'ea';
  state.cnt.unitLengthFt = Number(item.unit_length_ft) || 0;
  state.cnt.unitPrice = Number(item.unit_price) || 0;
}

function updateHeader() {
  const activeCount = state.jobsites.filter((j) => (j.status || 'Active') === 'Active').length;
  const countEl = document.getElementById('header-job-count');
  if (countEl) countEl.textContent = `${activeCount} Active`;

  const backBtn = document.getElementById('btn-header-back');
  const titleEl = document.getElementById('header-title');
  const isSubScreen = ['job-detail', 'pins', 'pdf-export'].includes(state.screen);
  if (backBtn) backBtn.hidden = !isSubScreen;

  const titles = {
    jobs: 'GradeYard',
    'job-detail': 'Jobsite Details',
    volume: state.matTabMode === 'count' ? 'Yard Item Counter' : 'Volume Estimator',
    slope: 'Slope & Drainage HUD',
    pins: 'Buried-Line Pins',
    'pdf-export': 'Branded PDF Export',
    settings: 'Settings & Catalogs'
  };
  if (titleEl) titleEl.textContent = titles[state.screen] || 'GradeYard';

  const tabMap = {
    jobs: 'jobs',
    'job-detail': 'jobs',
    pins: 'jobs',
    'pdf-export': 'jobs',
    volume: 'volume',
    slope: 'slope',
    settings: 'settings'
  };
  const activeTab = tabMap[state.screen] || 'jobs';
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });
}

function updateNetworkPill() {
  const online = navigator.onLine;
  const dot = document.getElementById('header-net-dot');
  const label = document.getElementById('header-net-label');
  if (dot) dot.classList.toggle('offline', !online);
  if (label) label.textContent = online ? 'Online' : 'Offline';
}

/* ==================== Navigation ==================== */
function navigate(screen, opts = {}) {
  if (state.screen === 'volume' && screen !== 'volume') {
    stopCameraStream();
  }
  if (opts.jobId !== undefined) {
    state.activeJobId = opts.jobId;
  }
  if (opts.matTabMode) {
    state.matTabMode = opts.matTabMode;
  }
  state.screen = screen;
  updateHeader();
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ==================== Master Render ==================== */
function render() {
  const main = document.getElementById('app-main');
  if (!main) return;

  switch (state.screen) {
    case 'jobs':
      renderDashboard(main);
      break;
    case 'job-detail':
      renderJobDetail(main);
      break;
    case 'volume':
      renderMaterialsScreen(main);
      break;
    case 'slope':
      renderSlopeScreen(main);
      break;
    case 'pins':
      renderPinsScreen(main);
      break;
    case 'pdf-export':
      renderPdfScreen(main);
      break;
    case 'settings':
      renderSettingsScreen(main);
      break;
    default:
      renderDashboard(main);
  }
}

/* ==========================================================================
   SCREEN 1: JOBSITE DASHBOARD
   ========================================================================== */
function renderDashboard(main) {
  const q = state.searchQuery.trim().toLowerCase();
  const filtered = state.jobsites.filter((job) => {
    const status = job.status || 'Active';
    if (state.statusFilter !== 'All' && status !== state.statusFilter) return false;
    if (!q) return true;
    return (
      (job.name || '').toLowerCase().includes(q) ||
      (job.client_name || '').toLowerCase().includes(q) ||
      (job.address || '').toLowerCase().includes(q)
    );
  });

  const jobCardsHtml =
    filtered.length === 0
      ? `<div class="card" style="text-align:center; padding:26px 16px;">
           <p style="font-weight:800; margin:0 0 6px;">No jobsites found</p>
           <p class="muted" style="margin:0 0 14px;">Tap "+ New Jobsite" below or load Demo Data in Settings.</p>
           <button type="button" class="btn btn-primary" id="btn-empty-new-job">+ Create First Jobsite</button>
         </div>`
      : filtered
          .map((job) => {
            const scans = state.allScans.filter((s) => s.jobsite_id === job.id);
            const counts = state.allCounts.filter((c) => c.jobsite_id === job.id);
            const runs = state.allRuns.filter((r) => r.jobsite_id === job.id);
            const pins = state.allPins.filter((p) => p.jobsite_id === job.id);
            const totalYd3 = scans.reduce((acc, s) => acc + (Number(s.volume_yd3) || 0), 0);
            const totalUnits = counts.reduce((acc, c) => acc + (Number(c.count) || 0), 0);
            const status = job.status || 'Active';
            const badgeCls =
              status === 'Active'
                ? 'badge-active'
                : status === 'Bidded'
                ? 'badge-bidded'
                : 'badge-archived';

            return `
              <article class="job-card" data-open-job="${esc(job.id)}" tabindex="0" role="button">
                <div class="job-card-top">
                  <div>
                    <h3 class="job-card-title">${esc(job.name)}</h3>
                    <div class="muted">${esc(job.client_name || 'No client')}${
                      job.address ? ` &bull; ${esc(job.address)}` : ''
                    }</div>
                  </div>
                  <span class="badge ${badgeCls}">${esc(status)}</span>
                </div>
                <div class="module-chips">
                  <span class="chip">Vol: ${totalYd3.toFixed(1)} yd&sup3;</span>
                  <span class="chip">Items: ${totalUnits}</span>
                  <span class="chip">Slope: ${runs.length}</span>
                  <span class="chip">Pins: ${pins.length}</span>
                  <span class="chip" style="margin-left:auto;">${esc(fmtRelDate(job.updated_at))}</span>
                </div>
              </article>
            `;
          })
          .join('');

  main.innerHTML = `
    <div class="btn-row-3" style="margin-bottom:14px;">
      <button type="button" class="quick-btn" id="btn-quick-slope">
        <svg width="24" height="24"><use href="#ico-slope" /></svg>
        <span>Slope HUD</span>
      </button>
      <button type="button" class="quick-btn amber" id="btn-quick-count">
        <span style="font-size:1.3rem; font-weight:900;">#123</span>
        <span>Item Counter</span>
      </button>
      <button type="button" class="quick-btn amber" id="btn-quick-volume">
        <svg width="24" height="24"><use href="#ico-volume" /></svg>
        <span>Bulk Volume</span>
      </button>
    </div>

    <div class="field-group">
      <label for="job-search" class="sr-only">Search jobsites</label>
      <input
        id="job-search"
        class="input"
        type="search"
        placeholder="Search client, jobsite, or address..."
        value="${esc(state.searchQuery)}"
      />
    </div>

    <div class="filter-pills" role="tablist" aria-label="Filter jobsites">
      ${['All', 'Active', 'Bidded', 'Archived']
        .map(
          (st) => `
          <button
            type="button"
            class="pill-btn ${state.statusFilter === st ? 'active' : ''}"
            data-filter-status="${st}"
          >${st === 'All' ? 'All Jobs' : st}</button>`
        )
        .join('')}
    </div>

    <section aria-label="Jobsites">${jobCardsHtml}</section>

    <button type="button" class="fab" id="btn-fab-new-job">+ New Jobsite</button>
  `;

  document.getElementById('btn-quick-slope').onclick = () =>
    navigate('slope', { jobId: null });
  document.getElementById('btn-quick-count').onclick = () =>
    navigate('volume', { jobId: null, matTabMode: 'count' });
  document.getElementById('btn-quick-volume').onclick = () =>
    navigate('volume', { jobId: null, matTabMode: 'bulk' });
  document.getElementById('btn-fab-new-job').onclick = openNewJobsiteModal;

  const emptyBtn = document.getElementById('btn-empty-new-job');
  if (emptyBtn) emptyBtn.onclick = openNewJobsiteModal;

  const searchInput = document.getElementById('job-search');
  searchInput.oninput = (e) => {
    state.searchQuery = e.target.value;
    renderDashboard(main);
    const refocus = document.getElementById('job-search');
    if (refocus) {
      refocus.focus();
      refocus.setSelectionRange(refocus.value.length, refocus.value.length);
    }
  };

  main.querySelectorAll('[data-filter-status]').forEach((btn) => {
    btn.onclick = () => {
      state.statusFilter = btn.dataset.filterStatus;
      renderDashboard(main);
    };
  });

  main.querySelectorAll('[data-open-job]').forEach((card) => {
    card.onclick = () => navigate('job-detail', { jobId: card.dataset.openJob });
  });
}

function openNewJobsiteModal() {
  openModal(`
    <div class="modal-header">
      <h2>+ New Jobsite</h2>
      <button type="button" class="btn btn-sm" id="modal-close-btn">Close</button>
    </div>
    <form id="new-job-form">
      <div class="field-group">
        <label for="nj-name">Jobsite Name *</label>
        <input id="nj-name" class="input" required placeholder="e.g., Driveway & Yard Count" />
      </div>
      <div class="form-grid-2">
        <div class="field-group">
          <label for="nj-client">Client Name</label>
          <input id="nj-client" class="input" placeholder="e.g., J. Miller" />
        </div>
        <div class="field-group">
          <label for="nj-phone">Client Phone</label>
          <input id="nj-phone" class="input" type="tel" placeholder="(410) 555-0100" />
        </div>
      </div>
      <div class="field-group">
        <label for="nj-address">Site Address / Locality</label>
        <input id="nj-address" class="input" placeholder="Street, City, State" />
      </div>
      <div class="field-group">
        <label for="nj-status">Status</label>
        <select id="nj-status" class="select">
          <option value="Active">Active</option>
          <option value="Bidded">Bidded</option>
          <option value="Archived">Archived</option>
        </select>
      </div>
      <button type="submit" class="btn btn-primary btn-field btn-block">Create &amp; Open Jobsite</button>
    </form>
  `);

  document.getElementById('modal-close-btn').onclick = closeModal;
  document.getElementById('new-job-form').onsubmit = async (e) => {
    e.preventDefault();
    const created = await saveJobsite({
      name: document.getElementById('nj-name').value,
      client_name: document.getElementById('nj-client').value,
      client_phone: document.getElementById('nj-phone').value,
      address: document.getElementById('nj-address').value,
      status: document.getElementById('nj-status').value
    });
    await refreshData();
    closeModal();
    showToast(`Created "${created.name}"`);
    navigate('job-detail', { jobId: created.id });
  };
}

/* ==========================================================================
   SCREEN 2: NEW / ACTIVE JOBSITE CONTAINER
   ========================================================================== */
function renderJobDetail(main) {
  const job = state.jobsites.find((j) => j.id === state.activeJobId);
  if (!job) {
    navigate('jobs');
    return;
  }

  const scans = state.allScans.filter((s) => s.jobsite_id === job.id);
  const counts = state.allCounts.filter((c) => c.jobsite_id === job.id);
  const runs = state.allRuns.filter((r) => r.jobsite_id === job.id);
  const pins = state.allPins.filter((p) => p.jobsite_id === job.id);

  const totalYd3 = scans.reduce((a, s) => a + (Number(s.volume_yd3) || 0), 0);
  const totalTons = scans.reduce((a, s) => a + (Number(s.tons) || 0), 0);
  const totalVolCost = scans.reduce((a, s) => a + (Number(s.cost_est) || 0), 0);

  const totalUnits = counts.reduce((a, c) => a + (Number(c.count) || 0), 0);
  const totalLf = counts.reduce((a, c) => a + (Number(c.total_lf) || 0), 0);
  const totalCountCost = counts.reduce((a, c) => a + (Number(c.total_cost) || 0), 0);

  const passCount = runs.filter((r) => r.status === 'PASS').length;
  const cautionCount = runs.filter((r) => r.status === 'CAUTION').length;
  const failCount = runs.filter((r) => r.status === 'FAIL').length;

  const pinPhotos = pins.filter((p) => p.photo_data).slice(0, 4);
  const pinTypes = [...new Set(pins.map((p) => p.utility_type))];

  const centroidText =
    job.centroid && job.centroid.lat != null
      ? `${job.centroid.lat.toFixed(5)}, ${job.centroid.lng.toFixed(5)} (±${Number(
          job.centroid.accuracy || 0
        ).toFixed(1)} ft)`
      : 'Tap to acquire GPS Centroid';

  main.innerHTML = `
    <div class="card">
      <div class="field-group">
        <label for="jd-name">Jobsite Title</label>
        <input id="jd-name" class="input" value="${esc(job.name)}" />
      </div>
      <div class="form-grid-2">
        <div class="field-group">
          <label for="jd-client">Client Name</label>
          <input id="jd-client" class="input" value="${esc(job.client_name)}" />
        </div>
        <div class="field-group">
          <label for="jd-status">Status</label>
          <select id="jd-status" class="select">
            ${['Active', 'Bidded', 'Archived']
              .map(
                (st) =>
                  `<option value="${st}" ${
                    (job.status || 'Active') === st ? 'selected' : ''
                  }>${st}</option>`
              )
              .join('')}
          </select>
        </div>
      </div>
      <div class="form-grid-2">
        <div class="field-group">
          <label for="jd-phone">Client Phone</label>
          <input id="jd-phone" class="input" type="tel" value="${esc(job.client_phone)}" />
        </div>
        <div class="field-group">
          <label for="jd-address">Address / Locality</label>
          <input id="jd-address" class="input" value="${esc(job.address)}" />
        </div>
      </div>

      <button type="button" class="gps-pill" id="btn-acquire-centroid">
        <span>
          <strong>GPS Centroid:</strong><br />
          <span class="muted" id="centroid-readout">${esc(centroidText)}</span>
        </span>
        <span class="badge badge-bidded">Lock GPS</span>
      </button>
    </div>

    <p class="section-label">Field Modules</p>

    <button type="button" class="module-nav-card" id="nav-mod-count">
      <div>
        <div class="module-nav-title">Yard Item Counter (Pipe, Posts, Conduit)</div>
        <div class="module-nav-meta">
          ${counts.length} tall${counts.length === 1 ? 'y' : 'ies'} &bull;
          <strong>${totalUnits} units</strong>${totalLf > 0 ? ` &bull; ${totalLf.toFixed(0)} LF` : ''} &bull;
          ${fmtMoney(totalCountCost)}
        </div>
      </div>
      <span style="font-size:1.4rem; font-weight:900;">&rsaquo;</span>
    </button>

    <button type="button" class="module-nav-card" id="nav-mod-volume">
      <div>
        <div class="module-nav-title">Bulk Volume &amp; Stockpiles</div>
        <div class="module-nav-meta">
          ${scans.length} scan${scans.length === 1 ? '' : 's'} &bull;
          <strong>${totalYd3.toFixed(1)} yd&sup3;</strong> &bull;
          ${totalTons.toFixed(1)} tons &bull; ${fmtMoney(totalVolCost)}
        </div>
      </div>
      <span style="font-size:1.4rem; font-weight:900;">&rsaquo;</span>
    </button>

    <button type="button" class="module-nav-card" id="nav-mod-slope">
      <div>
        <div class="module-nav-title">Slope &amp; Drainage Runs</div>
        <div class="module-nav-meta">
          ${runs.length} run${runs.length === 1 ? '' : 's'} &bull;
          <span style="color:#15803D; font-weight:800;">${passCount} PASS</span> /
          <span style="color:#B45309; font-weight:800;">${cautionCount} CAUT</span> /
          <span style="color:#B91C1C; font-weight:800;">${failCount} FAIL</span>
        </div>
      </div>
      <span style="font-size:1.4rem; font-weight:900;">&rsaquo;</span>
    </button>

    <button type="button" class="module-nav-card" id="nav-mod-pins">
      <div style="min-width:0;">
        <div class="module-nav-title">Buried Utility Pins &amp; Trench Photos</div>
        <div class="module-nav-meta">
          ${pins.length} pin${pins.length === 1 ? '' : 's'}${
            pinTypes.length
              ? ' &bull; ' +
                pinTypes.map((t) => (UTILITY_META[t] ? UTILITY_META[t].label : t)).join(', ')
              : ''
          }
        </div>
        ${
          pinPhotos.length
            ? `<div class="thumb-strip">${pinPhotos
                .map((p) => `<img src="${p.photo_data}" alt="Trench photo" />`)
                .join('')}</div>`
            : ''
        }
      </div>
      <span style="font-size:1.4rem; font-weight:900;">&rsaquo;</span>
    </button>

    <div class="card">
      <div class="field-group" style="margin-bottom:4px;">
        <label for="jd-notes">Job Notes (Auto-saved to IndexedDB)</label>
        <textarea id="jd-notes" class="textarea" placeholder="Drainage tie-ins, pipe stacks, gate codes, quarry ticket notes...">${esc(
          job.notes
        )}</textarea>
      </div>
      <div class="muted" id="notes-save-status">Saved locally</div>
    </div>

    <div class="sticky-bottom-cta">
      <button type="button" class="btn btn-primary btn-field btn-block" id="btn-open-pdf">
        Preview &amp; Export Branded PDF
      </button>
    </div>

    <div style="margin-top:16px; text-align:center;">
      <button type="button" class="btn btn-danger btn-sm" id="btn-delete-job">Delete Jobsite</button>
    </div>
  `;

  let saveTimer = null;
  const persistJob = async () => {
    const updated = {
      ...job,
      name: document.getElementById('jd-name').value || 'Untitled Jobsite',
      client_name: document.getElementById('jd-client').value,
      client_phone: document.getElementById('jd-phone').value,
      address: document.getElementById('jd-address').value,
      status: document.getElementById('jd-status').value,
      notes: document.getElementById('jd-notes').value
    };
    await saveJobsite(updated);
    Object.assign(job, updated);
    await refreshData();
    const st = document.getElementById('notes-save-status');
    if (st) st.textContent = `Saved ${new Date().toLocaleTimeString()}`;
  };

  ['jd-name', 'jd-client', 'jd-phone', 'jd-address', 'jd-status', 'jd-notes'].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener('change', persistJob);
    if (id === 'jd-notes') {
      el.addEventListener('input', () => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(persistJob, 500);
      });
    }
  });

  document.getElementById('btn-acquire-centroid').onclick = async () => {
    const readout = document.getElementById('centroid-readout');
    readout.textContent = 'Acquiring high-accuracy GPS fix...';
    try {
      const fix = await getSingleGpsFix();
      job.centroid = { lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy };
      await saveJobsite(job);
      await refreshData();
      readout.textContent = `${fix.lat.toFixed(5)}, ${fix.lng.toFixed(5)} (±${fix.accuracy} ft)`;
      showToast(`GPS Centroid locked (±${fix.accuracy} ft)`);
    } catch (err) {
      readout.textContent = `GPS error: ${err.message}`;
      showToast(err.message);
    }
  };

  document.getElementById('nav-mod-count').onclick = () =>
    navigate('volume', { jobId: job.id, matTabMode: 'count' });
  document.getElementById('nav-mod-volume').onclick = () =>
    navigate('volume', { jobId: job.id, matTabMode: 'bulk' });
  document.getElementById('nav-mod-slope').onclick = () =>
    navigate('slope', { jobId: job.id });
  document.getElementById('nav-mod-pins').onclick = () =>
    navigate('pins', { jobId: job.id });
  document.getElementById('btn-open-pdf').onclick = () =>
    navigate('pdf-export', { jobId: job.id });

  document.getElementById('btn-delete-job').onclick = async () => {
    if (!confirm(`Delete "${job.name}" and all its scans, counts, slope runs, and pins?`)) return;
    await deleteJobsite(job.id);
    await refreshData();
    showToast('Jobsite deleted');
    navigate('jobs', { jobId: null });
  };
}

/* ==========================================================================
   SCREEN 3: MATERIALS (3A: BULK VOLUME + 3B: PHOTO TAP-TO-COUNT ITEM COUNTER)
   ========================================================================== */
function renderMaterialsScreen(main) {
  const modeBarHtml = `
    <div class="card" style="padding:10px 14px;">
      <div class="field-group" style="margin-bottom:10px;">
        <label for="mat-job-select">Save Target Jobsite</label>
        <select id="mat-job-select" class="select">
          <option value="">Quick Spot-Check (Unsaved)</option>
          ${state.jobsites
            .map(
              (j) =>
                `<option value="${esc(j.id)}" ${
                  j.id === state.activeJobId ? 'selected' : ''
                }>${esc(j.name)}</option>`
            )
            .join('')}
        </select>
      </div>
      <div class="segmented-2" style="margin-bottom:0;">
        <button type="button" class="btn ${state.matTabMode === 'bulk' ? 'btn-primary' : ''}" data-mat-tab="bulk">
          Bulk Volume (yd&sup3;)
        </button>
        <button type="button" class="btn ${state.matTabMode === 'count' ? 'btn-primary' : ''}" data-mat-tab="count">
          Item Counter (# / LF)
        </button>
      </div>
    </div>
    <div id="mat-subview"></div>
  `;

  main.innerHTML = modeBarHtml;

  document.getElementById('mat-job-select').onchange = (e) => {
    state.activeJobId = e.target.value || null;
    renderMaterialsScreen(main);
  };

  main.querySelectorAll('[data-mat-tab]').forEach((btn) => {
    btn.onclick = () => {
      if (btn.dataset.matTab !== 'bulk') stopCameraStream();
      state.matTabMode = btn.dataset.matTab;
      updateHeader();
      renderMaterialsScreen(main);
    };
  });

  const sub = document.getElementById('mat-subview');
  if (state.matTabMode === 'count') {
    renderItemCounterSubView(sub);
  } else {
    renderBulkVolumeSubView(sub);
  }
}

/* ---------- 3A: Bulk Volume Estimator (with v1.1 Fixed 5-Gal Bucket Reticle) ---------- */
function renderBulkVolumeSubView(container) {
  const v = state.vol;
  const est = calcMaterialEstimate({
    shapeType: v.shapeType,
    dimensions: v.dimensions,
    densityLbsYd3: v.density,
    swellPct: v.swellPct,
    unitPrice: v.unitPrice,
    priceUnit: v.priceUnit,
    truckCapacityYd3: v.truckCapacity
  });

  const activeJob = state.jobsites.find((j) => j.id === state.activeJobId);
  const jobScans = activeJob
    ? state.allScans.filter((s) => s.jobsite_id === activeJob.id)
    : [];

  const dimFieldsHtml = (() => {
    switch (v.shapeType) {
      case 'cone':
        return `
          <div class="form-grid-2">
            <div class="field-group">
              <label for="dim-d">Base Diameter d (ft)</label>
              <input id="dim-d" data-dim="d" class="input" type="number" step="0.1" min="0" value="${v.dimensions.d}" />
            </div>
            <div class="field-group">
              <label for="dim-h">Pile Height h (ft)</label>
              <input id="dim-h" data-dim="h" class="input" type="number" step="0.1" min="0" value="${v.dimensions.h}" />
            </div>
          </div>`;
      case 'frustum':
        return `
          <div class="form-grid-2">
            <div class="field-group">
              <label for="dim-db">Bottom Diameter (ft)</label>
              <input id="dim-db" data-dim="d_bottom" class="input" type="number" step="0.1" min="0" value="${v.dimensions.d_bottom}" />
            </div>
            <div class="field-group">
              <label for="dim-dt">Top Diameter (ft)</label>
              <input id="dim-dt" data-dim="d_top" class="input" type="number" step="0.1" min="0" value="${v.dimensions.d_top}" />
            </div>
          </div>
          <div class="field-group">
            <label for="dim-h">Pile Height h (ft)</label>
            <input id="dim-h" data-dim="h" class="input" type="number" step="0.1" min="0" value="${v.dimensions.h}" />
          </div>`;
      case 'prism':
        return `
          <div class="form-grid-2">
            <div class="field-group">
              <label for="dim-l">Length L (ft)</label>
              <input id="dim-l" data-dim="l" class="input" type="number" step="0.1" min="0" value="${v.dimensions.l}" />
            </div>
            <div class="field-group">
              <label for="dim-h">Height H (ft)</label>
              <input id="dim-h" data-dim="h" class="input" type="number" step="0.1" min="0" value="${v.dimensions.h}" />
            </div>
            <div class="field-group">
              <label for="dim-wt">Top Width W_top (ft)</label>
              <input id="dim-wt" data-dim="w_top" class="input" type="number" step="0.1" min="0" value="${v.dimensions.w_top}" />
            </div>
            <div class="field-group">
              <label for="dim-wb">Bottom Width W_bot (ft)</label>
              <input id="dim-wb" data-dim="w_bottom" class="input" type="number" step="0.1" min="0" value="${v.dimensions.w_bottom}" />
            </div>
          </div>`;
      case 'trench':
      default:
        return `
          <div class="form-grid-2">
            <div class="field-group">
              <label for="dim-l">Trench Length L (ft)</label>
              <input id="dim-l" data-dim="l" class="input" type="number" step="0.1" min="0" value="${v.dimensions.l}" />
            </div>
            <div class="field-group">
              <label for="dim-depth">Trench Depth D (ft)</label>
              <input id="dim-depth" data-dim="depth" class="input" type="number" step="0.1" min="0" value="${v.dimensions.depth}" />
            </div>
            <div class="field-group">
              <label for="dim-wt">Top Width W_top (ft)</label>
              <input id="dim-wt" data-dim="w_top" class="input" type="number" step="0.1" min="0" value="${v.dimensions.w_top}" />
            </div>
            <div class="field-group">
              <label for="dim-wb">Bottom Width W_bot (ft)</label>
              <input id="dim-wb" data-dim="w_bottom" class="input" type="number" step="0.1" min="0" value="${v.dimensions.w_bottom}" />
            </div>
          </div>`;
    }
  })();

  const calcFixedBucketFt = (topPct) => {
    const spanPct = Math.max(0, BASELINE_FLOOR_Y_PCT - topPct);
    return (spanPct / BUCKET_RETICLE_HEIGHT_PCT) * BUCKET_5GAL_HEIGHT_FT;
  };
  const liveCamFt = calcFixedBucketFt(v.measTopPct);

  const cameraOverlayHtml =
    v.inputMode === 'camera'
      ? `
        <div class="card">
          <div class="card-title">
            <span>Fixed 5-Gal Bucket Reticle (14.5" Locked)</span>
          </div>
          <p class="muted" style="margin:0 0 10px;">
            Walk forward/back (or zoom) until the real 5-gal bucket matches the green bucket icon, then <strong>tap the pile peak</strong> or use the slider below.
          </p>

          <div class="camera-stage" id="camera-stage">
            <video id="camera-video" autoplay playsinline muted style="transform:scale(${v.cameraZoom}); transform-origin:center bottom;"></video>
            ${
              v.cameraBgUrl
                ? `<img class="camera-bg" id="camera-bg-img" src="${v.cameraBgUrl}" alt="Reference pile photo" style="transform:scale(${v.cameraZoom}); transform-origin:center bottom;" />`
                : ''
            }
            <div class="camera-placeholder" id="camera-placeholder" ${
              v.cameraBgUrl || v.cameraStream ? 'style="display:none;"' : ''
            }>
              <strong>Fixed 5-Gallon Bucket Scale</strong>
              <span style="margin-top:6px;">Start Rear Camera or Use Photo, align the real bucket to the green icon, then tap the top of the pile.</span>
            </div>

            <div class="bucket-badge" id="camera-scale-readout">
              Measured: ${liveCamFt.toFixed(2)} ft (Zoom ${v.cameraZoom.toFixed(1)}x)
            </div>

            <!-- Fixed-Size 5-Gallon Bucket SVG Silhouette (24% height = 14.5 in) -->
            <div class="bucket-reticle" aria-hidden="true">
              <svg><use href="#ico-bucket" /></svg>
              <span class="bucket-reticle-tag">5-GAL (14.5")</span>
            </div>

            <!-- Fixed Ground Baseline -->
            <div class="baseline-floor"></div>

            <!-- Single Amber Target Measurement Line -->
            <div class="single-meas-line" id="single-meas-line" style="top:${v.measTopPct}%;">
              <span class="single-meas-tag" id="single-meas-tag">${liveCamFt.toFixed(2)} ft</span>
            </div>
          </div>

          <div class="field-group">
            <label for="cam-meas-slider">Target Height Line: <strong id="cam-meas-lbl">${liveCamFt.toFixed(2)} ft</strong></label>
            <input id="cam-meas-slider" type="range" min="4" max="86" step="0.5" value="${v.measTopPct}" style="width:100%; height:44px;" />
          </div>

          <div class="field-group">
            <label for="cam-zoom-slider">Camera Zoom: <strong id="cam-zoom-lbl">${v.cameraZoom.toFixed(1)}x</strong> (optional — or walk closer/farther)</label>
            <input id="cam-zoom-slider" type="range" min="1" max="3" step="0.1" value="${v.cameraZoom}" style="width:100%; height:44px;" />
          </div>

          <div class="btn-row" style="margin-bottom:10px;">
            <button type="button" class="btn btn-dark btn-sm" id="btn-start-cam">Start Rear Camera</button>
            <label class="btn btn-sm" style="margin:0;">
              Use Photo
              <input id="cam-photo-fallback" type="file" accept="image/*" capture="environment" hidden />
            </label>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-field" id="btn-apply-cam-h">
              Set Height / Depth
            </button>
            <button type="button" class="btn btn-field" id="btn-apply-cam-d">
              Set Diameter / Width
            </button>
          </div>
        </div>
      `
      : '';

  container.innerHTML = `
    <div class="segmented-4" role="radiogroup" aria-label="Stockpile geometry">
      ${[
        ['cone', 'Cone', '#ico-cone'],
        ['frustum', 'Frustum', '#ico-frustum'],
        ['prism', 'Prism', '#ico-prism'],
        ['trench', 'Trench', '#ico-trench']
      ]
        .map(
          ([key, lbl, ico]) => `
          <button type="button" class="seg-btn ${v.shapeType === key ? 'active' : ''}" data-shape="${key}">
            <svg width="28" height="24"><use href="${ico}" /></svg>
            <span>${lbl}</span>
          </button>`
        )
        .join('')}
    </div>

    <div class="segmented-2">
      <button type="button" class="btn ${v.inputMode === 'manual' ? 'btn-dark' : ''}" data-vol-mode="manual">
        Tape Measure (Manual)
      </button>
      <button type="button" class="btn ${v.inputMode === 'camera' ? 'btn-dark' : ''}" data-vol-mode="camera">
        5-Gal Bucket Camera
      </button>
    </div>

    ${cameraOverlayHtml}

    <div class="card">
      <div class="field-group">
        <label for="vol-label">Scan Label</label>
        <input id="vol-label" class="input" placeholder="e.g., Outfall Riprap Pile" value="${esc(v.label)}" />
      </div>
      ${dimFieldsHtml}
    </div>

    <div class="card">
      <div class="card-title">Bulk Material Parameters</div>
      <div class="field-group">
        <label for="vol-material">Loose Material Catalog</label>
        <select id="vol-material" class="select">
          ${state.materials
            .map(
              (m) =>
                `<option value="${esc(m.key)}" ${
                  m.key === v.materialKey ? 'selected' : ''
                }>${esc(m.label)} (${m.density_lbs_yd3} lbs/yd&sup3; &bull; $${Number(
                  m.unit_price
                ).toFixed(2)}/${m.price_unit})</option>`
            )
            .join('')}
        </select>
      </div>
      <div class="form-grid-2">
        <div class="field-group">
          <label for="vol-density">Density (lbs/yd&sup3;)</label>
          <input id="vol-density" class="input" type="number" step="50" min="100" value="${v.density}" />
        </div>
        <div class="field-group">
          <label for="vol-swell">Swell / Compaction (%)</label>
          <input id="vol-swell" class="input" type="number" step="1" min="-50" max="100" value="${v.swellPct}" />
        </div>
        <div class="field-group">
          <label for="vol-price">Unit Price ($/${v.priceUnit})</label>
          <input id="vol-price" class="input" type="number" step="0.5" min="0" value="${v.unitPrice}" />
        </div>
        <div class="field-group">
          <label for="vol-truck">Truck Capacity (yd&sup3;)</label>
          <input id="vol-truck" class="input" type="number" step="1" min="1" value="${v.truckCapacity}" />
        </div>
      </div>

      <div class="field-group" style="margin-bottom:0;">
        <label class="btn btn-block" style="margin:0;">
          ${v.photoDataUrl ? 'Replace Stockpile Photo (Attached)' : 'Attach Stockpile Photo (Optional)'}
          <input id="vol-photo-input" type="file" accept="image/*" capture="environment" hidden />
        </label>
      </div>
    </div>

    <div class="sticky-summary-grid" id="vol-live-summary">
      <div class="readout-cell">
        <div class="readout-label">Raw / Adj. Volume</div>
        <div class="readout-val" id="out-vol">${est.rawYd3.toFixed(1)} / ${est.adjYd3.toFixed(1)} yd&sup3;</div>
      </div>
      <div class="readout-cell">
        <div class="readout-label">Net Weight</div>
        <div class="readout-val" id="out-tons">${est.tons.toFixed(2)} Tons</div>
      </div>
      <div class="readout-cell">
        <div class="readout-label">Haul Loads (${v.truckCapacity} yd&sup3;)</div>
        <div class="readout-val" id="out-loads">${est.truckloads} Truck${est.truckloads === 1 ? '' : 's'}</div>
      </div>
      <div class="readout-cell">
        <div class="readout-label">Est. Material Cost</div>
        <div class="readout-val amber" id="out-cost">${fmtMoney(est.costEst)}</div>
      </div>
    </div>

    <button type="button" class="btn btn-primary btn-field btn-block" id="btn-save-scan">
      ${activeJob ? `Save Scan to "${esc(activeJob.name)}"` : 'Save Scan (Select a Jobsite Above)'}
    </button>

    ${
      activeJob && jobScans.length > 0
        ? `<div class="card" style="margin-top:14px;">
             <div class="card-title">Saved Bulk Scans (${jobScans.length})</div>
             ${jobScans
               .map(
                 (s) => `
                 <div class="record-row">
                   <div>
                     <strong>${esc(s.label)}</strong> <span class="muted">(${esc(s.shape_type)})</span><br />
                     <span class="muted">${esc(s.material_label)} &bull; ${Number(s.volume_yd3).toFixed(
                       2
                     )} yd&sup3; &bull; ${Number(s.tons).toFixed(2)} tons &bull; ${fmtMoney(
                       s.cost_est
                     )}</span>
                   </div>
                   <button type="button" class="btn btn-danger btn-sm" data-del-scan="${esc(s.id)}">Del</button>
                 </div>`
               )
               .join('')}
           </div>`
        : ''
    }
  `;

  const updateVolumeReadouts = () => {
    const res = calcMaterialEstimate({
      shapeType: v.shapeType,
      dimensions: v.dimensions,
      densityLbsYd3: v.density,
      swellPct: v.swellPct,
      unitPrice: v.unitPrice,
      priceUnit: v.priceUnit,
      truckCapacityYd3: v.truckCapacity
    });
    document.getElementById('out-vol').innerHTML = `${res.rawYd3.toFixed(1)} / ${res.adjYd3.toFixed(1)} yd&sup3;`;
    document.getElementById('out-tons').textContent = `${res.tons.toFixed(2)} Tons`;
    document.getElementById('out-loads').textContent = `${res.truckloads} Truck${res.truckloads === 1 ? '' : 's'}`;
    document.getElementById('out-cost').textContent = fmtMoney(res.costEst);
    return res;
  };

  container.querySelectorAll('[data-shape]').forEach((btn) => {
    btn.onclick = () => {
      v.shapeType = btn.dataset.shape;
      renderBulkVolumeSubView(container);
    };
  });

  container.querySelectorAll('[data-vol-mode]').forEach((btn) => {
    btn.onclick = () => {
      const next = btn.dataset.volMode;
      if (next !== 'camera') stopCameraStream();
      v.inputMode = next;
      renderBulkVolumeSubView(container);
    };
  });

  document.getElementById('vol-label').oninput = (e) => {
    v.label = e.target.value;
  };

  container.querySelectorAll('[data-dim]').forEach((inp) => {
    inp.oninput = (e) => {
      v.dimensions[inp.dataset.dim] = Number(e.target.value) || 0;
      updateVolumeReadouts();
    };
  });

  document.getElementById('vol-material').onchange = (e) => {
    const mat = state.materials.find((m) => m.key === e.target.value);
    if (mat) {
      applyMaterialToVol(mat);
      renderBulkVolumeSubView(container);
    }
  };

  document.getElementById('vol-density').oninput = (e) => {
    v.density = Number(e.target.value) || 0;
    updateVolumeReadouts();
  };
  document.getElementById('vol-swell').oninput = (e) => {
    v.swellPct = Number(e.target.value) || 0;
    updateVolumeReadouts();
  };
  document.getElementById('vol-price').oninput = (e) => {
    v.unitPrice = Number(e.target.value) || 0;
    updateVolumeReadouts();
  };
  document.getElementById('vol-truck').oninput = (e) => {
    v.truckCapacity = Math.max(1, Number(e.target.value) || 15);
    updateVolumeReadouts();
  };

  document.getElementById('vol-photo-input').onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1600, 0.75);
      v.photoDataUrl = compressed.dataUrl;
      showToast(`Photo attached (${compressed.sizeKB} KB JPEG)`);
      renderBulkVolumeSubView(container);
    } catch (err) {
      showToast(err.message);
    }
  };

  if (v.inputMode === 'camera') {
    wireFixedBucketCamera(container, v, calcFixedBucketFt);
  }

  document.getElementById('btn-save-scan').onclick = async () => {
    if (!state.activeJobId) {
      showToast('Select a target jobsite first to save this scan.');
      return;
    }
    const res = updateVolumeReadouts();
    const mat = state.materials.find((m) => m.key === v.materialKey);
    await saveVolumeScan({
      jobsite_id: state.activeJobId,
      label: v.label || `${v.shapeType.toUpperCase()} Stockpile`,
      shape_type: v.shapeType,
      dimensions: { ...v.dimensions },
      material_key: v.materialKey,
      material_label: mat ? mat.label : v.materialKey,
      density_lbs_yd3: v.density,
      swell_pct: v.swellPct,
      raw_yd3: Number(res.rawYd3.toFixed(2)),
      volume_yd3: Number(res.adjYd3.toFixed(2)),
      tons: Number(res.tons.toFixed(2)),
      truckloads: res.truckloads,
      cost_est: Number(res.costEst.toFixed(2)),
      photo_blob_id: v.photoDataUrl
    });
    v.label = '';
    v.photoDataUrl = null;
    await refreshData();
    showToast('Volume scan saved to jobsite');
    renderBulkVolumeSubView(container);
  };

  container.querySelectorAll('[data-del-scan]').forEach((btn) => {
    btn.onclick = async () => {
      await deleteVolumeScan(btn.dataset.delScan, state.activeJobId);
      await refreshData();
      showToast('Scan deleted');
      renderBulkVolumeSubView(container);
    };
  });
}

function wireFixedBucketCamera(container, v, calcFixedBucketFt) {
  const stage = document.getElementById('camera-stage');
  const video = document.getElementById('camera-video');
  const bgImg = document.getElementById('camera-bg-img');
  const measLine = document.getElementById('single-meas-line');
  const measTag = document.getElementById('single-meas-tag');
  const badge = document.getElementById('camera-scale-readout');
  const measSlider = document.getElementById('cam-meas-slider');
  const measLbl = document.getElementById('cam-meas-lbl');
  const zoomSlider = document.getElementById('cam-zoom-slider');
  const zoomLbl = document.getElementById('cam-zoom-lbl');
  if (!stage) return;

  if (v.cameraStream && video) {
    video.srcObject = v.cameraStream;
  }

  const syncLine = () => {
    const ft = calcFixedBucketFt(v.measTopPct);
    if (measLine) measLine.style.top = `${v.measTopPct}%`;
    if (measTag) measTag.textContent = `${ft.toFixed(2)} ft`;
    if (measLbl) measLbl.textContent = `${ft.toFixed(2)} ft`;
    if (measSlider) measSlider.value = String(v.measTopPct);
    if (badge) {
      badge.textContent = `Measured: ${ft.toFixed(2)} ft (Zoom ${v.cameraZoom.toFixed(1)}x)`;
    }
    return ft;
  };

  // Tap directly anywhere on viewfinder to move the single amber measurement line
  stage.addEventListener('pointerdown', (e) => {
    const rect = stage.getBoundingClientRect();
    const pct = Math.max(4, Math.min(86, ((e.clientY - rect.top) / rect.height) * 100));
    v.measTopPct = Number(pct.toFixed(1));
    syncLine();
  });

  if (measSlider) {
    measSlider.oninput = (e) => {
      v.measTopPct = Number(e.target.value);
      syncLine();
    };
  }

  if (zoomSlider) {
    zoomSlider.oninput = (e) => {
      v.cameraZoom = Number(e.target.value);
      if (zoomLbl) zoomLbl.textContent = `${v.cameraZoom.toFixed(1)}x`;
      if (video) video.style.transform = `scale(${v.cameraZoom})`;
      if (bgImg) bgImg.style.transform = `scale(${v.cameraZoom})`;
      // Also apply native hardware camera zoom if track supports it
      if (v.cameraStream) {
        const track = v.cameraStream.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === 'function') {
          const caps = track.getCapabilities();
          if (caps && caps.zoom) {
            const clamped = Math.max(caps.zoom.min, Math.min(caps.zoom.max, v.cameraZoom));
            track.applyConstraints({ advanced: [{ zoom: clamped }] }).catch(() => {});
          }
        }
      }
      syncLine();
    };
  }

  document.getElementById('btn-start-cam').onclick = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Live camera unavailable — use "Use Photo" instead.');
      return;
    }
    try {
      stopCameraStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      v.cameraStream = stream;
      v.cameraBgUrl = null;
      video.srcObject = stream;
      const ph = document.getElementById('camera-placeholder');
      if (ph) ph.style.display = 'none';
      showToast('Rear camera active — match real bucket to green icon');
    } catch (err) {
      showToast(`Camera error: ${err.message || err}`);
    }
  };

  document.getElementById('cam-photo-fallback').onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      stopCameraStream();
      const comp = await compressImageFile(file, 1600, 0.75);
      v.cameraBgUrl = comp.dataUrl;
      v.photoDataUrl = comp.dataUrl;
      renderBulkVolumeSubView(container);
    } catch (err) {
      showToast(err.message);
    }
  };

  document.getElementById('btn-apply-cam-h').onclick = () => {
    const ft = Number(syncLine().toFixed(2));
    if (v.shapeType === 'trench') v.dimensions.depth = ft;
    else v.dimensions.h = ft;
    showToast(`Applied ${ft} ft to Height / Depth`);
    renderBulkVolumeSubView(container);
  };

  document.getElementById('btn-apply-cam-d').onclick = () => {
    const ft = Number(syncLine().toFixed(2));
    if (v.shapeType === 'cone') v.dimensions.d = ft;
    else if (v.shapeType === 'frustum') v.dimensions.d_bottom = ft;
    else v.dimensions.w_top = ft;
    showToast(`Applied ${ft} ft to Diameter / Width`);
    renderBulkVolumeSubView(container);
  };
}

/* ---------- 3B: Photo Tap-to-Count Yard Item Counter (v1.1) ---------- */
function renderItemCounterSubView(container) {
  const c = state.cnt;
  const activeJob = state.jobsites.find((j) => j.id === state.activeJobId);
  const jobCounts = activeJob
    ? state.allCounts.filter((item) => item.jobsite_id === activeJob.id)
    : [];

  const totalLf = c.count * (Number(c.unitLengthFt) || 0);
  const totalCost = c.count * (Number(c.unitPrice) || 0);

  container.innerHTML = `
    <div class="card">
      <div class="card-title">Photo Tap-to-Count (Pipes, Posts, Conduit)</div>
      <p class="muted" style="margin:0 0 10px;">
        Snap a photo of a pipe stack, T-post bundle, or conduit sweeps, then <strong>tap each item</strong> to drop a numbered dot — or use the big <strong>+1 / -1</strong> buttons below.
      </p>

      <div class="count-stage" id="count-stage">
        ${
          c.photoDataUrl
            ? `<img id="count-photo-img" src="${c.photoDataUrl}" alt="Yard item stack" />`
            : `<div class="camera-placeholder">
                 <strong>No Photo Loaded Yet</strong>
                 <span style="margin-top:6px;">Tap "Take / Load Stack Photo" below to enable tap-to-count dot markers, or count directly with +1 / -1.</span>
               </div>`
        }
        ${c.markers
          .map(
            (m) =>
              `<div class="count-marker" style="left:${m.xPct}%; top:${m.yPct}%;">${m.num}</div>`
          )
          .join('')}
      </div>

      <div class="btn-row" style="margin-bottom:12px;">
        <label class="btn btn-dark btn-field" style="margin:0;">
          ${c.photoDataUrl ? 'Change Stack Photo' : 'Take / Load Photo'}
          <input id="cnt-photo-input" type="file" accept="image/*" capture="environment" hidden />
        </label>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" id="btn-undo-dot" ${
            c.markers.length === 0 ? 'disabled' : ''
          }>Undo Dot</button>
          <button type="button" class="btn btn-danger btn-sm" id="btn-clear-dots" ${
            c.markers.length === 0 && c.count === 0 ? 'disabled' : ''
          }>Reset</button>
        </div>
      </div>

      <!-- Gloves-On Big Tally Controls -->
      <div class="tally-big-bar">
        <button type="button" class="btn btn-danger-solid btn-field" id="btn-cnt-minus">-1</button>
        <div class="tally-big-num" id="cnt-big-display">${c.count}</div>
        <button type="button" class="btn btn-pass btn-field" id="btn-cnt-plus">+1</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Item Specification</div>
      <div class="field-group">
        <label for="cnt-item-select">Yard Unit Catalog</label>
        <select id="cnt-item-select" class="select">
          ${state.unitItems
            .map(
              (u) =>
                `<option value="${esc(u.key)}" ${
                  u.key === c.itemKey ? 'selected' : ''
                }>${esc(u.label)} ($${Number(u.unit_price).toFixed(2)}/${esc(u.unit_type)})</option>`
            )
            .join('')}
        </select>
      </div>
      <div class="field-group">
        <label for="cnt-label">Stack / Location Label</label>
        <input id="cnt-label" class="input" placeholder="e.g., North Laydown RCP Stack" value="${esc(c.label)}" />
      </div>
      <div class="btn-row-3">
        <div class="field-group">
          <label for="cnt-unit-type">Unit</label>
          <input id="cnt-unit-type" class="input" value="${esc(c.unitType)}" />
        </div>
        <div class="field-group">
          <label for="cnt-unit-len">Len/Unit (ft)</label>
          <input id="cnt-unit-len" class="input" type="number" step="0.5" min="0" value="${c.unitLengthFt}" />
        </div>
        <div class="field-group">
          <label for="cnt-unit-price">Price ($)</label>
          <input id="cnt-unit-price" class="input" type="number" step="0.5" min="0" value="${c.unitPrice}" />
        </div>
      </div>
      <div class="field-group" style="margin-bottom:0;">
        <label for="cnt-notes">Notes (optional)</label>
        <input id="cnt-notes" class="input" placeholder="e.g., 3 rows high, good condition" value="${esc(c.notes)}" />
      </div>
    </div>

    <div class="sticky-summary-grid">
      <div class="readout-cell">
        <div class="readout-label">Counted Qty</div>
        <div class="readout-val" id="cnt-out-qty">${c.count} ${esc(c.unitType)}</div>
      </div>
      <div class="readout-cell">
        <div class="readout-label">Total Linear Feet</div>
        <div class="readout-val" id="cnt-out-lf">${totalLf > 0 ? `${totalLf.toFixed(1)} ft` : 'N/A'}</div>
      </div>
      <div class="readout-cell">
        <div class="readout-label">Unit Price</div>
        <div class="readout-val" id="cnt-out-unit">${fmtMoney(c.unitPrice)}</div>
      </div>
      <div class="readout-cell">
        <div class="readout-label">Est. Total Value</div>
        <div class="readout-val amber" id="cnt-out-cost">${fmtMoney(totalCost)}</div>
      </div>
    </div>

    <button type="button" class="btn btn-primary btn-field btn-block" id="btn-save-count">
      ${activeJob ? `Save Item Count to "${esc(activeJob.name)}"` : 'Save Count (Select a Jobsite Above)'}
    </button>

    ${
      activeJob && jobCounts.length > 0
        ? `<div class="card" style="margin-top:14px;">
             <div class="card-title">Saved Yard Item Counts (${jobCounts.length})</div>
             ${jobCounts
               .map(
                 (item) => `
                 <div class="record-row">
                   <div style="display:flex; gap:10px; align-items:flex-start;">
                     ${
                       item.photo_data
                         ? `<img src="${item.photo_data}" alt="Counted stack" style="width:58px; height:58px; object-fit:cover; border-radius:8px; border:1.5px solid #9CA3AF; flex-shrink:0;" />`
                         : ''
                     }
                     <div>
                       <strong>${esc(item.label)}</strong><br />
                       <span class="muted">${esc(item.item_label)} &bull; <strong>${item.count} ${esc(
                         item.unit_type
                       )}</strong>${item.total_lf > 0 ? ` (${item.total_lf} LF)` : ''} &bull; ${fmtMoney(
                         item.total_cost
                       )}</span>
                     </div>
                   </div>
                   <button type="button" class="btn btn-danger btn-sm" data-del-count="${esc(item.id)}">Del</button>
                 </div>`
               )
               .join('')}
           </div>`
        : ''
    }
  `;

  const syncCountSummary = () => {
    const lf = c.count * (Number(c.unitLengthFt) || 0);
    const cost = c.count * (Number(c.unitPrice) || 0);
    document.getElementById('cnt-big-display').textContent = String(c.count);
    document.getElementById('cnt-out-qty').textContent = `${c.count} ${c.unitType}`;
    document.getElementById('cnt-out-lf').textContent = lf > 0 ? `${lf.toFixed(1)} ft` : 'N/A';
    document.getElementById('cnt-out-unit').textContent = fmtMoney(c.unitPrice);
    document.getElementById('cnt-out-cost').textContent = fmtMoney(cost);
  };

  // Photo Tap-to-Count interaction
  const imgEl = document.getElementById('count-photo-img');
  if (imgEl) {
    imgEl.addEventListener('click', (e) => {
      const rect = imgEl.getBoundingClientRect();
      const xPct = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(2));
      const yPct = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(2));
      c.count += 1;
      c.markers.push({ xPct, yPct, num: c.count });
      renderItemCounterSubView(container);
    });
  }

  document.getElementById('cnt-photo-input').onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const comp = await compressImageFile(file, 1600, 0.78);
      c.photoDataUrl = comp.dataUrl;
      c.markers = [];
      c.count = 0;
      showToast(`Stack photo loaded (${comp.sizeKB} KB) — tap each item to count`);
      renderItemCounterSubView(container);
    } catch (err) {
      showToast(err.message);
    }
  };

  document.getElementById('btn-undo-dot').onclick = () => {
    if (c.markers.length > 0) {
      c.markers.pop();
      c.count = Math.max(0, c.count - 1);
      renderItemCounterSubView(container);
    }
  };

  document.getElementById('btn-clear-dots').onclick = () => {
    c.markers = [];
    c.count = 0;
    renderItemCounterSubView(container);
  };

  document.getElementById('btn-cnt-plus').onclick = () => {
    c.count += 1;
    syncCountSummary();
  };

  document.getElementById('btn-cnt-minus').onclick = () => {
    c.count = Math.max(0, c.count - 1);
    syncCountSummary();
  };

  document.getElementById('cnt-item-select').onchange = (e) => {
    const item = state.unitItems.find((u) => u.key === e.target.value);
    if (item) {
      applyUnitItemToCounter(item);
      renderItemCounterSubView(container);
    }
  };

  document.getElementById('cnt-label').oninput = (e) => {
    c.label = e.target.value;
  };
  document.getElementById('cnt-unit-type').oninput = (e) => {
    c.unitType = e.target.value || 'ea';
    syncCountSummary();
  };
  document.getElementById('cnt-unit-len').oninput = (e) => {
    c.unitLengthFt = Math.max(0, Number(e.target.value) || 0);
    syncCountSummary();
  };
  document.getElementById('cnt-unit-price').oninput = (e) => {
    c.unitPrice = Math.max(0, Number(e.target.value) || 0);
    syncCountSummary();
  };
  document.getElementById('cnt-notes').oninput = (e) => {
    c.notes = e.target.value;
  };

  document.getElementById('btn-save-count').onclick = async () => {
    if (!state.activeJobId) {
      showToast('Select a target jobsite first to save this count.');
      return;
    }
    const item = state.unitItems.find((u) => u.key === c.itemKey);
    const annotatedPhoto = await burnMarkersOntoPhoto(c.photoDataUrl, c.markers);
    await saveItemCount({
      jobsite_id: state.activeJobId,
      label: c.label || (item ? item.label : 'Yard Count'),
      item_key: c.itemKey,
      item_label: item ? item.label : c.itemKey,
      unit_type: c.unitType,
      unit_length_ft: c.unitLengthFt,
      count: c.count,
      unit_price: c.unitPrice,
      notes: c.notes,
      photo_data: annotatedPhoto,
      markers: [...c.markers]
    });
    c.label = '';
    c.notes = '';
    c.count = 0;
    c.markers = [];
    c.photoDataUrl = null;
    await refreshData();
    showToast('Yard item count saved to jobsite');
    renderItemCounterSubView(container);
  };

  container.querySelectorAll('[data-del-count]').forEach((btn) => {
    btn.onclick = async () => {
      await deleteItemCount(btn.dataset.delCount, state.activeJobId);
      await refreshData();
      showToast('Item count deleted');
      renderItemCounterSubView(container);
    };
  });
}

/* ==========================================================================
   SCREEN 4: LIVE SLOPE & DRAINAGE HUD
   ========================================================================== */
function renderSlopeScreen(main) {
  const s = state.slope;
  const minPass = Number(state.profile?.min_pass_grade ?? 1.0);
  const maxPass = Number(state.profile?.max_pass_grade ?? 2.0);
  const activeJob = state.jobsites.find((j) => j.id === state.activeJobId);
  const jobRuns = activeJob
    ? state.allRuns.filter((r) => r.jobsite_id === activeJob.id)
    : [];

  const gradePct = angleToGradePct(s.smoothDeg);
  const pitchInFt = angleToPitchInPerFt(s.smoothDeg);
  const band = classifyGradeStatus(gradePct, minPass, maxPass);

  const effectiveRunFt =
    s.manualDistFt !== '' && Number(s.manualDistFt) > 0
      ? Number(s.manualDistFt)
      : s.gpsDistFt;
  const highDrift =
    (s.lastFix && s.lastFix.accuracy > GPS_ACCURACY_WARN_FT) ||
    (s.runActive && effectiveRunFt < 30);

  main.innerHTML = `
    <div class="card" style="padding:10px 14px;">
      <div class="field-group" style="margin:0;">
        <label for="slope-job-select">Save Target Jobsite</label>
        <select id="slope-job-select" class="select">
          <option value="">Quick Spot-Check (Unsaved)</option>
          ${state.jobsites
            .map(
              (j) =>
                `<option value="${esc(j.id)}" ${
                  j.id === state.activeJobId ? 'selected' : ''
                }>${esc(j.name)}</option>`
            )
            .join('')}
        </select>
      </div>
    </div>

    <div class="card">
      <button type="button" class="btn btn-primary btn-field btn-block" id="btn-enable-imu" style="margin-bottom:10px;">
        ${s.sensorState === 'active' ? 'Motion Sensors Active (Live IMU)' : 'Enable Motion Sensors (iOS / Android)'}
      </button>
      <div class="btn-row" style="margin-bottom:10px;">
        <button type="button" class="btn btn-dark btn-field" id="btn-tare-zero">Tare / Zero</button>
        <button type="button" class="btn ${s.wakeActive ? 'btn-pass' : ''} btn-field" id="btn-wake-lock">
          Wake Lock: ${s.wakeActive ? 'Active' : 'Off'}
        </button>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-sm" id="btn-toggle-axis">
          Axis: ${s.axis === 'beta' ? 'Pitch (Beta)' : 'Roll (Gamma)'}
        </button>
        <button type="button" class="btn btn-sm ${s.simMode ? 'btn-dark' : ''}" id="btn-toggle-sim">
          ${s.simMode ? 'Simulator: ON' : 'Desktop Simulator'}
        </button>
      </div>
      <div class="muted" id="imu-status-msg" style="margin-top:8px;">${esc(s.sensorMsg)}</div>
      ${
        s.simMode
          ? `<div style="margin-top:10px;">
               <label for="sim-angle-slider" style="font-weight:800; font-size:0.85rem;">
                 Simulated Tilt Angle: <span id="sim-deg-val">${s.simDeg.toFixed(2)}&deg;</span>
               </label>
               <input id="sim-angle-slider" type="range" min="-5" max="5" step="0.05" value="${s.simDeg}" style="width:100%; height:44px;" />
             </div>`
          : ''
      }
    </div>

    <div class="slope-hud-panel">
      <div class="slope-grade-primary" id="hud-grade-pct">${Math.abs(gradePct).toFixed(1)}%</div>
      <div class="slope-grade-unit">GRADE (EMA &alpha;=0.15)</div>
      <div class="slope-secondary-row">
        <div>
          <div class="muted">Pitch (in/ft)</div>
          <div class="slope-sub-val" id="hud-pitch">${esc(formatPitchFraction(pitchInFt))}</div>
        </div>
        <div>
          <div class="muted">Angle (deg)</div>
          <div class="slope-sub-val" id="hud-angle">${s.smoothDeg.toFixed(2)}&deg;</div>
        </div>
      </div>
    </div>

    <div class="status-banner ${band.status}" id="hud-status-banner">
      <div id="hud-status-label">${esc(band.label)}</div>
      <div class="status-banner-sub" id="hud-status-detail">${esc(band.detail)}</div>
    </div>

    <div class="card">
      <div class="section-label">Drainage Flow Visualizer</div>
      <div class="bubble-track">
        <div class="bubble-center-marks"></div>
        <div class="bubble-puck" id="hud-bubble"></div>
      </div>
      <div class="flow-vector">
        <span>&larr; LEFT FALL</span>
        <span id="hud-flow-dir">LEVEL</span>
        <span>RIGHT FALL &rarr;</span>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>Grading Run Tracker</span>
        <span class="badge ${s.runActive ? 'badge-active' : 'badge-archived'}">
          ${s.runActive ? 'TRACKING' : 'READY'}
        </span>
      </div>

      ${
        highDrift
          ? `<div class="warn-banner">
               GPS Accuracy Warning (${
                 s.lastFix ? `±${s.lastFix.accuracy} ft` : 'Short Run <30 ft'
               }): Consumer GNSS drifts ±10–25 ft. Enter manual tape measure distance below for runs under 30 ft.
             </div>`
          : ''
      }

      <div class="form-grid-2">
        <div class="field-group">
          <label for="run-label">Run Label</label>
          <input id="run-label" class="input" placeholder="e.g., Apron to Swale" value="${esc(s.runLabel)}" />
        </div>
        <div class="field-group">
          <label for="run-manual-dist">Manual Tape Override (ft)</label>
          <input id="run-manual-dist" class="input" type="number" step="0.5" min="0" placeholder="Auto GPS: ${s.gpsDistFt.toFixed(
            1
          )} ft" value="${esc(s.manualDistFt)}" />
        </div>
      </div>

      <div class="muted" id="run-gps-meta" style="margin-bottom:10px;">
        GPS Distance: <strong>${s.gpsDistFt.toFixed(1)} ft</strong> &bull;
        Samples Logged: <strong>${s.samples.length}</strong>
        ${s.lastFix ? ` &bull; GPS ±${s.lastFix.accuracy} ft` : ''}
      </div>

      <div class="btn-row-3">
        <button type="button" class="btn btn-dark btn-field" id="btn-start-run" ${
          s.runActive ? 'disabled' : ''
        }>Start Run</button>
        <button type="button" class="btn btn-primary btn-field" id="btn-log-sample" ${
          !s.runActive ? 'disabled' : ''
        }>Log Point</button>
        <button type="button" class="btn btn-pass btn-field" id="btn-finish-run" ${
          !s.runActive ? 'disabled' : ''
        }>Finish Run</button>
      </div>
    </div>

    ${
      activeJob && jobRuns.length > 0
        ? `<div class="card">
             <div class="card-title">Logged Slope Runs (${jobRuns.length})</div>
             ${jobRuns
               .map(
                 (r) => `
                 <div class="record-row">
                   <div>
                     <strong>${esc(r.label)}</strong>
                     <span class="badge badge-${r.status.toLowerCase()}" style="margin-left:6px;">${esc(
                       r.status
                     )}</span><br />
                     <span class="muted">${Number(r.run_length_ft).toFixed(1)} ft &bull; Avg ${Number(
                       r.avg_grade_pct
                     ).toFixed(2)}% &bull; Drop ${Number(r.elevation_drop_ft).toFixed(2)} ft (${
                       (r.samples || []).length
                     } pts)</span>
                   </div>
                   <button type="button" class="btn btn-danger btn-sm" data-del-run="${esc(r.id)}">Del</button>
                 </div>`
               )
               .join('')}
           </div>`
        : ''
    }
  `;

  updateLiveSlopeDom();

  document.getElementById('slope-job-select').onchange = (e) => {
    state.activeJobId = e.target.value || null;
    renderSlopeScreen(main);
  };

  document.getElementById('btn-enable-imu').onclick = () => {
    slopeController.enable();
  };

  document.getElementById('btn-tare-zero').onclick = () => {
    slopeController.tare();
    showToast('Zeroed (Tared) against reference surface');
  };

  document.getElementById('btn-wake-lock').onclick = async () => {
    await wakeLock.toggle();
    renderSlopeScreen(main);
  };

  document.getElementById('btn-toggle-axis').onclick = () => {
    s.axis = s.axis === 'beta' ? 'gamma' : 'beta';
    slopeController.setAxis(s.axis);
    renderSlopeScreen(main);
  };

  document.getElementById('btn-toggle-sim').onclick = () => {
    s.simMode = !s.simMode;
    if (s.simMode) {
      slopeController.setSimulatedAngle(s.simDeg);
    } else {
      slopeController.simMode = false;
    }
    renderSlopeScreen(main);
  };

  const slider = document.getElementById('sim-angle-slider');
  if (slider) {
    slider.oninput = (e) => {
      s.simDeg = Number(e.target.value);
      document.getElementById('sim-deg-val').textContent = `${s.simDeg.toFixed(2)}°`;
      slopeController.setSimulatedAngle(s.simDeg);
    };
  }

  document.getElementById('run-label').oninput = (e) => {
    s.runLabel = e.target.value;
  };
  document.getElementById('run-manual-dist').oninput = (e) => {
    s.manualDistFt = e.target.value;
  };

  document.getElementById('btn-start-run').onclick = () => {
    s.runActive = true;
    s.samples = [];
    s.gpsDistFt = 0;
    s.startPoint = null;
    gpsWatcher.start();
    showToast('Slope run started — walk run and tap Log Point');
    renderSlopeScreen(main);
  };

  document.getElementById('btn-log-sample').onclick = () => {
    const gPct = Math.abs(angleToGradePct(s.smoothDeg));
    const pIn = Math.abs(angleToPitchInPerFt(s.smoothDeg));
    const dist =
      s.manualDistFt !== '' && Number(s.manualDistFt) > 0
        ? Number(s.manualDistFt)
        : s.gpsDistFt;
    s.samples.push({
      distance_ft: Number(dist.toFixed(1)),
      pitch_in_ft: Number(pIn.toFixed(3)),
      grade_pct: Number(gPct.toFixed(2)),
      timestamp: new Date().toISOString()
    });
    showToast(`Logged point #${s.samples.length}: ${gPct.toFixed(2)}% grade`);
    renderSlopeScreen(main);
  };

  document.getElementById('btn-finish-run').onclick = async () => {
    gpsWatcher.stop();
    const samples =
      s.samples.length > 0
        ? s.samples
        : [
            {
              distance_ft: Number(s.manualDistFt) || s.gpsDistFt || 0,
              pitch_in_ft: Number(Math.abs(angleToPitchInPerFt(s.smoothDeg)).toFixed(3)),
              grade_pct: Number(Math.abs(angleToGradePct(s.smoothDeg)).toFixed(2)),
              timestamp: new Date().toISOString()
            }
          ];
    const avgGrade =
      samples.reduce((acc, pt) => acc + Number(pt.grade_pct), 0) / samples.length;
    const runLen =
      s.manualDistFt !== '' && Number(s.manualDistFt) > 0
        ? Number(s.manualDistFt)
        : Math.max(0, s.gpsDistFt);
    const dropFt = calcElevationDropFt(runLen, avgGrade);
    const bandRes = classifyGradeStatus(avgGrade, minPass, maxPass);

    s.runActive = false;
    if (state.activeJobId) {
      await saveSlopeRun({
        jobsite_id: state.activeJobId,
        label: s.runLabel || `Drainage Run (${runLen.toFixed(0)} ft)`,
        start_point: s.startPoint,
        end_point: s.lastFix ? { lat: s.lastFix.lat, lng: s.lastFix.lng } : null,
        run_length_ft: Number(runLen.toFixed(1)),
        avg_grade_pct: Number(avgGrade.toFixed(2)),
        elevation_drop_ft: Number(dropFt.toFixed(2)),
        status: bandRes.status,
        samples
      });
      s.runLabel = '';
      s.manualDistFt = '';
      s.samples = [];
      await refreshData();
      showToast(`Saved run: ${avgGrade.toFixed(2)}% (${bandRes.status})`);
    } else {
      showToast(`Spot-check finished: ${avgGrade.toFixed(2)}% (${bandRes.status})`);
    }
    renderSlopeScreen(main);
  };

  main.querySelectorAll('[data-del-run]').forEach((btn) => {
    btn.onclick = async () => {
      await deleteSlopeRun(btn.dataset.delRun, state.activeJobId);
      await refreshData();
      showToast('Slope run deleted');
      renderSlopeScreen(main);
    };
  });
}

function updateLiveSlopeDom() {
  if (state.screen !== 'slope') return;
  const s = state.slope;
  const minPass = Number(state.profile?.min_pass_grade ?? 1.0);
  const maxPass = Number(state.profile?.max_pass_grade ?? 2.0);
  const gradePct = angleToGradePct(s.smoothDeg);
  const pitchInFt = angleToPitchInPerFt(s.smoothDeg);
  const band = classifyGradeStatus(gradePct, minPass, maxPass);

  const gradeEl = document.getElementById('hud-grade-pct');
  const pitchEl = document.getElementById('hud-pitch');
  const angleEl = document.getElementById('hud-angle');
  const bannerEl = document.getElementById('hud-status-banner');
  const labelEl = document.getElementById('hud-status-label');
  const detailEl = document.getElementById('hud-status-detail');
  const bubbleEl = document.getElementById('hud-bubble');
  const flowEl = document.getElementById('hud-flow-dir');

  if (gradeEl) gradeEl.textContent = `${Math.abs(gradePct).toFixed(1)}%`;
  if (pitchEl) pitchEl.textContent = formatPitchFraction(pitchInFt);
  if (angleEl) angleEl.textContent = `${s.smoothDeg.toFixed(2)}°`;

  if (bannerEl) bannerEl.className = `status-banner ${band.status}`;
  if (labelEl) labelEl.textContent = band.label;
  if (detailEl) detailEl.textContent = band.detail;

  if (bubbleEl) {
    const norm = Math.max(-1, Math.min(1, s.smoothDeg / 5));
    const leftPct = 50 + norm * 42;
    bubbleEl.style.left = `${leftPct}%`;
    bubbleEl.style.backgroundColor =
      band.status === 'PASS'
        ? '#22C55E'
        : band.status === 'CAUTION'
        ? '#F59E0B'
        : '#EF4444';
  }

  if (flowEl) {
    if (Math.abs(gradePct) < 0.2) flowEl.textContent = 'FLAT / LEVEL';
    else if (s.smoothDeg > 0) flowEl.textContent = 'WATER FLOWS RIGHT →';
    else flowEl.textContent = '← WATER FLOWS LEFT';
  }
}

/* ==========================================================================
   SCREEN 5: BURIED-LINE PIN & OPEN-TRENCH PHOTO MAP
   ========================================================================== */
function renderPinsScreen(main) {
  const job = state.jobsites.find((j) => j.id === state.activeJobId);
  if (!job) {
    navigate('jobs');
    return;
  }
  const pins = state.allPins.filter((p) => p.jobsite_id === job.id);

  main.innerHTML = `
    <div class="schematic-canvas-wrap">
      <canvas id="schematic-canvas" class="schematic-canvas" width="640" height="320"></canvas>
    </div>

    <p class="section-label">APWA Utility Classification</p>
    <div class="utility-bar">
      ${Object.entries(UTILITY_META)
        .map(
          ([key, meta]) => `
          <button type="button" class="util-pill ${
            state.pins.selectedType === key ? 'active' : ''
          }" data-util-type="${key}">
            <span class="util-dot" style="background:${meta.color};"></span>
            <span>${esc(meta.label.split(' ')[0])}</span>
          </button>`
        )
        .join('')}
    </div>

    <button type="button" class="btn btn-primary btn-field btn-block" id="btn-open-pin-modal" style="margin-bottom:14px;">
      + Drop ${esc(UTILITY_META[state.pins.selectedType].label)} Pin
    </button>

    <div class="card">
      <div class="card-title">Logged Buried-Line Pins (${pins.length})</div>
      ${
        pins.length === 0
          ? `<p class="muted" style="margin:0;">No pins dropped yet. Select a utility class and tap Drop Pin.</p>`
          : pins
              .map((p) => {
                const meta = UTILITY_META[p.utility_type] || UTILITY_META.water;
                return `
                  <div class="record-row">
                    <div style="display:flex; gap:10px; align-items:flex-start;">
                      ${
                        p.photo_data
                          ? `<img src="${p.photo_data}" alt="Trench" style="width:58px; height:58px; object-fit:cover; border-radius:8px; border:1.5px solid #9CA3AF; flex-shrink:0;" />`
                          : `<div style="width:58px; height:58px; border-radius:8px; background:#F3F4F6; border:1.5px solid #D1D5DB; display:flex; align-items:center; justify-content:center; font-weight:900; color:${meta.color}; flex-shrink:0;">PIN</div>`
                      }
                      <div>
                        <strong style="color:${meta.color};">${esc(meta.label)}</strong>
                        &bull; <strong>${Number(p.depth_in || 0).toFixed(0)} in deep</strong><br />
                        <span class="muted">${esc(p.conduit_spec || 'No conduit spec')}</span><br />
                        <span class="muted" style="font-size:0.8rem;">
                          ${
                            p.coords && p.coords.lat != null
                              ? `${p.coords.lat.toFixed(5)}, ${p.coords.lng.toFixed(5)} (±${Number(
                                  p.coords.accuracy || 0
                                ).toFixed(0)} ft)`
                              : p.offset_ft
                              ? `Offset: ${p.offset_ft.eastFt} ft E, ${p.offset_ft.northFt} ft N`
                              : 'No GPS'
                          }
                        </span>
                      </div>
                    </div>
                    <button type="button" class="btn btn-danger btn-sm" data-del-pin="${esc(p.id)}">Del</button>
                  </div>`;
              })
              .join('')
      }
    </div>
  `;

  drawSchematicPlot(job, pins);

  main.querySelectorAll('[data-util-type]').forEach((btn) => {
    btn.onclick = () => {
      state.pins.selectedType = btn.dataset.utilType;
      renderPinsScreen(main);
    };
  });

  document.getElementById('btn-open-pin-modal').onclick = () =>
    openDropPinModal(job);

  main.querySelectorAll('[data-del-pin]').forEach((btn) => {
    btn.onclick = async () => {
      await deleteUtilityPin(btn.dataset.delPin, job.id);
      await refreshData();
      showToast('Utility pin deleted');
      renderPinsScreen(main);
    };
  });
}

function drawSchematicPlot(job, pins) {
  const canvas = document.getElementById('schematic-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const cx = w / 2;
  const cy = h / 2;
  ctx.strokeStyle = '#9CA3AF';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(cx, 10);
  ctx.lineTo(cx, h - 10);
  ctx.moveTo(10, cy);
  ctx.lineTo(w - 10, cy);
  ctx.stroke();
  ctx.setLineDash([]);

  const origin = job.centroid || (pins[0]?.coords ? pins[0].coords : null);
  const plotted = pins.map((p, idx) => {
    let east = 0;
    let north = 0;
    if (p.offset_ft && (p.offset_ft.eastFt || p.offset_ft.northFt)) {
      east = Number(p.offset_ft.eastFt) || 0;
      north = Number(p.offset_ft.northFt) || 0;
    } else if (origin && p.coords && p.coords.lat != null) {
      const off = latLngOffsetFt(origin.lat, origin.lng, p.coords.lat, p.coords.lng);
      east = off.eastFt;
      north = off.northFt;
    } else {
      east = (idx + 1) * 10;
      north = (idx % 2 === 0 ? 1 : -1) * 8;
    }
    return { pin: p, east, north };
  });

  const maxSpan = Math.max(
    30,
    ...plotted.map((pt) => Math.max(Math.abs(pt.east), Math.abs(pt.north)) * 1.35)
  );
  const pxPerFt = (Math.min(w, h) * 0.42) / maxSpan;

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('CENTROID (0,0)', cx + 10, cy - 6);

  for (let i = 0; i < plotted.length; i++) {
    const { pin, east, north } = plotted[i];
    const px = cx + east * pxPerFt;
    const py = cy - north * pxPerFt;
    const meta = UTILITY_META[pin.utility_type] || UTILITY_META.water;

    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();

    ctx.fillStyle = meta.color;
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`#${i + 1} ${pin.depth_in}"`, px + 12, py + 4);
  }

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('N', w - 26, 22);
  ctx.beginPath();
  ctx.moveTo(w - 21, 28);
  ctx.lineTo(w - 26, 44);
  ctx.lineTo(w - 16, 44);
  ctx.closePath();
  ctx.fill();

  const scaleFt = Math.round(maxSpan / 2);
  const barPx = scaleFt * pxPerFt;
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(16, h - 18);
  ctx.lineTo(16 + barPx, h - 18);
  ctx.stroke();
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`Scale: ${scaleFt} ft (Offline Schematic)`, 16, h - 25);
}

function openDropPinModal(job) {
  let capturedCoords = null;
  let capturedPhoto = null;

  openModal(`
    <div class="modal-header">
      <h2>Drop Buried-Line Pin</h2>
      <button type="button" class="btn btn-sm" id="pin-modal-close">Close</button>
    </div>
    <form id="drop-pin-form">
      <div class="form-grid-2">
        <div class="field-group">
          <label for="pin-type">Utility Class</label>
          <select id="pin-type" class="select">
            ${Object.entries(UTILITY_META)
              .map(
                ([k, m]) =>
                  `<option value="${k}" ${
                    k === state.pins.selectedType ? 'selected' : ''
                  }>${esc(m.label)}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field-group">
          <label for="pin-depth">Depth (inches) *</label>
          <input id="pin-depth" class="input" type="number" step="1" min="0" required value="18" />
        </div>
      </div>

      <div class="field-group">
        <label for="pin-conduit">Conduit / Pipe Specification</label>
        <input id="pin-conduit" class="input" placeholder='e.g., 4" Perf PVC or 2" Sch 40 PVC' />
      </div>

      <div class="field-group">
        <button type="button" class="btn btn-dark btn-block" id="btn-pin-gps">
          Acquire Pin GPS Coordinates
        </button>
        <div class="muted" id="pin-gps-status" style="margin-top:4px;">GPS not locked yet</div>
      </div>

      <div class="form-grid-2">
        <div class="field-group">
          <label for="pin-off-e">Manual East Offset (ft)</label>
          <input id="pin-off-e" class="input" type="number" step="1" placeholder="Optional" />
        </div>
        <div class="field-group">
          <label for="pin-off-n">Manual North Offset (ft)</label>
          <input id="pin-off-n" class="input" type="number" step="1" placeholder="Optional" />
        </div>
      </div>

      <div class="field-group">
        <label class="btn btn-primary btn-field btn-block" style="margin:0;">
          Take Open-Trench Photo (Auto-Compress 1600px)
          <input id="pin-photo-input" type="file" accept="image/*" capture="environment" hidden />
        </label>
        <div id="pin-photo-preview" style="margin-top:8px;"></div>
      </div>

      <div class="field-group">
        <label for="pin-notes">Trench / As-Built Notes</label>
        <input id="pin-notes" class="input" placeholder="e.g., Tracer wire + caution tape at 12 in" />
      </div>

      <button type="submit" class="btn btn-pass btn-field btn-block">Save Utility Pin</button>
    </form>
  `);

  document.getElementById('pin-modal-close').onclick = closeModal;

  document.getElementById('btn-pin-gps').onclick = async () => {
    const st = document.getElementById('pin-gps-status');
    st.textContent = 'Locking GPS...';
    try {
      const fix = await getSingleGpsFix();
      capturedCoords = { lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy };
      st.textContent = `Locked: ${fix.lat.toFixed(5)}, ${fix.lng.toFixed(5)} (±${fix.accuracy} ft)`;
    } catch (err) {
      st.textContent = `GPS error: ${err.message}`;
    }
  };

  document.getElementById('pin-photo-input').onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const prev = document.getElementById('pin-photo-preview');
    prev.textContent = 'Compressing photo via Canvas...';
    try {
      const comp = await compressImageFile(file, 1600, 0.75);
      capturedPhoto = comp.dataUrl;
      prev.innerHTML = `
        <img src="${comp.dataUrl}" alt="Trench preview" style="width:100%; max-height:160px; object-fit:cover; border-radius:8px; border:2px solid #111827;" />
        <div class="muted">${comp.width}x${comp.height}px &bull; ${comp.sizeKB} KB JPEG (0.75 quality)</div>
      `;
    } catch (err) {
      prev.textContent = `Photo error: ${err.message}`;
    }
  };

  document.getElementById('drop-pin-form').onsubmit = async (e) => {
    e.preventDefault();
    const offE = document.getElementById('pin-off-e').value;
    const offN = document.getElementById('pin-off-n').value;
    const offset_ft =
      offE !== '' || offN !== ''
        ? { eastFt: Number(offE) || 0, northFt: Number(offN) || 0 }
        : null;

    await saveUtilityPin({
      jobsite_id: job.id,
      utility_type: document.getElementById('pin-type').value,
      depth_in: Number(document.getElementById('pin-depth').value) || 0,
      conduit_spec: document.getElementById('pin-conduit').value,
      coords: capturedCoords,
      offset_ft,
      notes: document.getElementById('pin-notes').value,
      photo_data: capturedPhoto
    });
    await refreshData();
    closeModal();
    showToast('Utility pin saved locally');
    renderPinsScreen(document.getElementById('app-main'));
  };
}

/* ==========================================================================
   SCREEN 6: BRANDED PDF ESTIMATE PREVIEW & EXPORT
   ========================================================================== */
function renderPdfScreen(main) {
  const job = state.jobsites.find((j) => j.id === state.activeJobId);
  if (!job) {
    navigate('jobs');
    return;
  }

  const profile = state.profile || {};
  const scans = state.allScans.filter((s) => s.jobsite_id === job.id);
  const counts = state.allCounts.filter((c) => c.jobsite_id === job.id);
  const runs = state.allRuns.filter((r) => r.jobsite_id === job.id);
  const pins = state.allPins.filter((p) => p.jobsite_id === job.id);
  const o = state.pdfOpts;

  const totalYd3 = scans.reduce((a, s) => a + (Number(s.volume_yd3) || 0), 0);
  const totalTons = scans.reduce((a, s) => a + (Number(s.tons) || 0), 0);
  const totalLoads = scans.reduce((a, s) => a + (Number(s.truckloads) || 0), 0);
  const totalCost = scans.reduce((a, s) => a + (Number(s.cost_est) || 0), 0);

  const totalUnits = counts.reduce((a, c) => a + (Number(c.count) || 0), 0);
  const totalCountCost = counts.reduce((a, c) => a + (Number(c.total_cost) || 0), 0);

  const photos = [];
  counts.forEach((c) => {
    if (c.photo_data) {
      photos.push({
        src: c.photo_data,
        cap: `Count (${c.count} ${c.unit_type}): ${c.label}`
      });
    }
  });
  pins.forEach((p) => {
    if (p.photo_data) {
      const m = UTILITY_META[p.utility_type] || UTILITY_META.water;
      photos.push({
        src: p.photo_data,
        cap: `${m.label} — ${p.depth_in}" (${p.conduit_spec || 'Pin'})`
      });
    }
  });
  scans.forEach((s) => {
    if (s.photo_blob_id) {
      photos.push({
        src: s.photo_blob_id,
        cap: `Stockpile: ${s.label} (${Number(s.volume_yd3).toFixed(1)} yd³)`
      });
    }
  });

  main.innerHTML = `
    <div class="card no-print">
      <div class="card-title">Export Configuration</div>
      <label class="check-row">
        <input type="checkbox" id="opt-vol" ${o.includeVolumes ? 'checked' : ''} />
        <span>Stockpile Volume Schedule (${scans.length})</span>
      </label>
      <label class="check-row">
        <input type="checkbox" id="opt-cnt" ${o.includeCounts ? 'checked' : ''} />
        <span>Yard Material &amp; Unit Count Inventory (${counts.length})</span>
      </label>
      <label class="check-row">
        <input type="checkbox" id="opt-slp" ${o.includeSlopes ? 'checked' : ''} />
        <span>Slope &amp; Drainage Logs (${runs.length})</span>
      </label>
      <label class="check-row">
        <input type="checkbox" id="opt-pin" ${o.includePins ? 'checked' : ''} />
        <span>Utility As-Built Records (${pins.length})</span>
      </label>
      <label class="check-row" style="border-bottom:none;">
        <input type="checkbox" id="opt-pho" ${o.includePhotos ? 'checked' : ''} />
        <span>Field, Trench &amp; Annotated Count Photos (${photos.length})</span>
      </label>
    </div>

    <div class="pdf-sheet" id="pdf-sheet-preview">
      <div class="pdf-sheet-header">
        <div style="display:flex; gap:10px; align-items:center;">
          ${
            profile.logo_base64
              ? `<img src="${profile.logo_base64}" alt="Logo" class="pdf-sheet-logo" />`
              : ''
          }
          <div>
            <div style="font-size:1.15rem; font-weight:900;">${esc(
              profile.business_name || 'Your Company Name'
            )}</div>
            <div class="muted" style="font-size:0.82rem;">
              ${esc([profile.address, profile.phone, profile.license_no ? `Lic #${profile.license_no}` : ''].filter(Boolean).join(' | '))}
            </div>
            ${
              profile.email || profile.estimator_name
                ? `<div class="muted" style="font-size:0.82rem;">${esc(
                    [
                      profile.email || '',
                      profile.estimator_name ? `Estimator: ${profile.estimator_name}` : ''
                    ]
                      .filter(Boolean)
                      .join(' | ')
                  )}</div>`
                : ''
            }
          </div>
        </div>
        <div style="text-align:right; font-size:0.8rem;">
          <strong>FIELD ESTIMATE</strong><br />
          ${new Date().toLocaleDateString()}
        </div>
      </div>

      <div style="background:#F3F4F6; padding:10px; border-radius:8px; margin-bottom:12px; font-size:0.86rem;">
        <strong>Jobsite:</strong> ${esc(job.name)}<br />
        <strong>Client:</strong> ${esc(job.client_name || 'N/A')} ${
          job.client_phone ? `(${esc(job.client_phone)})` : ''
        }<br />
        <strong>Address:</strong> ${esc(job.address || 'N/A')}
        ${
          job.centroid && job.centroid.lat != null
            ? `<br /><strong>GPS Centroid:</strong> ${job.centroid.lat.toFixed(
                5
              )}, ${job.centroid.lng.toFixed(5)} (±${Number(job.centroid.accuracy || 0).toFixed(
                1
              )} ft)`
            : ''
        }
      </div>

      ${
        o.includeVolumes
          ? `<h3 style="margin:10px 0 6px; font-size:0.95rem;">Stockpile Volume Schedule</h3>
             ${
               scans.length === 0
                 ? `<p class="muted">No volume scans logged.</p>`
                 : `<table class="data-table">
                      <thead>
                        <tr><th>Item</th><th>Material</th><th class="num">yd&sup3;</th><th class="num">Tons</th><th class="num">Cost</th></tr>
                      </thead>
                      <tbody>
                        ${scans
                          .map(
                            (s) => `
                            <tr>
                              <td>${esc(s.label)}</td>
                              <td>${esc(s.material_label)}</td>
                              <td class="num">${Number(s.volume_yd3).toFixed(1)}</td>
                              <td class="num">${Number(s.tons).toFixed(1)}</td>
                              <td class="num">${fmtMoney(s.cost_est)}</td>
                            </tr>`
                          )
                          .join('')}
                        <tr style="background:#f8f3e6; font-weight:800;">
                          <td colspan="2">TOTAL (${totalLoads} loads)</td>
                          <td class="num">${totalYd3.toFixed(1)}</td>
                          <td class="num">${totalTons.toFixed(1)}</td>
                          <td class="num">${fmtMoney(totalCost)}</td>
                        </tr>
                      </tbody>
                    </table>`
             }`
          : ''
      }

      ${
        o.includeCounts
          ? `<h3 style="margin:10px 0 6px; font-size:0.95rem;">Yard Material &amp; Unit Count Inventory</h3>
             ${
               counts.length === 0
                 ? `<p class="muted">No discrete item counts logged.</p>`
                 : `<table class="data-table">
                      <thead>
                        <tr><th>Location</th><th>Item</th><th class="num">Qty</th><th class="num">LF</th><th class="num">Total</th></tr>
                      </thead>
                      <tbody>
                        ${counts
                          .map(
                            (c) => `
                            <tr>
                              <td>${esc(c.label)}</td>
                              <td>${esc(c.item_label)}</td>
                              <td class="num">${c.count} ${esc(c.unit_type)}</td>
                              <td class="num">${c.total_lf > 0 ? `${c.total_lf} ft` : '-'}</td>
                              <td class="num">${fmtMoney(c.total_cost)}</td>
                            </tr>`
                          )
                          .join('')}
                        <tr style="background:#f8f3e6; font-weight:800;">
                          <td colspan="2">TOTAL COUNTED ITEMS</td>
                          <td class="num">${totalUnits} units</td>
                          <td class="num">-</td>
                          <td class="num">${fmtMoney(totalCountCost)}</td>
                        </tr>
                      </tbody>
                    </table>`
             }`
          : ''
      }

      ${
        o.includeSlopes
          ? `<h3 style="margin:10px 0 6px; font-size:0.95rem;">Slope &amp; Drainage Logs</h3>
             ${
               runs.length === 0
                 ? `<p class="muted">No slope runs logged.</p>`
                 : `<table class="data-table">
                      <thead>
                        <tr><th>Run</th><th class="num">Len (ft)</th><th class="num">Avg %</th><th class="num">Drop (ft)</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        ${runs
                          .map(
                            (r) => `
                            <tr>
                              <td>${esc(r.label)}</td>
                              <td class="num">${Number(r.run_length_ft).toFixed(1)}</td>
                              <td class="num">${Number(r.avg_grade_pct).toFixed(2)}%</td>
                              <td class="num">${Number(r.elevation_drop_ft).toFixed(2)}</td>
                              <td><span class="badge badge-${r.status.toLowerCase()}">${esc(
                                r.status
                              )}</span></td>
                            </tr>`
                          )
                          .join('')}
                      </tbody>
                    </table>`
             }`
          : ''
      }

      ${
        o.includePins
          ? `<h3 style="margin:10px 0 6px; font-size:0.95rem;">Utility As-Built Records</h3>
             ${
               pins.length === 0
                 ? `<p class="muted">No buried-line pins logged.</p>`
                 : `<table class="data-table">
                      <thead>
                        <tr><th>Utility</th><th class="num">Depth</th><th>Conduit Spec</th><th>Coords</th></tr>
                      </thead>
                      <tbody>
                        ${pins
                          .map((p) => {
                            const m = UTILITY_META[p.utility_type] || UTILITY_META.water;
                            return `
                              <tr>
                                <td style="color:${m.color}; font-weight:800;">${esc(m.label)}</td>
                                <td class="num">${Number(p.depth_in || 0).toFixed(0)}"</td>
                                <td>${esc(p.conduit_spec || '-')}</td>
                                <td>${
                                  p.coords && p.coords.lat != null
                                    ? `${p.coords.lat.toFixed(4)}, ${p.coords.lng.toFixed(4)}`
                                    : 'Offset'
                                }</td>
                              </tr>`;
                          })
                          .join('')}
                      </tbody>
                    </table>`
             }`
          : ''
      }

      ${
        o.includePhotos && photos.length > 0
          ? `<h3 style="margin:10px 0 6px; font-size:0.95rem;">Photo Attachments</h3>
             <div class="photo-grid-2">
               ${photos
                 .map(
                   (ph) => `
                   <div class="photo-card">
                     <img src="${ph.src}" alt="Field photo" />
                     <div class="photo-card-cap">${esc(ph.cap)}</div>
                   </div>`
                 )
                 .join('')}
             </div>`
          : ''
      }

      <div class="legal-box">${esc(LEGAL_811_NOTICE)}</div>

      <div class="sig-grid">
        <div class="sig-line">Client Field Acceptance Signature</div>
        <div class="sig-line">Contractor / Date</div>
      </div>
    </div>

    <div class="sticky-bottom-cta no-print">
      <div class="btn-row">
        <button type="button" class="btn btn-primary btn-field" id="btn-share-pdf">
          Share PDF
        </button>
        <button type="button" class="btn btn-dark btn-field" id="btn-print-pdf">
          Direct Print
        </button>
      </div>
    </div>
  `;

  document.getElementById('opt-vol').onchange = (e) => {
    o.includeVolumes = e.target.checked;
    renderPdfScreen(main);
  };
  document.getElementById('opt-cnt').onchange = (e) => {
    o.includeCounts = e.target.checked;
    renderPdfScreen(main);
  };
  document.getElementById('opt-slp').onchange = (e) => {
    o.includeSlopes = e.target.checked;
    renderPdfScreen(main);
  };
  document.getElementById('opt-pin').onchange = (e) => {
    o.includePins = e.target.checked;
    renderPdfScreen(main);
  };
  document.getElementById('opt-pho').onchange = (e) => {
    o.includePhotos = e.target.checked;
    renderPdfScreen(main);
  };

  document.getElementById('btn-share-pdf').onclick = async () => {
    try {
      showToast('Building branded PDF...');
      const blob = await buildBrandedPdfBlob({
        profile,
        jobsite: job,
        scans,
        counts,
        runs,
        pins,
        options: o
      });
      const res = await shareOrDownloadPdf(blob, null, job.name);
      if (res.method === 'share') showToast('PDF shared via OS Share Sheet');
      else if (res.method === 'download') showToast(`Downloaded ${res.filename}`);
    } catch (err) {
      showToast(`PDF error: ${err.message}`);
    }
  };

  document.getElementById('btn-print-pdf').onclick = () => {
    window.print();
  };
}

/* ==========================================================================
   SCREEN 7: CONTRACTOR BRANDING & CATALOG SETTINGS
   ========================================================================== */
function renderSettingsScreen(main) {
  const p = state.profile || {};

  main.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>Profile Configuration &amp; PDF Branding</span>
        <span class="badge badge-pass">PDF Synced</span>
      </div>
      <form id="profile-form">
        <div class="field-group">
          <label>Square Logo (1:1 — Saved Offline &amp; Printed on PDF Letterhead)</label>
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap; padding:10px; border:1.5px dashed var(--gold-dark); border-radius:10px; background:var(--bg-subtle);">
            <div style="width:76px; height:76px; min-width:76px; border-radius:10px; border:2px solid var(--gold); background:#0d1117; overflow:hidden; display:flex; align-items:center; justify-content:center;">
              ${
                p.logo_base64
                  ? `<img src="${p.logo_base64}" alt="Company square logo" style="width:100%; height:100%; object-fit:cover; display:block;" />`
                  : `<span class="muted" style="font-size:0.72rem; text-align:center; padding:4px;">1:1 Logo</span>`
              }
            </div>
            <div style="flex:1; min-width:170px;">
              <div class="muted" style="font-size:0.78rem; margin-bottom:8px;">Any uploaded image is auto-cropped to a crisp 1:1 square for your PDF header.</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <label class="btn btn-primary btn-sm" style="margin:0;">
                  Upload Square Logo
                  <input id="set-logo-file" type="file" accept="image/*" hidden />
                </label>
                <button type="button" class="btn btn-sm" id="btn-reset-logo">Default</button>
                ${
                  p.logo_base64
                    ? `<button type="button" class="btn btn-danger btn-sm" id="btn-clear-logo">Remove</button>`
                    : ''
                }
              </div>
            </div>
          </div>
        </div>

        <div class="field-group">
          <label for="set-biz">Company Name</label>
          <input id="set-biz" class="input" value="${esc(p.business_name)}" placeholder="Your Company Name" />
        </div>
        <div class="form-grid-2">
          <div class="field-group">
            <label for="set-email">Email Address</label>
            <input id="set-email" class="input" type="email" value="${esc(p.email)}" placeholder="info@company.com" />
          </div>
          <div class="field-group">
            <label for="set-phone">Phone Number</label>
            <input id="set-phone" class="input" type="tel" value="${esc(p.phone)}" placeholder="443-991-9896" />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="field-group">
            <label for="set-addr">Location / Street Address</label>
            <input id="set-addr" class="input" value="${esc(p.address)}" />
          </div>
          <div class="field-group">
            <label for="set-lic">License / Reg #</label>
            <input id="set-lic" class="input" value="${esc(p.license_no)}" />
          </div>
        </div>
        <div class="field-group">
          <label for="set-est">Estimator Name</label>
          <input id="set-est" class="input" value="${esc(p.estimator_name)}" />
        </div>

        <p class="section-label" style="margin-top:14px;">Engineering Defaults</p>
        <div class="btn-row-3">
          <div class="field-group">
            <label for="set-min-pass">Min PASS %</label>
            <input id="set-min-pass" class="input" type="number" step="0.1" value="${p.min_pass_grade ?? 1.0}" />
          </div>
          <div class="field-group">
            <label for="set-max-pass">Max PASS %</label>
            <input id="set-max-pass" class="input" type="number" step="0.1" value="${p.max_pass_grade ?? 2.0}" />
          </div>
          <div class="field-group">
            <label for="set-truck-cap">Truck yd&sup3;</label>
            <input id="set-truck-cap" class="input" type="number" step="1" min="1" value="${p.truck_capacity_yd3 ?? 15}" />
          </div>
        </div>

        <button type="submit" class="btn btn-primary btn-field btn-block">Save Branding &amp; Defaults</button>
      </form>
    </div>

    <!-- v1.1 Yard Unit Catalog Manager -->
    <div class="card">
      <div class="card-title">
        <span>Yard Unit Catalog (Pipes, Posts, Conduit)</span>
        <button type="button" class="btn btn-dark btn-sm" id="btn-add-unit">+ Add</button>
      </div>
      ${state.unitItems
        .map(
          (u) => `
          <div class="mat-item" data-unit-key="${esc(u.key)}">
            <div class="field-group" style="margin-bottom:8px;">
              <label>Item Name</label>
              <input class="input" data-ufield="label" value="${esc(u.label)}" />
            </div>
            <div class="btn-row-3" style="margin-bottom:8px;">
              <div class="field-group" style="margin:0;">
                <label>Unit</label>
                <input class="input" data-ufield="unit_type" value="${esc(u.unit_type)}" />
              </div>
              <div class="field-group" style="margin:0;">
                <label>Len (ft)</label>
                <input class="input" type="number" step="0.5" data-ufield="unit_length_ft" value="${u.unit_length_ft}" />
              </div>
              <div class="field-group" style="margin:0;">
                <label>Price ($)</label>
                <input class="input" type="number" step="0.5" data-ufield="unit_price" value="${u.unit_price}" />
              </div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-pass btn-sm" data-save-unit="${esc(u.key)}">Save Item</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-unit="${esc(u.key)}">Delete</button>
            </div>
          </div>`
        )
        .join('')}
    </div>

    <div class="card">
      <div class="card-title">
        <span>Bulk Material Price List</span>
        <button type="button" class="btn btn-dark btn-sm" id="btn-add-mat">+ Add</button>
      </div>
      ${state.materials
        .map(
          (m) => `
          <div class="mat-item" data-mat-key="${esc(m.key)}">
            <div class="form-grid-2">
              <div class="field-group" style="margin-bottom:8px;">
                <label>Material Name</label>
                <input class="input" data-field="label" value="${esc(m.label)}" />
              </div>
              <div class="field-group" style="margin-bottom:8px;">
                <label>Density (lbs/yd&sup3;)</label>
                <input class="input" type="number" data-field="density_lbs_yd3" value="${m.density_lbs_yd3}" />
              </div>
              <div class="field-group" style="margin-bottom:8px;">
                <label>Unit Price ($)</label>
                <input class="input" type="number" step="0.5" data-field="unit_price" value="${m.unit_price}" />
              </div>
              <div class="field-group" style="margin-bottom:8px;">
                <label>Price Unit / Swell %</label>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                  <select class="select" data-field="price_unit">
                    <option value="ton" ${m.price_unit === 'ton' ? 'selected' : ''}>/ton</option>
                    <option value="yd3" ${m.price_unit === 'yd3' ? 'selected' : ''}>/yd&sup3;</option>
                  </select>
                  <input class="input" type="number" data-field="swell_pct" value="${m.swell_pct}" title="Swell %" />
                </div>
              </div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-pass btn-sm" data-save-mat="${esc(m.key)}">Save Item</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-mat="${esc(m.key)}">Delete</button>
            </div>
          </div>`
        )
        .join('')}
    </div>

    <div class="card">
      <div class="card-title">Data Integrity &amp; Offline Backup</div>
      <div style="display:grid; gap:10px;">
        <button type="button" class="btn btn-dark btn-field btn-block" id="btn-export-json">
          Export Complete Database (JSON)
        </button>
        <label class="btn btn-field btn-block" style="margin:0;">
          Restore Backup (JSON)
          <input id="restore-json-input" type="file" accept="application/json,.json" hidden />
        </label>
        <button type="button" class="btn btn-danger btn-field btn-block" id="btn-reset-demo">
          Reset Demo Data
        </button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>About GradeYard</span>
        <span class="badge badge-pass">v1.3.1</span>
      </div>
      <div style="display:grid; gap:8px; font-size:0.9rem; color:var(--text-muted);">
        <div><strong style="color:var(--text-primary);">Developer:</strong> Harrison AI Agents (harrisonaiagents.com)</div>
        <div><strong style="color:var(--text-primary);">Publisher:</strong> Harrison Arbitrage LLC (D-U-N-S 14-199-8871)</div>
        <div><strong style="color:var(--text-primary);">Architecture:</strong> 100% Offline-First Static PWA (IndexedDB Local Storage)</div>
      </div>
    </div>
  `;

  document.getElementById('profile-form').onsubmit = async (e) => {
    e.preventDefault();
    await saveProfile({
      ...p,
      business_name: document.getElementById('set-biz').value.trim(),
      email: document.getElementById('set-email').value.trim(),
      address: document.getElementById('set-addr').value.trim(),
      phone: document.getElementById('set-phone').value.trim(),
      license_no: document.getElementById('set-lic').value.trim(),
      estimator_name: document.getElementById('set-est').value.trim(),
      min_pass_grade: Number(document.getElementById('set-min-pass').value) || 1.0,
      max_pass_grade: Number(document.getElementById('set-max-pass').value) || 2.0,
      truck_capacity_yd3: Math.max(1, Number(document.getElementById('set-truck-cap').value) || 15)
    });
    await refreshData();
    showToast('Profile configuration & PDF branding saved');
  };

  document.getElementById('set-logo-file').onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const comp = await compressSquareLogoFile(file, 512, 0.86);
      await saveProfile({ ...p, logo_base64: comp.dataUrl, logo_cleared: false });
      await refreshData();
      showToast('Square company logo saved for PDF letterhead');
      renderSettingsScreen(main);
    } catch (err) {
      showToast(err.message);
    }
  };

  const resetLogoBtn = document.getElementById('btn-reset-logo');
  if (resetLogoBtn) {
    resetLogoBtn.onclick = async () => {
      await saveProfile({ ...p, logo_base64: DEFAULT_LOGO_BASE64, logo_cleared: false });
      await refreshData();
      showToast('Default square logo restored');
      renderSettingsScreen(main);
    };
  }

  const clearLogoBtn = document.getElementById('btn-clear-logo');
  if (clearLogoBtn) {
    clearLogoBtn.onclick = async () => {
      await saveProfile({ ...p, logo_base64: '', logo_cleared: true });
      await refreshData();
      showToast('Logo removed from profile & PDF');
      renderSettingsScreen(main);
    };
  }

  // Unit Catalog Handlers
  main.querySelectorAll('[data-save-unit]').forEach((btn) => {
    btn.onclick = async () => {
      const key = btn.dataset.saveUnit;
      const box = main.querySelector(`.mat-item[data-unit-key="${CSS.escape(key)}"]`);
      await saveUnitItem({
        key,
        label: box.querySelector('[data-ufield="label"]').value,
        unit_type: box.querySelector('[data-ufield="unit_type"]').value,
        unit_length_ft: Number(box.querySelector('[data-ufield="unit_length_ft"]').value),
        unit_price: Number(box.querySelector('[data-ufield="unit_price"]').value)
      });
      await refreshData();
      showToast('Yard item updated');
    };
  });

  main.querySelectorAll('[data-del-unit]').forEach((btn) => {
    btn.onclick = async () => {
      await deleteUnitItem(btn.dataset.delUnit);
      await refreshData();
      showToast('Yard item deleted');
      renderSettingsScreen(main);
    };
  });

  document.getElementById('btn-add-unit').onclick = () => {
    openModal(`
      <div class="modal-header">
        <h2>+ Add Yard Unit Item</h2>
        <button type="button" class="btn btn-sm" id="add-unit-close">Close</button>
      </div>
      <form id="add-unit-form">
        <div class="field-group">
          <label for="au-label">Item Label *</label>
          <input id="au-label" class="input" required placeholder='e.g., 36" RCP Concrete Pipe (8 ft)' />
        </div>
        <div class="btn-row-3">
          <div class="field-group">
            <label for="au-type">Unit</label>
            <input id="au-type" class="input" value="ea" required />
          </div>
          <div class="field-group">
            <label for="au-len">Len (ft)</label>
            <input id="au-len" class="input" type="number" step="0.5" value="0" />
          </div>
          <div class="field-group">
            <label for="au-price">Price ($)</label>
            <input id="au-price" class="input" type="number" step="0.5" value="25" required />
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-field btn-block">Add to Yard Catalog</button>
      </form>
    `);
    document.getElementById('add-unit-close').onclick = closeModal;
    document.getElementById('add-unit-form').onsubmit = async (e) => {
      e.preventDefault();
      await saveUnitItem({
        label: document.getElementById('au-label').value,
        unit_type: document.getElementById('au-type').value,
        unit_length_ft: Number(document.getElementById('au-len').value),
        unit_price: Number(document.getElementById('au-price').value)
      });
      await refreshData();
      closeModal();
      showToast('Custom yard item added');
      renderSettingsScreen(main);
    };
  };

  // Bulk Materials Handlers
  main.querySelectorAll('[data-save-mat]').forEach((btn) => {
    btn.onclick = async () => {
      const key = btn.dataset.saveMat;
      const box = main.querySelector(`.mat-item[data-mat-key="${CSS.escape(key)}"]`);
      await saveMaterial({
        key,
        label: box.querySelector('[data-field="label"]').value,
        density_lbs_yd3: Number(box.querySelector('[data-field="density_lbs_yd3"]').value),
        unit_price: Number(box.querySelector('[data-field="unit_price"]').value),
        price_unit: box.querySelector('[data-field="price_unit"]').value,
        swell_pct: Number(box.querySelector('[data-field="swell_pct"]').value)
      });
      await refreshData();
      showToast('Material updated');
    };
  });

  main.querySelectorAll('[data-del-mat]').forEach((btn) => {
    btn.onclick = async () => {
      await deleteMaterial(btn.dataset.delMat);
      await refreshData();
      showToast('Material deleted');
      renderSettingsScreen(main);
    };
  });

  document.getElementById('btn-add-mat').onclick = () => {
    openModal(`
      <div class="modal-header">
        <h2>+ Add Bulk Material</h2>
        <button type="button" class="btn btn-sm" id="add-mat-close">Close</button>
      </div>
      <form id="add-mat-form">
        <div class="field-group">
          <label for="am-label">Material Label *</label>
          <input id="am-label" class="input" required placeholder="e.g., #21A Quarry Process" />
        </div>
        <div class="form-grid-2">
          <div class="field-group">
            <label for="am-den">Density (lbs/yd&sup3;)</label>
            <input id="am-den" class="input" type="number" value="2800" required />
          </div>
          <div class="field-group">
            <label for="am-swell">Swell Factor (%)</label>
            <input id="am-swell" class="input" type="number" value="12" required />
          </div>
          <div class="field-group">
            <label for="am-price">Unit Price ($)</label>
            <input id="am-price" class="input" type="number" step="0.5" value="36" required />
          </div>
          <div class="field-group">
            <label for="am-unit">Pricing Unit</label>
            <select id="am-unit" class="select">
              <option value="ton">Per Ton ($/ton)</option>
              <option value="yd3">Per Cubic Yard ($/yd&sup3;)</option>
            </select>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-field btn-block">Add to Catalog</button>
      </form>
    `);
    document.getElementById('add-mat-close').onclick = closeModal;
    document.getElementById('add-mat-form').onsubmit = async (e) => {
      e.preventDefault();
      await saveMaterial({
        label: document.getElementById('am-label').value,
        density_lbs_yd3: Number(document.getElementById('am-den').value),
        swell_pct: Number(document.getElementById('am-swell').value),
        unit_price: Number(document.getElementById('am-price').value),
        price_unit: document.getElementById('am-unit').value
      });
      await refreshData();
      closeModal();
      showToast('Custom bulk material added');
      renderSettingsScreen(main);
    };
  };

  document.getElementById('btn-export-json').onclick = async () => {
    const data = await exportDatabaseJSON();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GradeYard_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('Exported GradeYard JSON backup');
  };

  document.getElementById('restore-json-input').onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await restoreDatabaseJSON(parsed);
      await refreshData();
      showToast('Database restored from backup');
      renderSettingsScreen(main);
    } catch (err) {
      showToast(`Restore failed: ${err.message}`);
    }
  };

  document.getElementById('btn-reset-demo').onclick = async () => {
    if (!confirm('Reset all local data and load the GradeYard v1.2 demo jobsite?')) return;
    const demoId = await resetDemoData();
    await refreshData();
    showToast('Demo data loaded');
    navigate('job-detail', { jobId: demoId });
  };
}

/* ==================== Bootstrap ==================== */
async function boot() {
  await initDatabase();
  await refreshData();

  slopeController = new SlopeSensorController(
    ({ smoothDeg, rawDeg, tareOffsetDeg }) => {
      state.slope.smoothDeg = smoothDeg;
      state.slope.rawDeg = rawDeg;
      state.slope.tareOffsetDeg = tareOffsetDeg;
      updateLiveSlopeDom();
    },
    ({ state: st, message }) => {
      state.slope.sensorState = st;
      state.slope.sensorMsg = message;
      const msgEl = document.getElementById('imu-status-msg');
      if (msgEl) msgEl.textContent = message;
      if (state.screen === 'slope') render();
    }
  );

  gpsWatcher = new GpsWatcher(
    (fix) => {
      if (!state.slope.startPoint) {
        state.slope.startPoint = { lat: fix.lat, lng: fix.lng };
      }
      state.slope.lastFix = fix;
      state.slope.gpsDistFt = haversineDistanceFt(
        state.slope.startPoint.lat,
        state.slope.startPoint.lng,
        fix.lat,
        fix.lng
      );
      if (state.screen === 'slope') {
        const meta = document.getElementById('run-gps-meta');
        if (meta) {
          meta.innerHTML = `GPS Distance: <strong>${state.slope.gpsDistFt.toFixed(
            1
          )} ft</strong> &bull; Samples Logged: <strong>${
            state.slope.samples.length
          }</strong> &bull; GPS ±${fix.accuracy} ft`;
        }
      }
    },
    (err) => {
      showToast(`GPS Watch: ${err.message || err}`);
    }
  );

  wakeLock = new WakeLockController(({ active }) => {
    state.slope.wakeActive = active;
  });

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.onclick = () => navigate(btn.dataset.tab);
  });

  document.getElementById('btn-header-back').onclick = () => {
    if (state.screen === 'pins' || state.screen === 'pdf-export') {
      navigate('job-detail', { jobId: state.activeJobId });
    } else {
      navigate('jobs');
    }
  };

  document.getElementById('modal-backdrop').onclick = (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  };

  updateNetworkPill();
  window.addEventListener('online', updateNetworkPill);
  window.addEventListener('offline', updateNetworkPill);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }

  render();
}

boot();
