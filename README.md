# Agrove — Backend Service

> **Requirements Covered:** `FR-01`–`FR-09`, `FR-11`, `NFR-01`–`NFR-08`  
> **Technology Stack:** Node.js (ESM), Express 4, MongoDB (Mongoose 8), JWT, BcryptJS, Helmet, Express-Validator, Node Native Test Runner

---

## Quick Start

### 1. Installation
```bash
cd backend
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
- **Production required:** `NODE_ENV=production`, a non-default `JWT_SECRET` (startup throws if missing or default), `MONGO_URI`, and `CLIENT_ORIGIN` (comma-separated allowed frontend origins).
- **Optional:** `WEATHER_CACHE_TTL_MS` (defaults to `1800000` ms / 30 minutes). No weather API key is required.
- `.env` is ignored by `.gitignore` and must never be committed.

### 3. Run Development Server
```bash
npm run dev
```
- Health check: `http://localhost:5000/health`
- Base API: `http://localhost:5000/api/v1`

### 4. Run Tests & Benchmarks
```bash
npm test
npm run benchmark
```

### 5. Dev-Only Seed Data
`autoSeedIfEmpty()` runs automatically on startup only when `NODE_ENV !== 'production'` and the database is empty, or manually via `npm run seed` (also blocked in production).
Seeded dev-only accounts (see `src/seeds/autoSeed.js` locally for credentials):
- Farmer 1: `ramesh.farmer@agrove.org` (multi-season activities, mixed-unit harvests, Nashik farm coordinates)
- Farmer 2: `priya.farmer@agrove.org` (isolated farm/field/activity)
- Advisor: `sunita.advisor@agrove.org`
- Admin: `admin@agrove.org`

---

## Role-Based Access Control Matrix (NFR-03)

| Endpoint Group | No Token | Farmer | Advisor | Admin |
|---|---|---|---|---|
| `POST /auth/signup`, `POST /auth/login` | Public | Public | Public | Public |
| `GET /auth/me`, `PUT /auth/me` | `401` | Own | Own | Own |
| Farms & Fields `GET` | `401` | Own | `403` | All (read) |
| Farms & Fields `POST/PUT/PATCH/DELETE` | `401` | Own | `403` | `403` |
| Activities `GET` list/one | `401` | Own | `403` | All (read) |
| Activities `POST/PUT/PATCH/DELETE` | `401` | Own | `403` | `403` |
| `GET /activities/timeline`, `/activities/yield-summary` | `401` | Own | `403` | All (read) |
| `GET /activities/export/csv`, `GET /fields/export/csv` | `401` | Own rows | `403` | All rows |
| `GET /weather?farmId=` | `401` | Own farm | `403` | Any farm |
| `GET /advisories` | `401` | Published | Published | Published |
| `GET /advisories/contextual/:fieldId` | `401` | Own field | `403` | Any field |
| `GET /advisories/admin`, `/admin/:id`, `/admin/metrics`, `/admin/options` | `401` | `403` | Allowed | Allowed |
| `POST /advisories/admin` | `401` | `403` | Allowed (`isPublished: false` forced) | Allowed |
| `PUT /advisories/admin/:id` | `401` | `403` | Own only (published reverts to draft) | Any |
| `PATCH /advisories/admin/:id/publish`, `DELETE /advisories/admin/:id` | `401` | `403` | `403` | Allowed |
| `GET /users`, `PATCH /users/:id/role` | `401` | `403` | `403` | Allowed |

---

## Key Features & Modules
- **Auth & Users (`authController.js`, `userController.js`):** Self-registration always creates `farmer`. Profile updates whitelist fields (mass-assignment blocked). `protect` loads the user from MongoDB on every request so role changes apply immediately.
- **CSV Export (`utils/csv.js`):** Shared `escapeCsv` / `buildCsv` adds UTF-8 BOM, doubles quotes, and prefixes `=`, `+`, `-`, `@`, `\t`, `\r` to prevent spreadsheet formula injection.
- **Yield Analytics (`utils/yield.js`, `activityController.js`):** Server-side unit normalization (`KG_PER_UNIT`: `kg: 1`, `quintals: 100`, `tonnes: 1000`, `bags: 50`), deduplicated field areas per range, crop/field grouping, zero-area guard.
- **Timeline (`activityController.js`, `Activity.js`):** Compound indexes (`{ userId: 1, fieldId: 1, date: -1 }`, etc.), multi-type filtering, season/date range, order, and pagination.
- **Advisory Management (`advisoryController.js`):** Lowercase normalized `cropTypes` and `soilTypes`, `https://`-only image URLs (max 4), canonical soil list from `Field.js`, draft-only authoring for advisors.
- **Weather Proxy (`services/weatherService.js`, `weatherController.js`):** Keyless Open-Meteo integration (non-commercial free tier) with 4s `AbortController` timeout, 30-min rounded-coord in-memory cache, WMO code mapping, and 30 req/min per-user rate limiting.
