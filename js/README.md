# GradeYard — `js/` Application Modules

Contains all first-party ES modules for the GradeYard Phase-1 PWA:
- `app.js` — Main UI controller, Settings Profile Configuration, and root `./sw.js` registration.
- `db.js` — Local IndexedDB storage (`GradeYardDB v3`) for jobs, estimates, photos, operator profile, and JSON backup/restore.
- `math-engine.js` — Bulk material volume, tonnage, and grading slope calculation engine.
- `sensors.js` — Device inclinometer / orientation slope helpers (with iOS Safari permission guards).
- `pdf-export.js` — Client-side branded estimate PDF generator with dynamic Settings letterhead logo and contact rendering.
