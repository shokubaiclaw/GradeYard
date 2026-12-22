/**
 * GradeYard IndexedDB Persistence Layer (GradeYardDB, Version 2)
 * v1.1 adds discrete yard item counting (item_counts) & civil/sitework unit_catalog
 * alongside the 6 core Phase-1 stores.
 */

export const DB_NAME = 'GradeYardDB';
export const DB_VERSION = 2;

export const DEFAULT_MATERIALS = [
  {
    key: 'crushed_stone_57',
    label: '#57 Crushed Stone',
    density_lbs_yd3: 2800,
    unit_price: 42.0,
    price_unit: 'ton',
    swell_pct: 15
  },
  {
    key: 'crusher_run_cr6',
    label: 'CR-6 Crusher Run',
    density_lbs_yd3: 3000,
    unit_price: 34.0,
    price_unit: 'ton',
    swell_pct: 10
  },
  {
    key: 'riprap_class1',
    label: 'Class I Granite Riprap',
    density_lbs_yd3: 2600,
    unit_price: 58.0,
    price_unit: 'ton',
    swell_pct: 15
  },
  {
    key: 'pea_gravel',
    label: 'Pea Gravel',
    density_lbs_yd3: 2700,
    unit_price: 48.0,
    price_unit: 'ton',
    swell_pct: 12
  },
  {
    key: 'masonry_sand',
    label: 'Masonry Sand',
    density_lbs_yd3: 2700,
    unit_price: 38.0,
    price_unit: 'ton',
    swell_pct: 15
  },
  {
    key: 'topsoil_screened',
    label: 'Screened Topsoil',
    density_lbs_yd3: 2200,
    unit_price: 32.0,
    price_unit: 'yd3',
    swell_pct: 20
  },
  {
    key: 'mulch_hardwood',
    label: 'Hardwood Mulch',
    density_lbs_yd3: 800,
    unit_price: 28.0,
    price_unit: 'yd3',
    swell_pct: 10
  },
  {
    key: 'fill_dirt_bank',
    label: 'Bank Fill Dirt',
    density_lbs_yd3: 2500,
    unit_price: 18.0,
    price_unit: 'yd3',
    swell_pct: 20
  }
];

export const DEFAULT_UNIT_ITEMS = [
  {
    key: 'rcp_15_8ft',
    label: '15" RCP Concrete Pipe (8 ft)',
    unit_type: 'joint',
    unit_length_ft: 8,
    unit_price: 210.0
  },
  {
    key: 'rcp_18_8ft',
    label: '18" RCP Concrete Pipe (8 ft)',
    unit_type: 'joint',
    unit_length_ft: 8,
    unit_price: 265.0
  },
  {
    key: 'rcp_24_8ft',
    label: '24" RCP Concrete Pipe (8 ft)',
    unit_type: 'joint',
    unit_length_ft: 8,
    unit_price: 360.0
  },
  {
    key: 'manhole_cone',
    label: 'Precast Manhole Cone / Riser',
    unit_type: 'ea',
    unit_length_ft: 0,
    unit_price: 485.0
  },
  {
    key: 'hdpe_corr_12',
    label: '12" Corrugated HDPE Pipe (20 ft)',
    unit_type: 'stick',
    unit_length_ft: 20,
    unit_price: 195.0
  },
  {
    key: 'pvc_sch40_2_sweep',
    label: '2" Sch 40 PVC Conduit Sweep',
    unit_type: 'ea',
    unit_length_ft: 0,
    unit_price: 24.0
  },
  {
    key: 'hdpe_power_2_red',
    label: '2" HDPE Power Conduit (Red Stripe)',
    unit_type: 'stick',
    unit_length_ft: 20,
    unit_price: 48.0
  },
  {
    key: 'steel_tpost_6ft',
    label: '6-ft Steel T-Post (Silt Fence)',
    unit_type: 'ea',
    unit_length_ft: 0,
    unit_price: 7.5
  },
  {
    key: 'u_channel_post',
    label: 'Galvanized U-Channel Post',
    unit_type: 'ea',
    unit_length_ft: 0,
    unit_price: 18.0
  }
];

export const DEFAULT_LOGO_BASE64 = "";

