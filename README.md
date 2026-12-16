# RASHTRAREPORT

A modern digital news and journalism platform delivering verified national reports, data-driven stories, and real-time updates across India.

**Tagline:** *Beyond the Headlines.*

---

## Architecture & Tech Stack    

- **Frontend (`client/`):** React 18, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Framer Motion, Lucide Icons, React Hook Form + Zod, `i18next` (English & Hindi), Leaflet, DOMPurify.
- **Backend (`server/`):** Node.js, Express.js, MongoDB + Mongoose, JWT via `HttpOnly` cookies, double-submit CSRF protection, `bcryptjs`, Helmet, CORS, Express Rate Limit, Zod validation, `sanitize-html`, Cloudinary (with local `/uploads` fallback), Google Gemini API (with grounded MongoDB retrieval fallback).

## Key Features

- **Editorial Bento Homepage:** Breaking news ticker with accessible motion controls, The Big Story asymmetric layout, Your Daily Brief, Explore Your World filters (including consent/manual region filter), Most Read (real view counts), Visual Stories, News Explained, Ask Rashtra AI widget, and Newsletter subscription.
- **Rashtra Shorts (`/shorts`):**
  - *Mobile:* Full-viewport CSS scroll-snap vertical feed, double-tap to like, intentional left-swipe to read full story, safe-area support, bottom sheets for *Why It Matters* and *AI Explain*, Audio Listen (Web SpeechSynthesis), and Hindi/English toggle.
  - *Desktop:* Dedicated 3-column discovery layout (Categories/Preferences | Vertical Card + Mouse Wheel & Keyboard Navigation | Story Context, Timeline, Sources & Related).
- **Innovative Article Reader (`/article/:slug`):** Instant switching between **Quick Read**, **Full Story** (with cinematic layout support), and **Explain** (5-part breakdown), plus adjustable font size, Focus Mode, Text-to-Speech, bilingual linked translations, timelines, verified sources, and `NewsArticle` + `BreadcrumbList` JSON-LD.
- **Interactive News Map (`/explore/map`):** Leaflet map + accessible list fallback filtered by region and category from real MongoDB geographic metadata.
- **Ask Rashtra AI (`/ask`):** Grounded Q&A retrieving published MongoDB articles with explicit source citations and an honest demonstration fallback when `GEMINI_API_KEY` is not set.
- **Protected Newsroom CMS (`/admin`):** Role-based (`author`, `editor`, `admin`) analytics, rich-text article editor, workflow (`draft` → `review` → `scheduled` → `published`), automatic scheduled publishing job, categories, media library, users/roles, subscribers, and site settings.

---

## Local Development Setup

### Prerequisites
- Node.js 20+
- MongoDB (local instance on `mongodb://127.0.0.1:27017/rashtrareport` or MongoDB Atlas URI)

### 1. Environment Files
Copy the example files and configure your values:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
In `server/.env`:
- `MONGODB_URI`: Your MongoDB connection string
- `JWT_SECRET`: Strong secret (24+ chars)
- Optional: `CLOUDINARY_*` for cloud image uploads (uses local `server/uploads/` fallback if empty)
- Optional: `GEMINI_API_KEY` for live Gemini explanations (uses grounded MongoDB synthesis if empty)
- Optional: `NEWSDATA_API_KEY` for editorial wire ingestion (`POST /api/admin/ingest`, imports into `review` status for human verification)

### 2. Install & Seed
```bash
npm install
npm --prefix server install
npm --prefix client install
npm run seed
```
The seed script creates 11 categories, 56 original demonstration articles (including 29 Rashtra Shorts and 10 Hindi translations), and development accounts (`admin@rashtrareport.local`, `editor@rashtrareport.local`, `reader@rashtrareport.local`). Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `server/.env` before running `npm run seed`.

### 3. Run Development Servers
```bash
npm run dev
```
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api

### 4. Verification Commands
```bash
npm run typecheck
npm run lint
npm run build
npm test
```

---

## Deployment Preparation

### Backend (Render / Railway / Node Host)
- **Root directory:** `server`
- **Build command:** `npm install`
- **Start command:** `npm start`
- **Required env vars:** `NODE_ENV=production`, `PORT`, `MONGODB_URI` (MongoDB Atlas), `JWT_SECRET`, `CLIENT_URL=https://your-frontend.vercel.app`, `COOKIE_SAME_SITE=none` (for cross-domain `HttpOnly` cookies over HTTPS).
- **Health check:** `GET /api/health`
- **Sitemap:** `GET /sitemap.xml`

### Frontend (Vercel)
- **Root directory:** `client`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **SPA Routing:** Configured in `client/vercel.json`
- **Required env vars:** `VITE_API_URL=https://your-backend-domain/api`, `VITE_SITE_URL=https://your-frontend.vercel.app`

For full step-by-step instructions, environment tables, and the pre-launch security checklist, see [DEPLOYMENT.md](./DEPLOYMENT.md).

### SPA SEO Note
Client-side `SeoHead` dynamically updates page `<title>`, `<meta name="description">`, Open Graph tags, canonical URLs, and `NewsArticle` / `BreadcrumbList` JSON-LD. A dynamic `GET /sitemap.xml` and `robots.txt` are included. Social crawlers that do not execute JavaScript would require an edge prerendering proxy or SSR layer for per-article Open Graph tags on initial HTML fetch.
