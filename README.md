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

> Note: in plain `npm run dev` the `/api/summary` function is **not** running,
> so the AI panel uses its **local fallback**. That's expected. To test the real
> function locally, use `vercel dev` (see below).

---

## Deploy to Vercel (recommended)

### Option A — via GitHub (easiest)
1. Push this folder to a **GitHub repo**.
2. Go to **vercel.com → Add New → Project → import your repo**.
3. Framework preset: **Vite** (auto-detected). Build command `npm run build`,
   output `dist` — Vercel fills these in automatically.
4. **Add the AI key** (optional but needed for real AI):
   **Project → Settings → Environment Variables →**
   - Name: `ANTHROPIC_API_KEY`
   - Value: your key from console.anthropic.com
5. **Deploy.** The `/api/summary.js` file automatically becomes a serverless
   function at `https://your-app.vercel.app/api/summary`.

### Option B — via CLI
```bash
npm i -g vercel
vercel            # first run links/creates the project
vercel env add ANTHROPIC_API_KEY   # paste your key when prompted
vercel --prod     # production deploy
```

### Test the real AI locally
```bash
npm i -g vercel
vercel dev        # runs the frontend AND the /api function together
```
Add your key to a local `.env` file first:
```
ANTHROPIC_API_KEY=sk-ant-...
```
(`.env` is gitignored — it never gets committed.)

---

## How the AI summary stays secure

The browser never sees the API key. The flow is:

```
React app  ──POST board JSON──►  /api/summary (Vercel function)  ──►  Anthropic API
                                   ▲ holds ANTHROPIC_API_KEY
         ◄──── { summary } ────────┘   (env var, server-side only)
```

If the key is missing or the call fails, the function returns `summary: null`
and the client renders its own local heuristic summary instead.

---

## Project structure

```
taskboard-react/
├── api/
│   └── summary.js            # Vercel serverless function (secure AI call)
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
