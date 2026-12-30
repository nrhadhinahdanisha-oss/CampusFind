# CampusFind — Campus Lost & Found Application

A modern, responsive, zero-dependency web application for reporting, browsing, and matching lost and found items around campus.

## Features

- **Report Lost Items** — Upload up to 3 photos via drag-and-drop or file picker (with automatic client-side compression), choose a category and campus building, describe distinguishing marks, add an optional reward, and provide contact info.
- **Report Found Items** — Post found items with photos, exact campus location, where the item is currently stored (e.g., Main Library Front Desk, Campus Security Office, or keeping it with you), and verification tips.
- **Instant Search & Multi-Facet Filtering** — Search across item titles, descriptions, colors, campus locations, spots, categories, and contact names with live match highlighting (`/` keyboard shortcut). Filter by status (`Lost`, `Found`, `Returned`), category, campus building, date range, and photo availability. Switch between Grid and List views.
- **Automatic Possible Matches** — When viewing or submitting an item, CampusFind automatically scores and suggests opposite-type reports (matching category, campus location, color, date proximity, and keywords).
- **Item Details, Gallery & Management** — Full photo gallery with lightbox zoom, one-click contact copy and `mailto:` button, Mark as Returned / Reopen, Edit, and Delete with inline confirmation.
- **Offline Persistent Storage & Backup** — Uses **IndexedDB** (with automatic `localStorage` fallback) so all uploaded photos and reports persist across page reloads. Includes JSON Export/Import backup and a Restore Demo Data option.
- **Light & Dark Mode** — Remembers your preferred theme automatically.

## How to Run

### Option 1: Open directly (no server needed)
Double-click `index.html` in your file explorer (or open it in any modern browser).

### Option 2: Run with the included PowerShell local server
From PowerShell inside this folder:
```powershell
.\start-server.ps1
```
Then open `http://localhost:8080` in your browser.

## Project Files

| File | Purpose |
| --- | --- |
| `index.html` | Application layout, modals, filters, and semantic markup |
| `styles.css` | Responsive design system with light/dark themes |
| `icons.js` | Inline Lucide-style SVG icon helper |
| `seed-data.js` | Campus categories, locations, and 10 sample items with SVG illustrations |
| `db.js` | IndexedDB persistence layer with `localStorage` fallback |
| `app.js` | Search, filtering, image compression/upload, matching engine, and UI workflows |
| `start-server.ps1` | Optional zero-dependency local HTTP server for Windows |