export const DEFAULT_PROFILE = {
  id: 'profile_main',
  business_name: '',
  email: '',
  address: '',
  estimator_name: '',
  phone: '',
  license_no: '',
  logo_base64: '',
  logo_cleared: true,
  truck_capacity_yd3: 15,
  min_pass_grade: 1.0,
  max_pass_grade: 2.0
};

let dbPromise = null;

export function generateId(prefix = 'gy') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function openDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains('jobsites')) {
        const jobs = db.createObjectStore('jobsites', { keyPath: 'id' });
        jobs.createIndex('by_name', 'name', { unique: false });
        jobs.createIndex('by_date', 'updated_at', { unique: false });
      }

      if (!db.objectStoreNames.contains('volume_scans')) {
        const scans = db.createObjectStore('volume_scans', { keyPath: 'id' });
        scans.createIndex('by_jobsite', 'jobsite_id', { unique: false });
        scans.createIndex('by_material', 'material_key', { unique: false });
      }

      if (!db.objectStoreNames.contains('slope_runs')) {
        const runs = db.createObjectStore('slope_runs', { keyPath: 'id' });
        runs.createIndex('by_jobsite', 'jobsite_id', { unique: false });
      }

      if (!db.objectStoreNames.contains('utility_pins')) {
        const pins = db.createObjectStore('utility_pins', { keyPath: 'id' });
        pins.createIndex('by_jobsite', 'jobsite_id', { unique: false });
        pins.createIndex('by_type', 'utility_type', { unique: false });
      }

      if (!db.objectStoreNames.contains('materials_catalog')) {
        db.createObjectStore('materials_catalog', { keyPath: 'key' });
      }

      if (!db.objectStoreNames.contains('contractor_profile')) {
        db.createObjectStore('contractor_profile', { keyPath: 'id' });
      }

      // v1.1 stores: Discrete yard item counts & editable unit catalog
      if (!db.objectStoreNames.contains('item_counts')) {
        const counts = db.createObjectStore('item_counts', { keyPath: 'id' });
        counts.createIndex('by_jobsite', 'jobsite_id', { unique: false });
        counts.createIndex('by_item', 'item_key', { unique: false });
      }

      if (!db.objectStoreNames.contains('unit_catalog')) {
        db.createObjectStore('unit_catalog', { keyPath: 'key' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  return dbPromise;
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
  });
}

