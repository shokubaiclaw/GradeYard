# GradeYard v1.3.1 — Offline-First Field Estimator PWA

**Developer:** Harrison AI Agents (`harrisonaiagents.com`)  
**Publisher:** Harrison Arbitrage LLC (`HA_LLC`, D-U-N-S `14-199-8871`)

### v1.3.1 Release Highlights
- **iOS Squircle-Safe Icon Redesign (`icons/`):** Regenerated `icon-192.png` (192x192), `icon-512.png` (512x512), and added `apple-touch-icon.png` (180x180) from a 1024x1024 master with a 100% full-bleed Slate Blue (`#2b4c6f`) background, zero inner/outer border, and >=18% safe-zone margins around the Heraldic Gold pyramid, Silver level bar, and `"GY"` monogram.
- **PWA Shell & Cache Bump (`sw.js`, `index.html`):** Linked `./icons/apple-touch-icon.png` in `index.html`, precached it in `sw.js`, bumped `CACHE_NAME` to `gradeyard-pwa-v1.3.1`, and cleaned up legacy `styles.css` header comments.

### v1.3.0 Release Highlights
- **Settings -> Profile Configuration:** Upload any logo image (auto center-cropped to 1:1 square via `compressSquareLogoFile` and stored offline in IndexedDB `contractor_profile.logo_base64` with live preview, Default restore, and Remove actions) plus editable **Company Name**, **Email Address**, **Phone Number**, **Location/Address**, **License #**, and **Estimator Name**.
- **Pre-Seeded Defaults:** Pre-populated with Harrison Hardscaping LLC, `info@harrisonhardscaping.com`, `443-991-9896`, `Glen Burnie, MD`, and the Dark Hardscaping square logo (`./assets/default-logo.jpg` + embedded data URI).
- **Dynamic PDF Letterhead (`js/pdf-export.js`):** Renders the saved square profile logo in a gold-framed square badge on the Slate Blue (`#2b4c6f`) letterhead alongside Company Name, Email Address, Phone Number, Address, and Estimator.
- **2-Layer Attribution:** Updated app shell, manifest, service worker, and Settings -> About card to `Developer: Harrison AI Agents` and `Publisher: Harrison Arbitrage LLC (D-U-N-S 14-199-8871)`.

---

# GradeYard v1.2 — Bulk Volume, Yard Item Counter & Drainage Slope PWA

**Brand & Owner:** Harrison Hardscaping LLC (`https://harrisonhardscaping.com`)  
**Developer & App Store Publisher:** Harrison Arbitrage LLC  
**Product:** GradeYard (Bulk Material Volume Estimator + Photo Tap-to-Count Yard Inventory + Yard Grading & Drainage Slope Mapper)  
**Target Runtime:** iOS Safari 16.4+ & Android Chrome 115+ over HTTPS  
**GitHub Repository:** `https://github.com/ShokubaiClaw/GradeYard`  
**GitHub Pages HTTPS Test URL:** `https://shokubaiclaw.github.io/GradeYard/`

---

## What's New in v1.2 (Harrison Hardscaping LLC Rebrand)

1. **Harrison Hardscaping LLC Brand Identity & Ownership Split:**  
   All user-facing branding, PWA manifest metadata, home-screen icons, default contractor profile (`Harrison Hardscaping LLC`, `443-991-9896`, `Glen Burnie, MD`), and client PDF letterheads are now branded to **Harrison Hardscaping LLC**. Existing installs automatically migrate the default business name on upgrade. **Harrison Arbitrage LLC** is credited strictly as Developer & App Store Publisher in the **About GradeYard** section inside Settings.
2. **Official Harrison Hardscaping Color System:**  
   Replaced the legacy amber/charcoal palette with the official `harrisonhardscaping.com` Masonry Slate Blue (`#2b4c6f` / `#3b628b`), Heraldic Gold (`#c5a059` / `#e8d08d` / `#b08d44`), and Heraldic Silver (`#7d8287` / `#a9a9a9` / `#e2e5e8`) palette across all screens, icons, photo count dots, and PDF exports (zero red/orange brand accents).

---

## Core Capabilities (v1.0–v1.2)

