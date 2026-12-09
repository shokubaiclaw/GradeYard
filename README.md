# GradeYard — Bulk Material & Drainage Slope Mobile PWA

**Organization:** Harrison Arbitrage LLC  
**Product:** GradeYard (Bulk Material & Stockpile Volume Estimator + Yard Grading & Drainage Slope Mapper)  
**Target Runtime:** iOS Safari 16.4+ & Android Chrome 115+ over HTTPS  
**GitHub Repository:** `https://github.com/ShokubaiClaw/GradeYard`  
**GitHub Pages HTTPS Test URL:** `https://shokubaiclaw.github.io/GradeYard/`

---

## 1. Overview & Architecture

GradeYard Phase-1 is a **100% zero-backend, offline-first static HTML5 / CSS3 / Vanilla ES Modules PWA** engineered for direct-sunlight field use with work gloves (`48px+` standard touch targets and `56–64px` primary field triggers). All relative asset paths (`./`) are configured for seamless GitHub Pages subpath hosting.

### Core Modules
- **Live IMU Slope & Drainage HUD (`js/sensors.js`, `js/math-engine.js`):** Runs on `DeviceOrientationEvent` with a dedicated synchronous iOS Safari `requestPermission()` trigger, software **Tare / Zero** calibration against a 4-ft straightedge, Exponential Moving Average smoothing (`alpha = 0.15`), real-time bubble flow visualizer, Screen Wake Lock with `visibilitychange` re-acquisition, and dynamic status bands (`1.0%–2.0%` PASS, `>2.0%` CAUTION, `<1.0%` FAIL).
- **Bulk Material & Stockpile Volume Estimator:** Closed-form calculations for **Cone**, **Frustum**, **Prism**, and **Trench** geometries with editable swell/compaction factors, US short tons, haul truckloads, estimated material cost, and a live **Camera Scale Overlay** using a standard **5-gallon bucket (14.5 in / 1.2083 ft)** reference baseline with draggable horizontal guide bars.
- **GPS Run Distance & Buried-Line Trench Pinning:** Uses `navigator.geolocation.watchPosition` (`enableHighAccuracy: true`) with Haversine distance (`R = 20,902,231 ft`), automatic `±15 ft` drift warnings with manual tape-measure override, offline APWA color-coded vector schematic map, and `<canvas>` JPEG photo compression (max `1600px`, `0.75` quality).
- **Local IndexedDB Persistence (`GradeYardDB` v1):** 6 object stores (`jobsites`, `volume_scans`, `slope_runs`, `utility_pins`, `materials_catalog`, `contractor_profile`) pre-seeded with 7 loose materials plus full JSON export/restore and Demo Data reset.
- **Branded Client PDF Export (`vendor/jspdf.umd.min.js`, `js/pdf-export.js`):** Zero-dependency vendored PDF 1.4 generator producing multi-page branded estimates with contractor logo, schedules, embedded compressed photos, 811 legal disclaimer, and signature blocks — shared via OS **Web Share API** (AirDrop / Email / Files) with direct download and `@media print` fallback.

---

## 2. Static Repository Structure

```text
gradeyard/
├── README.md                  # Overview, GitHub Pages setup, 10-min test protocol & Phase-2 roadmap
├── index.html                 # Core PWA shell, inline SVG symbols & 4-tab bottom navigation
├── manifest.json              # Standalone PWA manifest (relative ./ paths)
├── sw.js                      # Cache-First Service Worker for offline Airplane Mode runtime
├── styles.css                 # High-contrast Outdoor Sunlight Design System & @media print rules
├── icons/
│   ├── icon-192.png           # Maskable 192x192 PWA icon
│   └── icon-512.png           # Maskable 512x512 PWA icon
├── vendor/
│   └── jspdf.umd.min.js       # Vendored zero-dependency client-side PDF 1.4 generator
└── js/
    ├── app.js                 # 7-screen routing state machine & event delegation
    ├── db.js                  # IndexedDB GradeYardDB v1 schema, CRUD & JSON backup/restore
    ├── math-engine.js         # Pure math: Volume, Swell, Tonnage, Camera Scale, EMA Slope & Haversine
    ├── sensors.js             # IMU, Geolocation, Wake Lock & Canvas JPEG compression adapters
    └── pdf-export.js          # Branded PDF builder, Web Share API & print fallback
```

---

