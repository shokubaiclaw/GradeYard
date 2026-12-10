# GradeYard v1.3.2 — Offline-First Field Estimator PWA

**Developer:** Harrison AI Agents (`https://harrisonaiagents.com`)  
**Publisher:** Harrison Arbitrage LLC (`HA_LLC`, D-U-N-S `14-199-8871`)  
**Live HTTPS URL:** `https://shokubaiclaw.github.io/GradeYard/`

## What GradeYard Does
Offline-first mobile field tool for bulk material volume estimation, photo tap-to-count yard inventory, yard grading and drainage slope mapping, and client-ready PDF estimates.

## v1.3.2 Standardization Highlights
- Aligned `sw.js` (`gradeyard-pwa-v1.3.2`) and `js/app.js` registration (`{ scope: './' }`) with the canonical HA_LLC PWA standard.
- Added `<meta name="app-version" content="1.3.2">` and a Content Security Policy `<meta>` lock to `index.html`, and split `any` / `maskable` icon entries in `manifest.json`.
- Replaced blank placeholder `README.md` files and added descriptive `README.md` documentation to every directory.
- Kept current Settings Profile defaults intact for Phase-1 private field testing (swap to neutral editable placeholders before public Play Store / App Store submission).

## Directory Structure
- Root: `index.html`, `styles.css`, `manifest.json`, `sw.js`, `README.md`
- `js/` — Application ES modules (`app.js`, `db.js`, `math-engine.js`, `pdf-export.js`, `sensors.js`)
- `icons/` — PWA app icons (192x192, 512x512, 180x180 iOS)
- `vendor/` — Local zero-dependency PDF generator (`jspdf.umd.min.js`)
- `assets/` — Default profile letterhead graphic used during Phase-1 private testing
