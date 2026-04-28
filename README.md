# ServiceOps — Smart Ticket & Request System

A React + Vite + Tailwind app with a Supabase backend (auth, tickets, AI assist, emergency hub).

---

## 🚀 Run locally in VS Code

### 1. Prerequisites
- **Node.js 18 or newer** — check with `node -v`. Download: https://nodejs.org
- **npm** (comes with Node)
- VS Code (recommended) with the **ESLint** and **Tailwind CSS IntelliSense** extensions

### 2. Install
```bash
# 1. Unzip / clone the project, then open the folder in VS Code
cd <project-folder>

# 2. Install dependencies (do this ONCE, and again whenever package.json changes)
npm install
```

### 3. Configure environment variables (REQUIRED)
The app needs Supabase keys to talk to the backend. These live in a `.env` file
that is **not** included in the downloaded zip (it's gitignored).

Create a file named `.env` in the project root by copying `.env.example`:

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

The values in `.env.example` already point to the correct Lovable Cloud backend,
so no edits are needed — just copying is enough.

### 4. Start the dev server
```bash
npm run dev
```
Open the URL printed in the terminal (usually http://localhost:8080).

---

## ⚡ If the app feels slow or won't start

These three commands fix 95% of local issues:

```bash
# 1. Nuke caches and reinstall
rm -rf node_modules package-lock.json .vite
npm install

# 2. Make sure .env exists (see step 3 above)

# 3. Restart the dev server
npm run dev
```

On Windows PowerShell use:
```powershell
Remove-Item -Recurse -Force node_modules, package-lock.json, .vite -ErrorAction SilentlyContinue
npm install
npm run dev
```

### Other speed tips
- Close other heavy apps (Chrome with many tabs, Docker, etc.).
- In VS Code, exclude `node_modules` from search: Settings → search "files.exclude" → ensure `**/node_modules` is true.
- Use Chrome/Edge for the preview — Firefox dev tools can slow Vite HMR.
- If your antivirus scans every file write, add the project folder to its exclusion list.

---

## 📜 Available scripts
| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

---

## 🧱 Tech stack
- React 18 + TypeScript + Vite 5
- Tailwind CSS v3 + shadcn/ui
- Supabase (auth, Postgres, edge functions) via Lovable Cloud
- TanStack Query, React Router, Leaflet (Emergency Hub map)

---

## ❓ Common errors

**"Missing Supabase environment variables" / blank screen on load**
→ You forgot to create `.env`. See step 3.

**"Cannot find module ..." after pulling new code**
→ Run `npm install` again.

**Port 8080 already in use**
→ Stop the other process or change `server.port` in `vite.config.ts`.

**Auth refresh token errors in console**
→ Harmless on first load when not logged in. Sign in to clear it.
