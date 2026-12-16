# RASHTRAREPORT — Production Deployment & Security Guide

## 1. External Services Required

1. **MongoDB Atlas** — Managed MongoDB cluster for production (`MONGODB_URI`).
2. **Backend Host (Render / Railway / Fly.io)** — Runs `server/` (`Node.js 20+`).
3. **Frontend Host (Vercel)** — Serves the built `client/dist/` SPA with rewrites configured in `client/vercel.json`.
4. **Cloudinary (Optional)** — Managed image hosting (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`). Without these, uploads fall back to ephemeral local disk (`server/uploads/`).
5. **Google Gemini API (Optional)** — Powers live Ask Rashtra AI synthesis (`GEMINI_API_KEY`). Without this, Ask Rashtra AI runs in grounded MongoDB retrieval mode.
6. **NewsData.io API (Optional)** — Enables editor/admin wire ingestion via `POST /api/admin/ingest` (`NEWSDATA_API_KEY`). Imported articles enter `review` status rather than auto-publishing.

---

## 2. Backend Deployment (Render)

- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`

### Required Production Environment Variables
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/rashtrareport?retryWrites=true&w=majority
JWT_SECRET=<generate-a-random-32+-character-secret>
CLIENT_URL=https://rashtrareport.vercel.app
COOKIE_SAME_SITE=none
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
NEWSDATA_API_KEY=
```

> **Cross-Domain Cookie Note:** When the frontend (`vercel.app`) and backend (`onrender.com`) are on different domains, set `COOKIE_SAME_SITE=none` and `NODE_ENV=production` so `HttpOnly` JWT cookies and CSRF cookies transmit securely over HTTPS.

---

## 3. Frontend Deployment (Vercel)

- **Root Directory:** `client`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Handled by `client/vercel.json`.

### Required Environment Variables
```env
VITE_API_URL=https://your-backend-service.onrender.com/api
VITE_SITE_URL=https://rashtrareport.vercel.app
```

---

## 4. Initial Production Admin Setup

Never seed hardcoded default passwords into a live production database. Instead, set explicit credentials temporarily before running the seed script or creating an admin user:
```bash
SEED_ADMIN_EMAIL=editor@yourdomain.com SEED_ADMIN_PASSWORD='<strong-unique-password>' npm --prefix server run seed
```

---

## 5. Pre-Launch Security Checklist

- [ ] `NODE_ENV=production` and strong `JWT_SECRET` (24+ chars) verified.
- [ ] `CLIENT_URL` restricted strictly to production origin(s).
- [ ] `GET /api/health` returns `{ "status": "ok", "database": "connected" }`.
- [ ] Verify unauthenticated requests cannot access `/api/admin/*` (`401`) and `reader` accounts receive `403`.
- [ ] Verify `/sitemap.xml` and `/robots.txt` resolve on production domains.
