# AI Engineer 2027 — 181-Day Tracker (Web App)

A static web app for the day-by-day plan **1 Jan – 30 Jun 2027** (181 days).
Tick off days, change status, add notes, search/filter, and track progress.
Everything auto-saves in your browser (`localStorage`) — no login or database needed.

## Files

| File | Purpose |
|---|---|
| `index.html` | The page |
| `styles.css` | Design |
| `app.js` | Logic: progress, streak, filters, export/import |
| `data.js` | The 181 days (auto-generated from the Excel tracker) |
| `vercel.json` | Vercel config (static site, no build step) |

## Deploy on Vercel (pick one — all take ~2 minutes)

### Option A — Drag & drop (easiest, no GitHub)
1. Zip the **contents of this folder** (`index.html`, `styles.css`, `app.js`, `data.js`, `vercel.json`) — or use the ready-made `ai-engineer-tracker-app.zip` from the workspace root.
2. Go to **vercel.com → Add New → Project → drag the zip/folder in**.
3. Framework preset: **Other**. Build command: *(leave empty)*. Output directory: *(leave default / `.`)*.
4. Click **Deploy**. You'll get a URL like `ai-engineer-tracker.vercel.app`.

### Option B — GitHub (recommended, so you can update it)
1. Create a GitHub repo, e.g. `ai-engineer-tracker`.
2. Push **the contents of this folder to the repo root** (so `index.html` is at the top level — *not* inside a subfolder). If you pushed the parent folder instead, set **Root Directory** to this folder in Vercel project settings.
3. On Vercel: **Add New → Project → Import** that repo.
4. Framework preset: **Other**, no build command, no env vars. Deploy.

### Option C — Vercel CLI
```bash
npm i -g vercel
cd ai-engineer-tracker-app
vercel
```

## Using the app

- **☐ Done checkbox / Status dropdown** per day — progress ring, phase bars, streak all update instantly.
- **Search + Phase/Status filters + tabs** (Today/Next, Overdue, Completed, Upcoming).
- **Notes** per day ("what I built / where I stuck") save as you type.
- **⬇ Export backup** downloads a JSON of all your progress. **⬆ Import** restores it on another browser/device.
- **Reset** clears everything (export first!).

## ⚠️ Important: where is your data stored?

Progress is stored in **that browser's localStorage** on **that device**:
- ✅ Works instantly, private, free forever.
- ❌ Clearing browser data, or switching phone↔laptop, loses/moves progress — use Export/Import to move it.
- 🔮 Want sync across devices + login later? Add **Supabase** (free tier) and swap the `loadState/saveState` functions in `app.js` for a database call. The UI stays the same.

## Run locally

```bash
# from this folder
python3 -m http.server 5173
# open http://localhost:5173
```

Source plan: `AI-Engineer-Day-to-Day-Plan-Jan-Jun-2027.md` (in the parent workspace).
Data in `data.js` was generated from `AI-Engineer-181-Day-Tracker.xlsx`.
