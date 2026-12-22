# GradeYard v1.3.3 — Offline-First Field Estimator PWA

**Developer:** Harrison AI Agents (`https://harrisonaiagents.com`)  
**Publisher:** Harrison Arbitrage LLC (`HA_LLC`, D-U-N-S `14-199-8871`)  
**Live HTTPS URL:** `https://shokubaiclaw.github.io/GradeYard/`

## What GradeYard Does
Offline-first mobile field tool for bulk material stockpile volume estimation, photo tap-to-count yard inventory, live IMU drainage slope mapping, buried-line trench pins, and custom-branded client PDF estimates.

## v1.3.3 Google Play Public Release Highlights
- Stripped all temporary Phase-1 private testing defaults (removed the bundled Phase-1 test logo asset, cleared embedded default logo data URI, and replaced personal company/phone/email defaults in Settings with neutral editable placeholders).
- Hardened `index.html` with `<meta name="app-version" content="1.3.3">` and a strict zero-egress offline Content Security Policy.
- Added `manifest.json` `"id": "/GradeYard/"` and Slate Blue (`#2b4c6f`) TWA splash background color for seamless Android Trusted Web Activity launch.
- Added root `favicon.ico` and bumped Service Worker cache to `gradeyard-pwa-v1.3.3` (evicting legacy cached assets).

## Directory Structure
- Root: `index.html`, `styles.css`, `manifest.json`, `sw.js`, `favicon.ico`, `README.md`
- `js/` — Application ES modules (`app.js`, `db.js`, `math-engine.js`, `pdf-export.js`, `sensors.js`)
- `icons/` — PWA app icons (192x192, 512x512, 180x180 iOS)
- `vendor/` — Local zero-dependency PDF generator (`jspdf.umd.min.js`)
- `assets/` — Reserved for optional static media (user company logos are uploaded dynamically in Settings)
