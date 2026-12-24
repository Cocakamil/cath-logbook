# Cath Logbook

A private logbook for interventional cardiology: registration, coronary angiography, PCI, valve, structural, peripheral, circulatory support and other procedures, with photos, totals, targets, backup and a spreadsheet export.

**This repository holds the app only. No case or photo is ever stored here.**

## Three builds from one code base

| Build | Where records live | Command |
|---|---|---|
| Home Screen app | Only on the iPhone, in the app's own storage. Works offline and updates itself | `npm run phone` writes `docs/`, which GitHub Pages serves |
| Claude page | A private page in the owner's Claude account | `npm run page` writes `dist/logbook.html` |
| Installed iPhone app | Only on the iPhone (SQLite), optional Face ID lock. Needs an Apple Developer membership | `npx eas-cli@latest build --platform ios` |

Records move between the first two with a backup file (Settings, Backup).

## Releasing an update to the Home Screen app

1. Raise `version` in `app.json`.
2. `npm run typecheck && npm test && npm run phone`
3. `npm run phone` writes the site to `docs/` and copies it to the top folder, so GitHub Pages works with either folder setting. Commit both with the source and push to `main`. Phones offer the update the next time they are opened with internet.

Never rename the `cath-logbook` database or change its address: phones would open an empty logbook. Records gain fields only through `normaliseCase`.

## Where things are

- `src/model.ts`: procedure list, form options and all calculations. Never change or reuse a procedure `id`.
- `src/platform/`: storage, one file per build
- `src/backup.ts`: backup format
- `scripts/`: builds

The look follows the Dr. Kamil Al-Kindi brand guidelines (v5). The name and symbol belong to Dr. Kamil Al-Kindi. Lyon is a licensed font and is not included.
