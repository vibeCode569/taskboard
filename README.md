# TaskBoard — React + Vercel

A Trello-style project management tool: **boards → lists → cards**, with
**drag-and-drop between lists**, **saved data**, and a bonus **AI board summary**.

Built with **React + Vite**, deployed to **Vercel** with a serverless function
that calls the AI securely (your API key never touches the browser).

---

## Features

- Boards, lists and cards — all inline-editable (double-click to rename)
- Native HTML5 **drag-and-drop** of cards within and between lists
- **Persistence** via `localStorage` — your board survives reloads
- **✨ AI Board Summary** — a slide-over panel that digests the board
  (what's in progress, what's piling up, what to focus on)
- **Graceful fallback** — if no AI key is set, a smart local summary is shown,
  so the app always works
- **Roles (owner / member / viewer)** — switch live with the "Acting as" pills in
  the header. Owners can also delete the board and manage members; viewers are
  read-only but can still run the AI summary. This is client-side only (for UX);
  real enforcement would need the API to check roles too.

---

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

`npm run dev` also serves the `/api/summary` function. For real AI summaries,
add your Gemini key (from https://aistudio.google.com/apikey) to `.env` and
restart the dev server:

```
GEMINI_API_KEY=your-key-here
# optional — defaults to gemini-3.5-flash-lite
# GEMINI_MODEL=gemini-4-hydrogen
```

Without a key, the AI panel uses its **local fallback**. If the call fails, the
reason appears in the panel and the error is printed in the dev-server terminal.
(`ANTHROPIC_API_KEY` still works as an alternative; Gemini is used when both are set.)

---

## Deploy to Vercel (recommended)

### Option A — via GitHub (easiest)
1. Push this folder to a **GitHub repo**.
2. Go to **vercel.com → Add New → Project → import your repo**.
3. Framework preset: **Vite** (auto-detected). Build command `npm run build`,
   output `dist` — Vercel fills these in automatically.
4. **Add the AI key** (optional but needed for real AI):
   **Project → Settings → Environment Variables →**
   - Name: `GEMINI_API_KEY`
   - Value: your key from aistudio.google.com/apikey
   - (optional) `GEMINI_MODEL` to pick a different Gemini model
5. **Deploy.** The `/api/summary.js` file automatically becomes a serverless
   function at `https://your-app.vercel.app/api/summary`.

### Option B — via CLI
```bash
npm i -g vercel
vercel            # first run links/creates the project
vercel env add GEMINI_API_KEY      # paste your key when prompted
vercel --prod     # production deploy
```

### Test with the Vercel runtime locally (optional)
`npm run dev` is enough for most work. To run under Vercel's own runtime:
```bash
npm i -g vercel
vercel dev        # runs the frontend AND the /api function together
```
Both read `GEMINI_API_KEY` from `.env` (`.env` is gitignored, so it is never committed).

---

## How the AI summary stays secure

The browser never sees the API key. The flow is:

```
React app  ──POST board JSON──►  /api/summary (Vercel function)  ──►  Gemini API
                                   ▲ holds GEMINI_API_KEY
         ◄──── { summary } ────────┘   (env var, server-side only)
```

If the key is missing or the call fails, the function returns `summary: null`
and the client renders its own local heuristic summary instead.

---

## Project structure

```
taskboard-react/
├── api/
│   └── summary.js            # serverless function (secure Gemini call)
├── src/
│   ├── components/
│   │   ├── Card.jsx
│   │   ├── List.jsx
│   │   ├── MembersModal.jsx  # owner-only member management
│   │   └── SummaryPanel.jsx
│   ├── lib/
│   │   ├── permissions.js    # can(role, action) — RBAC table
│   │   ├── storage.js        # localStorage + seed data + active role
│   │   └── summary.js        # AI client + local fallback
│   ├── App.jsx               # state, actions, drag-and-drop
│   ├── main.jsx
│   └── index.css
├── index.html
├── vite.config.js
└── package.json
```
