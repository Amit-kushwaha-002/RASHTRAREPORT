# RASHTRAREPORT — Production Deployment & Security Guide

You can deploy RASHTRAREPORT in **two supported modes**:
- **Option A (Recommended): All-in-One on Vercel** — Serves both the React SPA (`client/dist`) and the Express API (`/api/*`, `/sitemap.xml`) from a single Vercel project using [vercel.json](./vercel.json) and [api/index.js](./api/index.js).
- **Option B: Split Hosting** — Frontend (`client/`) on Vercel + Persistent Backend (`server/`) on Render via [render.yaml](./render.yaml).

---

## 1. Prepare MongoDB Atlas (Required for Live Deployment)

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, add `0.0.0.0/0` (required for Vercel Serverless dynamic outbound IPs).
4. Copy your connection string (`MONGODB_URI`), including the database name:
   ```text
   mongodb+srv://<user>:<password>@<cluster>.mongodb.net/rashtrareport?retryWrites=true&w=majority
   ```
5. Seed initial categories, demonstration articles, and your production admin account from your local terminal before or right after deploying:
   ```bash
   MONGODB_URI="mongodb+srv://..." SEED_ADMIN_EMAIL="admin@yourdomain.com" SEED_ADMIN_PASSWORD="<strong-unique-password>" npm --prefix server run seed
   MONGODB_URI="mongodb+srv://..." NEWSDATA_API_KEY="your-key" node server/scripts/syncLiveNews.js
   ```

---

## 2. Option A: Full Deployment on Vercel (Frontend + Backend API)

1. Go to [Vercel](https://vercel.com/new) and import `https://github.com/Amit-kushwaha-002/RASHTRAREPORT`.
2. Leave **Root Directory** as `.` (project root). Vercel automatically reads [vercel.json](./vercel.json):
   - **Install Command:** `npm install && npm --prefix server install && npm --prefix client install`
   - **Build Command:** `npm run build`
   - **Output Directory:** `client/dist`
3. Add these **Environment Variables** in Vercel Project Settings:
   | Variable | Required | Value / Example |
   | --- | --- | --- |
   | `NODE_ENV` | Yes | `production` |
   | `MONGODB_URI` | Yes | Your MongoDB Atlas URI |
   | `JWT_SECRET` | Yes | Random 32+ character string |
   | `CLIENT_URL` | Yes | `https://your-project.vercel.app` |
   | `COOKIE_SAME_SITE` | Yes | `lax` (same-domain Vercel) |
   | `NEWSDATA_API_KEY` | Recommended | Your NewsData.io key for live news |
   | `GEMINI_API_KEY` | Optional | Google Gemini key for Ask Rashtra AI |
   | `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name (required for `/admin` uploads on Vercel) |
   | `CLOUDINARY_API_KEY` | Optional | Cloudinary API key |
   | `CLOUDINARY_API_SECRET` | Optional | Cloudinary API secret |
   | `CRON_SECRET` | Optional | Secret token sent by Vercel Cron to `/api/cron/sync-live` |
   | `VITE_SITE_URL` | Optional | `https://your-project.vercel.app` |

> **Important:** Leave `VITE_API_URL` unset (or set to `/api`) in Option A so the frontend calls same-origin `/api/*` with zero CORS issues.

4. Click **Deploy**.
5. After deploy finishes, verify:
   - `https://your-project.vercel.app/api/health` returns `{"status":"ok","database":"connected"}`
   - `https://your-project.vercel.app/` loads live stories and images
   - `https://your-project.vercel.app/shorts`, `/explore/map`, and `/sitemap.xml` work without 404s.

---

## 3. Option B: Split Deployment (`server/` on Vercel or Render + `client/` on Vercel)

### Backend (`server/` on Vercel with Root Directory: `server`)
- Uses [server/vercel.json](./server/vercel.json) and [server/api/index.js](./server/api/index.js) (`installCommand: "npm install"`).
- Set `NODE_ENV=production`, `COOKIE_SAME_SITE=none`, `CLIENT_URL=https://your-frontend.vercel.app`, `MONGODB_URI`, `JWT_SECRET`, `NEWSDATA_API_KEY`, and optional `GEMINI_API_KEY` / `CLOUDINARY_*`.

### Backend (Alternative: Render)
- Use [render.yaml](./render.yaml) or set Root Directory = `server`, Build = `npm install`, Start = `npm start`, Health Check = `/api/health`.
- Set `NODE_ENV=production`, `COOKIE_SAME_SITE=none`, `CLIENT_URL=https://your-frontend.vercel.app`, `MONGODB_URI`, `JWT_SECRET`, `NEWSDATA_API_KEY`, and optional `GEMINI_API_KEY` / `CLOUDINARY_*`.

### Frontend on Vercel
- Set **Root Directory** = `client` (uses [client/vercel.json](./client/vercel.json)).
- Set `VITE_API_URL=https://your-render-service.onrender.com/api` and `VITE_SITE_URL=https://your-frontend.vercel.app`.

---

## 4. Pre-Launch Verification & Security Checklist

Run locally before pushing:
```bash
npm test
npm run typecheck
npm run lint
npm run build
npm run check:deploy
```

- [ ] `NODE_ENV=production` and `JWT_SECRET` (24+ chars) configured.
- [ ] MongoDB Atlas Network Access allows deployment IPs (`0.0.0.0/0` for Vercel).
- [ ] `GET /api/health` reports `database: "connected"` and `newsdataConfigured: true`.
- [ ] Unauthenticated requests to `/api/admin/*` return `401`; `reader` role returns `403`.
- [ ] `/sitemap.xml` and `/robots.txt` resolve on the live domain.

---

## 5. Troubleshooting Live Feed & Atlas Auth on Vercel

- **`/api/health` returns `bad auth : authentication failed`**:
  1. Open **MongoDB Atlas → Database Access** and confirm the database username & password match `MONGODB_URI`.
  2. If the password contains special characters (`@`, `:`, `#`, `/`, `?`, `%`, `&`), URL-encode them (e.g., `@` → `%40`, `#` → `%23`) in `MONGODB_URI`.
  3. Paste only the raw `mongodb+srv://...` connection string (not `MONGODB_URI=...` or quotes), then redeploy the `server` Vercel project.
- **Interface loads, `GET /api/health` shows `newsdataConfigured: false`, or Refresh Feed skips**:
  1. Add `NEWSDATA_API_KEY` in the **server** Vercel project's Environment Variables and redeploy.
  2. Once `MONGODB_URI` and `NEWSDATA_API_KEY` are both set, the backend automatically bootstraps categories and fetches live stories on first load and on every **Refresh Feed** / **Sync Live** click.