## 3. GitHub Pages Setup (HTTPS Required)

Mobile sensor APIs (`DeviceOrientationEvent`, `navigator.geolocation`, `navigator.wakeLock`, and `getUserMedia`) are hard-blocked by WebKit and Chromium on unencrypted HTTP. Deploy directly to GitHub Pages over HTTPS:

1. Extract the contents of `gradeyard/` into the root of the public repository `https://github.com/ShokubaiClaw/GradeYard` on the `main` branch (ensure `index.html`, `manifest.json`, and `sw.js` sit at the repository root).
2. In GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Choose Branch **`main`** and Folder **`/ (root)`**, then click **Save**.
5. Wait 1–2 minutes for deployment, confirm **Enforce HTTPS** is enabled, and open:
   `https://shokubaiclaw.github.io/GradeYard/`

---

## 4. 10-Minute Driveway / Yard Phone Test Protocol

Validate all Phase-1 hardware and offline capabilities on an iPhone (iOS Safari 16.4+) or Android phone (Chrome 115+):

1. **Step 1 — Installation & Job Initialization (2 Minutes):**  
   Open `https://shokubaiclaw.github.io/GradeYard/` over HTTPS. Add **GradeYard** to your Home Screen (`Share → Add to Home Screen` on iOS; `Install App` on Android). Launch the standalone PWA, tap **`+ New Jobsite`**, name it **`Driveway Field Test`**, and tap **`Lock GPS`** on the GPS Centroid pill to record site coordinates and horizontal accuracy.
2. **Step 2 — IMU Calibration & Drainage Run (2 Minutes):**  
   Open **Slope & Drainage Runs**. Rest the phone on a known level surface, tap **`Enable Motion Sensors`** (granting iOS motion permission), and tap **`Tare / Zero`**. Place the phone edge on a 4-ft level along the driveway apron. Verify continuous `% GRADE`, fractional `in/ft`, and degree readouts. Tap **`Start Run`**, walk 30 feet tapping **`Log Point`** (or enter manual tape override if GPS drift exceeds `±15 ft`), and tap **`Finish Run`** to confirm the `PASS` / `CAUTION` / `FAIL` status banner.
3. **Step 3 — Stockpile Volume Test (2 Minutes):**  
   Place a standard **5-gallon bucket (14.5 in tall)** beside a test pile or vehicle. Open **Volume & Materials**, select **Cone**, switch to **Camera Scale Overlay**, start the rear camera (or load a photo), align the green bars to the bucket and amber bars to the target, apply the measured dimensions, and verify cubic yards, US short tons, haul truckloads, and material cost. Tap **`Save Scan`**.
4. **Step 4 — Buried Utility Pin Drop (2 Minutes):**  
   Open **Buried Utility Pins**, select **Water / Drainage**, tap **`+ Drop Water / Drainage Pin`**, enter **`18`** inches depth and **`4" Perf PVC`** conduit spec, lock GPS, tap **`Take Open-Trench Photo`** to capture an open-ground photo, verify Canvas JPEG compression (`<=1600px`), and save. Confirm the pin renders on the offline vector schematic plot.
5. **Step 5 — PDF Verification, AirDrop & Offline Test (2 Minutes):**  
   Return to the jobsite and tap **`Preview & Export Branded PDF`**. Confirm letterhead, volume schedule, slope logs, utility table, and photo attachments appear in the live preview. Tap **`Share PDF`** and send via AirDrop, Email, or Files (or tap **`Direct Print`**). Enable **Airplane Mode**, force-refresh the PWA, and confirm full offline access to all screens and IndexedDB records.

---

## 5. Phase-2 Native Upgrade Triggers

GradeYard stays Web-First until real field usage hits any of these objective triggers:

1. **Trigger 1 — LiDAR / AR Depth Mesh:** Field verification shows irregular stockpile volume error exceeding `±15%` against certified quarry scale tickets across `20+` material deliveries (justifying iOS ARKit LiDAR / Android ARCore Raw Depth).
2. **Trigger 2 — Barometric Altimetry:** Grading runs exceeding `100 ft` require elevation closure validation via native `CMAltimeter` / Android barometric pressure sensors.
3. **Trigger 3 — Native App Store Shell:** GradeYard reaches `10+` active weekly commercial operators or generates `30+` client PDF exports, validating paid native distribution (`$19–$39/month` or `$79/year`).