- **Photo Tap-to-Count Yard Item Counter (`item_counts` & `unit_catalog`):** Built for non-dirt civil & utility yard materials — pre-seeded with **15"/18"/24" RCP Concrete Pipe (8 ft joints)**, **Precast Manhole Cones/Risers**, **12" Corrugated HDPE Pipe**, **2" Sch 40 PVC Electrical Conduit Sweeps**, **2" HDPE Red-Stripe Power Conduit**, **6-ft Steel T-Posts**, **Galvanized U-Channel Posts**, and **Class I Granite Riprap** (bulk). Snap a photo of a pipe stack or post bundle and tap each item to drop numbered Heraldic Gold dots (`1, 2, 3...`), or use big gloves-on `+1 / -1` buttons. Automatically totals unit count, linear feet (LF), and cost, and burns the numbered dots into the PDF export photo.
- **Fixed-Size 5-Gallon Bucket Reticle:** Fixed-height 5-gallon bucket SVG silhouette (`14.5"` baseline) anchored to the bottom-left of the viewfinder with a `1.0x–3.0x` zoom slider and a single tap-or-slider target measurement line.
- **Live IMU Slope HUD:** `DeviceOrientationEvent` with synchronous iOS `requestPermission()`, Tare/Zero calibration, EMA smoothing (`alpha = 0.15`), Screen Wake Lock with `visibilitychange` re-acquire, and `1.0%–2.0%` PASS/CAUTION/FAIL bands.
- **GPS Run Distance & Buried-Line Trench Pins:** `navigator.geolocation.watchPosition`, `±15 ft` drift warning + manual tape override, offline APWA 6-color vector schematic map, and Canvas JPEG compression (`<=1600px`, `0.75` quality).
- **100% Zero-Backend Static PWA & Offline Storage:** HTML5 / CSS3 / Vanilla ES Modules with relative `./` paths, `IndexedDB` (`GradeYardDB` v2, 8 object stores), Service Worker (`gradeyard-pwa-v1.2.0`), full JSON export/restore, and vendored zero-dependency `vendor/jspdf.umd.min.js` + Web Share API + `@media print` fallback.

---

## GitHub Pages Setup (HTTPS Required)

1. Extract `gradeyard/` contents into the root of `https://github.com/ShokubaiClaw/GradeYard` on the `main` branch.
2. Open **Settings → Pages** → **Deploy from a branch** → `main` / `/ (root)` → **Save**.
3. Confirm **Enforce HTTPS** is checked and open `https://shokubaiclaw.github.io/GradeYard/`.

---

## 10-Minute Field Test Protocol

1. **Install & Jobsite (2 min):** Open the HTTPS URL on mobile Safari/Chrome, Add to Home Screen, create a jobsite, and tap **Lock GPS**.
2. **IMU Slope HUD (2 min):** Tap **Enable Motion Sensors**, tap **Tare / Zero** on a flat surface, test on a 4-ft straightedge, and log a 30-ft drainage run.
3. **Fixed Bucket Volume Test (2 min):** Open **Materials → Bulk Volume → Camera Scale Overlay**. Walk forward/back until the real 5-gal bucket matches the green bucket reticle, tap the pile peak, and tap **Set Height / Depth**.
4. **Photo Tap-to-Count Yard Inventory (2 min):** Switch to **Materials → Item Counter**, select e.g. **18" RCP Concrete Pipe (8 ft)** or **6-ft Steel T-Post**, snap a photo, tap each pipe/post to drop numbered dots, and tap **Save Item Count**.
5. **Buried-Line Pin + Branded PDF + Offline Mode (2 min):** Drop a utility pin with an open-trench photo, preview & share the Harrison Hardscaping LLC branded PDF, verify the About card in Settings, and test in Airplane Mode.

---

## Phase-2 Native Upgrade Triggers

1. **LiDAR / AR Depth Mesh:** Irregular stockpile volume error exceeds `±15%` against certified quarry scale tickets across `20+` deliveries.
2. **Barometric Altimetry:** Grading runs exceeding `100 ft` require native `CMAltimeter` / Android barometer closure validation.
3. **Native App Store Shell (Published via Harrison Arbitrage LLC):** `10+` active weekly commercial operators or `30+` client PDF exports confirming paid native distribution (`$19–$39/month` or `$79/year`).