function reqDone(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function initDatabase() {
  const db = await openDB();

  // Seed materials_catalog if empty (or ensure Riprap exists on upgrade)
  const existingMaterials = await getAllMaterials();
  if (existingMaterials.length === 0) {
    const tx = db.transaction('materials_catalog', 'readwrite');
    const store = tx.objectStore('materials_catalog');
    for (const mat of DEFAULT_MATERIALS) {
      store.put(mat);
    }
    await txDone(tx);
  } else if (!existingMaterials.some((m) => m.key === 'riprap_class1')) {
    const riprap = DEFAULT_MATERIALS.find((m) => m.key === 'riprap_class1');
    if (riprap) await saveMaterial(riprap);
  }

  // Seed unit_catalog if empty
  const existingUnits = await getAllUnitItems();
  if (existingUnits.length === 0) {
    const tx = db.transaction('unit_catalog', 'readwrite');
    const store = tx.objectStore('unit_catalog');
    for (const item of DEFAULT_UNIT_ITEMS) {
      store.put(item);
    }
    await txDone(tx);
  }

  // Seed contractor_profile with neutral editable fields on first launch (v1.3.3 Public Release)
  const profile = await getProfile();
  if (!profile) {
    await saveProfile(DEFAULT_PROFILE);
  } else if (profile.email === undefined || profile.logo_base64 === undefined) {
    await saveProfile({
      ...profile,
      email: profile.email !== undefined ? profile.email : '',
      logo_base64: profile.logo_base64 || ''
    });
  }

  return db;
}

/* ---------- Contractor Profile ---------- */

export async function getProfile() {
  const db = await openDB();
  const tx = db.transaction('contractor_profile', 'readonly');
  const res = await reqDone(tx.objectStore('contractor_profile').get('profile_main'));
  return res || null;
}

export async function saveProfile(profile) {
  const db = await openDB();
  const tx = db.transaction('contractor_profile', 'readwrite');
  const record = { ...DEFAULT_PROFILE, ...profile, id: 'profile_main' };
  tx.objectStore('contractor_profile').put(record);
  await txDone(tx);
  return record;
}

/* ---------- Bulk Materials Catalog ---------- */

export async function getAllMaterials() {
  const db = await openDB();
  const tx = db.transaction('materials_catalog', 'readonly');
  const list = await reqDone(tx.objectStore('materials_catalog').getAll());
  return list.sort((a, b) => a.label.localeCompare(b.label));
}

export async function saveMaterial(material) {
  const db = await openDB();
  const tx = db.transaction('materials_catalog', 'readwrite');
  const key =
    material.key ||
    material.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') ||
    generateId('mat');
  const record = {
    key,
    label: String(material.label || 'Custom Material').trim(),
    density_lbs_yd3: Math.max(100, Number(material.density_lbs_yd3) || 2500),
    unit_price: Math.max(0, Number(material.unit_price) || 0),
    price_unit: material.price_unit === 'yd3' ? 'yd3' : 'ton',
    swell_pct: Number(material.swell_pct) || 0
  };
  tx.objectStore('materials_catalog').put(record);
  await txDone(tx);
  return record;
}

export async function deleteMaterial(key) {
  const db = await openDB();
  const tx = db.transaction('materials_catalog', 'readwrite');
  tx.objectStore('materials_catalog').delete(key);
  await txDone(tx);
}

/* ---------- Discrete Yard Unit Catalog (v1.1) ---------- */

export async function getAllUnitItems() {
  const db = await openDB();
  const tx = db.transaction('unit_catalog', 'readonly');
  const list = await reqDone(tx.objectStore('unit_catalog').getAll());
  return list.sort((a, b) => a.label.localeCompare(b.label));
}

export async function saveUnitItem(item) {
  const db = await openDB();
  const tx = db.transaction('unit_catalog', 'readwrite');
  const key =
    item.key ||
    item.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') ||
    generateId('unit');
  const record = {
    key,
    label: String(item.label || 'Custom Yard Item').trim(),
    unit_type: String(item.unit_type || 'ea').trim(),
    unit_length_ft: Math.max(0, Number(item.unit_length_ft) || 0),
    unit_price: Math.max(0, Number(item.unit_price) || 0)
  };
  tx.objectStore('unit_catalog').put(record);
  await txDone(tx);
  return record;
}

export async function deleteUnitItem(key) {
  const db = await openDB();
  const tx = db.transaction('unit_catalog', 'readwrite');
  tx.objectStore('unit_catalog').delete(key);
  await txDone(tx);
}

/* ---------- Jobsites ---------- */

export async function getAllJobsites() {
  const db = await openDB();
  const tx = db.transaction('jobsites', 'readonly');
  const list = await reqDone(tx.objectStore('jobsites').getAll());
  return list.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
}

export async function getJobsite(id) {
  const db = await openDB();
  const tx = db.transaction('jobsites', 'readonly');
  return reqDone(tx.objectStore('jobsites').get(id));
}

export async function saveJobsite(jobsite) {
  const db = await openDB();
  const now = new Date().toISOString();
  const record = {
    id: jobsite.id || generateId('job'),
    name: String(jobsite.name || 'Untitled Jobsite').trim(),
    client_name: String(jobsite.client_name || '').trim(),
    client_phone: String(jobsite.client_phone || '').trim(),
    address: String(jobsite.address || '').trim(),
    status: jobsite.status || 'Active',
    centroid: jobsite.centroid || null,
    notes: String(jobsite.notes || ''),
    created_at: jobsite.created_at || now,
    updated_at: now
  };
  const tx = db.transaction('jobsites', 'readwrite');
  tx.objectStore('jobsites').put(record);
  await txDone(tx);
  return record;
}

export async function deleteJobsite(id) {
  const db = await openDB();
  const [scans, runs, pins, counts] = await Promise.all([
    getVolumeScansByJobsite(id),
    getSlopeRunsByJobsite(id),
    getUtilityPinsByJobsite(id),
    getItemCountsByJobsite(id)
  ]);
  const tx = db.transaction(
    ['jobsites', 'volume_scans', 'slope_runs', 'utility_pins', 'item_counts'],
    'readwrite'
  );
  tx.objectStore('jobsites').delete(id);
  for (const s of scans) tx.objectStore('volume_scans').delete(s.id);
  for (const r of runs) tx.objectStore('slope_runs').delete(r.id);
  for (const p of pins) tx.objectStore('utility_pins').delete(p.id);
  for (const c of counts) tx.objectStore('item_counts').delete(c.id);
  await txDone(tx);
}

async function touchJobsite(jobsiteId) {
  if (!jobsiteId) return;
  const job = await getJobsite(jobsiteId);
  if (job) {
    await saveJobsite(job);
  }
}

/* ---------- Volume Scans ---------- */

export async function getVolumeScansByJobsite(jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('volume_scans', 'readonly');
  const idx = tx.objectStore('volume_scans').index('by_jobsite');
  const list = await reqDone(idx.getAll(jobsiteId));
  return list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function getAllVolumeScans() {
  const db = await openDB();
  const tx = db.transaction('volume_scans', 'readonly');
  return reqDone(tx.objectStore('volume_scans').getAll());
}

export async function saveVolumeScan(scan) {
  const db = await openDB();
  const record = {
    id: scan.id || generateId('vol'),
    jobsite_id: scan.jobsite_id,
    label: String(scan.label || 'Stockpile Scan').trim(),
    shape_type: scan.shape_type || 'cone',
    dimensions: scan.dimensions || {},
    material_key: scan.material_key || 'crushed_stone_57',
    material_label: scan.material_label || '#57 Crushed Stone',
    density_lbs_yd3: Number(scan.density_lbs_yd3) || 2800,
    swell_pct: Number(scan.swell_pct) || 0,
    raw_yd3: Number(scan.raw_yd3) || 0,
    volume_yd3: Number(scan.volume_yd3) || 0,
    tons: Number(scan.tons) || 0,
    truckloads: Number(scan.truckloads) || 0,
    cost_est: Number(scan.cost_est) || 0,
    photo_blob_id: scan.photo_blob_id || null,
    created_at: scan.created_at || new Date().toISOString()
  };
  const tx = db.transaction('volume_scans', 'readwrite');
  tx.objectStore('volume_scans').put(record);
  await txDone(tx);
  await touchJobsite(record.jobsite_id);
  return record;
}

export async function deleteVolumeScan(id, jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('volume_scans', 'readwrite');
  tx.objectStore('volume_scans').delete(id);
  await txDone(tx);
  await touchJobsite(jobsiteId);
}

/* ---------- Discrete Yard Item Counts (v1.1) ---------- */

export async function getItemCountsByJobsite(jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('item_counts', 'readonly');
  const idx = tx.objectStore('item_counts').index('by_jobsite');
  const list = await reqDone(idx.getAll(jobsiteId));
  return list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function getAllItemCounts() {
  const db = await openDB();
  const tx = db.transaction('item_counts', 'readonly');
  return reqDone(tx.objectStore('item_counts').getAll());
}

export async function saveItemCount(rec) {
  const db = await openDB();
  const count = Math.max(0, Math.round(Number(rec.count) || 0));
  const unitLen = Math.max(0, Number(rec.unit_length_ft) || 0);
  const unitPrice = Math.max(0, Number(rec.unit_price) || 0);
  const record = {
    id: rec.id || generateId('cnt'),
    jobsite_id: rec.jobsite_id,
    label: String(rec.label || rec.item_label || 'Yard Count').trim(),
    item_key: rec.item_key || 'custom',
    item_label: String(rec.item_label || 'Custom Item').trim(),
    unit_type: String(rec.unit_type || 'ea').trim(),
    unit_length_ft: unitLen,
    count,
    total_lf: Number((count * unitLen).toFixed(1)),
    unit_price: unitPrice,
    total_cost: Number((count * unitPrice).toFixed(2)),
    notes: String(rec.notes || '').trim(),
    photo_data: rec.photo_data || null,
    markers: Array.isArray(rec.markers) ? rec.markers : [],
    created_at: rec.created_at || new Date().toISOString()
  };
  const tx = db.transaction('item_counts', 'readwrite');
  tx.objectStore('item_counts').put(record);
  await txDone(tx);
  await touchJobsite(record.jobsite_id);
  return record;
}

export async function deleteItemCount(id, jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('item_counts', 'readwrite');
  tx.objectStore('item_counts').delete(id);
  await txDone(tx);
  await touchJobsite(jobsiteId);
}

/* ---------- Slope Runs ---------- */

export async function getSlopeRunsByJobsite(jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('slope_runs', 'readonly');
  const idx = tx.objectStore('slope_runs').index('by_jobsite');
  const list = await reqDone(idx.getAll(jobsiteId));
  return list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function getAllSlopeRuns() {
  const db = await openDB();
  const tx = db.transaction('slope_runs', 'readonly');
  return reqDone(tx.objectStore('slope_runs').getAll());
}

export async function saveSlopeRun(run) {
  const db = await openDB();
  const record = {
    id: run.id || generateId('slp'),
    jobsite_id: run.jobsite_id,
    label: String(run.label || 'Drainage Run').trim(),
    start_point: run.start_point || null,
    end_point: run.end_point || null,
    run_length_ft: Number(run.run_length_ft) || 0,
    avg_grade_pct: Number(run.avg_grade_pct) || 0,
    elevation_drop_ft: Number(run.elevation_drop_ft) || 0,
    status: run.status || 'PASS',
    samples: Array.isArray(run.samples) ? run.samples : [],
    created_at: run.created_at || new Date().toISOString()
  };
  const tx = db.transaction('slope_runs', 'readwrite');
  tx.objectStore('slope_runs').put(record);
  await txDone(tx);
  await touchJobsite(record.jobsite_id);
  return record;
}

export async function deleteSlopeRun(id, jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('slope_runs', 'readwrite');
  tx.objectStore('slope_runs').delete(id);
  await txDone(tx);
  await touchJobsite(jobsiteId);
}

/* ---------- Utility Pins ---------- */

export async function getUtilityPinsByJobsite(jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('utility_pins', 'readonly');
  const idx = tx.objectStore('utility_pins').index('by_jobsite');
  const list = await reqDone(idx.getAll(jobsiteId));
  return list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function getAllUtilityPins() {
  const db = await openDB();
  const tx = db.transaction('utility_pins', 'readonly');
  return reqDone(tx.objectStore('utility_pins').getAll());
}

export async function saveUtilityPin(pin) {
  const db = await openDB();
  const record = {
    id: pin.id || generateId('pin'),
    jobsite_id: pin.jobsite_id,
    utility_type: pin.utility_type || 'water',
    depth_in: Number(pin.depth_in) || 0,
    conduit_spec: String(pin.conduit_spec || '').trim(),
    coords: pin.coords || null,
    offset_ft: pin.offset_ft || null,
    notes: String(pin.notes || '').trim(),
    photo_data: pin.photo_data || null,
    created_at: pin.created_at || new Date().toISOString()
  };
  const tx = db.transaction('utility_pins', 'readwrite');
  tx.objectStore('utility_pins').put(record);
  await txDone(tx);
  await touchJobsite(record.jobsite_id);
  return record;
}

export async function deleteUtilityPin(id, jobsiteId) {
  const db = await openDB();
  const tx = db.transaction('utility_pins', 'readwrite');
  tx.objectStore('utility_pins').delete(id);
  await txDone(tx);
  await touchJobsite(jobsiteId);
}

/* ---------- Full JSON Backup, Restore & Demo Reset ---------- */

export async function exportDatabaseJSON() {
  const [
    jobsites,
    volume_scans,
    item_counts,
    slope_runs,
    utility_pins,
    materials_catalog,
    unit_catalog,
    profile
  ] = await Promise.all([
    getAllJobsites(),
    getAllVolumeScans(),
    getAllItemCounts(),
    getAllSlopeRuns(),
    getAllUtilityPins(),
    getAllMaterials(),
    getAllUnitItems(),
    getProfile()
  ]);

  return {
    app: 'GradeYard',
    schema_version: DB_VERSION,
    exported_at: new Date().toISOString(),
    data: {
      jobsites,
      volume_scans,
      item_counts,
      slope_runs,
      utility_pins,
      materials_catalog,
      unit_catalog,
      contractor_profile: profile ? [profile] : [DEFAULT_PROFILE]
    }
  };
}

export async function restoreDatabaseJSON(backup) {
  if (!backup || !backup.data || typeof backup.data !== 'object') {
    throw new Error('Invalid GradeYard backup JSON format.');
  }
  const db = await openDB();
  const storeNames = [
    'jobsites',
    'volume_scans',
    'item_counts',
    'slope_runs',
    'utility_pins',
    'materials_catalog',
    'unit_catalog',
    'contractor_profile'
  ];
  const tx = db.transaction(storeNames, 'readwrite');
  for (const name of storeNames) {
    const store = tx.objectStore(name);
    store.clear();
    const items = Array.isArray(backup.data[name]) ? backup.data[name] : [];
    for (const item of items) {
      store.put(item);
    }
  }
  await txDone(tx);
}

export async function resetDemoData() {
  const now = new Date().toISOString();
  const demoJobId = 'demo_job_driveway_01';

  const demoBackup = {
    app: 'GradeYard',
    schema_version: DB_VERSION,
    exported_at: now,
    data: {
      contractor_profile: [DEFAULT_PROFILE],
      materials_catalog: DEFAULT_MATERIALS,
      unit_catalog: DEFAULT_UNIT_ITEMS,
      jobsites: [
        {
          id: demoJobId,
          name: 'Oak Ridge Civil & Utility Yard',
          client_name: 'M. Callahan',
          client_phone: '(555) 019-2048',
          address: '412 Oak Ridge Rd, Springfield, USA',
          status: 'Active',
          centroid: { lat: 39.1626, lng: -76.6247, accuracy: 11.4 },
          notes: 'Verify 1.5% swale fall; inventory RCP laydown stack, steel T-posts, and 2" Sch 40 conduit sweeps.',
          created_at: now,
          updated_at: now
        }
      ],
      volume_scans: [
        {
          id: 'demo_vol_01',
          jobsite_id: demoJobId,
          label: 'Outfall Granite Riprap Pile',
          shape_type: 'cone',
          dimensions: { d: 14, h: 4.5 },
          material_key: 'riprap_class1',
          material_label: 'Class I Granite Riprap',
          density_lbs_yd3: 2600,
          swell_pct: 15,
          raw_yd3: 8.55,
          volume_yd3: 9.84,
          tons: 12.79,
          truckloads: 1,
          cost_est: 741.82,
          photo_blob_id: null,
          created_at: now
        }
      ],
      item_counts: [
        {
          id: 'demo_cnt_01',
          jobsite_id: demoJobId,
          label: 'North Laydown RCP Stack',
          item_key: 'rcp_18_8ft',
          item_label: '18" RCP Concrete Pipe (8 ft)',
          unit_type: 'joint',
          unit_length_ft: 8,
          count: 34,
          total_lf: 272.0,
          unit_price: 265.0,
          total_cost: 9010.0,
          notes: 'Bell-and-spigot joints stacked 3 high',
          photo_data: null,
          markers: [],
          created_at: now
        },
        {
          id: 'demo_cnt_02',
          jobsite_id: demoJobId,
          label: 'Trailer Bed Electrical Sweeps',
          item_key: 'pvc_sch40_2_sweep',
          item_label: '2" Sch 40 PVC Conduit Sweep',
          unit_type: 'ea',
          unit_length_ft: 0,
          count: 6,
          total_lf: 0,
          unit_price: 24.0,
          total_cost: 144.0,
          notes: 'IPEX 2" Sch 40 rigid PVC 90-deg sweeps',
          photo_data: null,
          markers: [],
          created_at: now
        }
      ],
      slope_runs: [
        {
          id: 'demo_slp_01',
          jobsite_id: demoJobId,
          label: 'Garage Apron to Swale (35 ft)',
          start_point: { lat: 39.1626, lng: -76.6247 },
          end_point: { lat: 39.1627, lng: -76.6247 },
          run_length_ft: 35,
          avg_grade_pct: 1.65,
          elevation_drop_ft: 0.58,
          status: 'PASS',
          samples: [
            { distance_ft: 0, pitch_in_ft: 0.19, grade_pct: 1.58, timestamp: now },
            { distance_ft: 18, pitch_in_ft: 0.21, grade_pct: 1.75, timestamp: now },
            { distance_ft: 35, pitch_in_ft: 0.19, grade_pct: 1.62, timestamp: now }
          ],
          created_at: now
        }
      ],
      utility_pins: [
        {
          id: 'demo_pin_01',
          jobsite_id: demoJobId,
          utility_type: 'water',
          depth_in: 18,
          conduit_spec: '4" Perf Schedule 40 PVC',
          coords: { lat: 39.16264, lng: -76.62465, accuracy: 12.0 },
          offset_ft: { eastFt: 14, northFt: 15 },
          notes: 'Cleanout tee installed 14 ft east of driveway edge.',
          photo_data: null,
          created_at: now
        }
      ]
    }
  };

  await restoreDatabaseJSON(demoBackup);
  return demoJobId;
}
