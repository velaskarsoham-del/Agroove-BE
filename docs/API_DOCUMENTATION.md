# Agrove Backend REST API Reference

> **API Version:** `v1`  
> **Base URL:** `http://localhost:5000/api/v1`  
> **Auth Scheme:** Bearer Token (`Authorization: Bearer <JWT_TOKEN>`)  

---

## Table of Contents
1. [Authentication & Profile Management (FR-01)](#1-authentication--profile-management-fr-01)
2. [Admin User Role Management (NFR-03)](#2-admin-user-role-management-nfr-03)
3. [Farm Management APIs](#3-farm-management-apis)
4. [Field CRUD & CSV Export APIs (FR-02, FR-09)](#4-field-crud--csv-export-apis-fr-02-fr-09)
5. [Activity, Timeline, Yield & CSV Export APIs (FR-03, FR-07, FR-08, FR-09)](#5-activity-timeline-yield--csv-export-apis-fr-03-fr-07-fr-08-fr-09)
6. [Advisory Hub & Admin Advisory APIs (FR-04, FR-05)](#6-advisory-hub--admin-advisory-apis-fr-04-fr-05)
7. [Weather Forecast Proxy API (FR-11)](#7-weather-forecast-proxy-api-fr-11)
8. [Role-Based Access Control (RBAC)](#8-role-based-access-control-rbac)
9. [Error Handling Standard (NFR-03)](#9-error-handling-standard-nfr-03)

---

## 1. Authentication & Profile Management (FR-01)

### `POST /auth/signup` (Alias: `POST /auth/register`)
Self-registration for new farmers. Any `role` value in the request body is ignored; accounts created here always receive `role: "farmer"` along with a provisioned default farm.
* **Rate Limit:** Auth limiter (15 requests / 15 min)
* **Access:** Public

### `POST /auth/login`
Authenticate existing user and return `{ user, token }`.
* **Access:** Public

### `GET /auth/me` (Alias: `GET /auth/profile`)
Retrieve the authenticated user directly from MongoDB.
* **Access:** Private (`farmer`, `advisor`, `admin`)

### `PUT /auth/me`
Update whitelisted profile attributes (`name`, `phone`, `preferences.language`, `preferences.unitSystem`). Any `role` or `isActive` field in the body is ignored.
* **Access:** Private (`farmer`, `advisor`, `admin`)

### `PUT /auth/change-password`
Verify `currentPassword` and update to `newPassword`.
* **Access:** Private

### `POST /auth/logout`
Acknowledge logout.
* **Access:** Private

---

## 2. Admin User Role Management (NFR-03)

### `GET /users`
List users with pagination and filtering. Password hashes are never returned.
* **Access:** Private (`admin` only)
* **Query Params:** `page` (default `1`), `limit` (default `20`, max `100`), `role` (`farmer` | `advisor` | `admin`), `q` (case-insensitive name/email search)

### `PATCH /users/:id/role`
Promote a farmer to `advisor` or demote an advisor to `farmer`.
* **Access:** Private (`admin` only)
* **Body:** `{ "role": "farmer" | "advisor" }`
* **Rules:** An admin cannot change their own role (`400`); `admin` accounts cannot be created or modified via this endpoint (`400`); invalid role values return `422`.

---

## 3. Farm Management APIs

- `GET /farms` — List own farms (`farmer`) or all farms (`admin`). `advisor` → `403`.
- `GET /farms/:id` — Get farm details & field stats (`farmer` own, `admin` any). `advisor` → `403`.
- `POST /farms` — Create farm (`farmer` only; `advisor` / `admin` → `403`).
- `PUT /farms/:id` & `PATCH /farms/:id` — Update own farm (`farmer` owner only; `advisor` / `admin` → `403`). Supports updating `location.city`, `location.state`, `location.coordinates.{lat,lng}`.
- `DELETE /farms/:id` — Delete own farm and cascade fields/activities (`farmer` owner only; `advisor` / `admin` → `403`).

---

## 4. Field CRUD & CSV Export APIs (FR-02, FR-09)

- `GET /fields` — Paginated list of own fields (`farmer`) or all fields (`admin`). `advisor` → `403`.
- `GET /fields/export/csv` — Download UTF-8 BOM CSV with formula-injection protection. Headers: `Field_ID,Farm_Name,Field_Name,Area_Ha,Main_Crop,Soil_Type,Status,Irrigation_Type,Created_At`. `farmer` gets own rows, `admin` gets all, `advisor` → `403`.
- `GET /fields/farm/:farmId` — Get fields for a farm (`farmer` own, `admin` any).
- `GET /fields/:id` — Get single field (`farmer` own, `admin` any).
- `POST /fields` — Register a field (`farmer` owner only).
- `PUT /fields/:id` & `PATCH /fields/:id` — Update own field (`farmer` owner only).
- `DELETE /fields/:id` — Delete own field and cascade activities (`farmer` owner only).

---

## 5. Activity, Timeline, Yield & CSV Export APIs (FR-03, FR-07, FR-08, FR-09)

- `GET /activities` & `GET /fields/:fieldId/activities` — List activities (`farmer` own, `admin` all; `advisor` → `403`).
- `GET /activities/:id` — Get single activity (`farmer` own, `admin` any; `advisor` → `403`).
- `POST /activities` & `POST /fields/:fieldId/activities` — Log activity (`farmer` field owner only; `advisor` / `admin` → `403`). Supports `details.yieldUnit` in `['kg', 'tonnes', 'quintals', 'bags']`.
- `PUT /activities/:id` & `PATCH /activities/:id` — Update own activity (`farmer` owner only).
- `DELETE /activities/:id` — Delete own activity (`farmer` owner only).
- `GET /activities/export/csv` — Download UTF-8 BOM CSV with formula-injection hardening.

### `GET /activities/timeline` (FR-07)
Filterable, paginated seasonal timeline (`farmer` own, `admin` all; `advisor` → `403`).
* **Query Params:** `fieldId` (MongoId), `type` (comma-separated subset of `sowing,irrigation,pesticide,fertiliser,harvest`), `from` / `to` (ISO dates, `from <= to`), `order` (`desc` | `asc`), `page` (default `1`), `limit` (default `20`, max `100`).
* **Response:** `{ success: true, count, data: [...], pagination: { page, limit, total, pages } }`

### `GET /activities/yield-summary` (FR-08)
Server-side unit-normalized (`kg: 1`, `quintals: 100`, `tonnes: 1000`, `bags: 50`) harvest aggregation (`farmer` own, `admin` all; `advisor` → `403`).
* **Query Params:** `from`, `to` (ISO dates), `groupBy` (`crop` default | `field`).
* **Response:**
```json
{
  "success": true,
  "data": {
    "totals": {
      "totalYieldKg": 12450,
      "harvestCount": 9,
      "harvestedAreaHa": 14.5,
      "avgYieldPerHaKg": 858.6,
      "topCrop": "Wheat"
    },
    "groups": [
      {
        "key": "wheat",
        "crop": "Wheat",
        "totalYieldKg": 7200,
        "harvestCount": 4,
        "areaHa": 8,
        "yieldPerHaKg": 900,
        "fieldsInvolved": ["North Plot", "East Plot"]
      }
    ]
  }
}
```
Each field's area is counted once per date range even if harvested multiple times; zero-area fields yield `0` kg/ha cleanly.

---

## 6. Advisory Hub & Admin Advisory APIs (FR-04, FR-05)

Aliases `/api/v1/advisories` and `/api/v1/advisory` are both active.

- `GET /advisories` — Authenticated (`401` without token). Returns published advisories matching optional `category`, `crop`, `soil`, `q` / `search`, `page`, `limit`.
- `GET /advisories/contextual/:fieldId` — `farmer` (own field) or `admin` (`advisor` → `403`). Matches field's crop & soil case-insensitively.
- `GET /advisories/:id` — Published advisory detail (`404` for unpublished items if caller is `farmer`).
- `GET /advisories/admin` — `admin` / `advisor`. Lists all advisories (including `isPublished: false`), sorted by `updatedAt desc`, with filters `category`, `crop`, `soil`, `published` (`true` | `false`), `q`, `page`, `limit <= 100`.
- `GET /advisories/admin/:id` — `admin` / `advisor`. Fetch any advisory regardless of publish status.
- `GET /advisories/admin/metrics` — `admin` / `advisor`. Counts (`totalCount`, `publishedCount`, `draftCount`, breakdowns).
- `GET /advisories/admin/options` — `admin` / `advisor`. Canonical `VALID_SOIL_TYPES`, categories, and severity levels.
- `POST /advisories/admin` — `admin` / `advisor`. `cropTypes` and `soilTypes` are trimmed, lowercased, and deduplicated; `images` max 4 with `https://` URLs. For `advisor`, `isPublished` is forced `false`.
- `PUT /advisories/admin/:id` — `admin` (any) or `advisor` (own `authorId` only; `403` otherwise). If an advisor edits a published advisory, `isPublished` reverts to `false` with `revertedToDraft: true`.
- `PATCH /advisories/admin/:id/publish` — `admin` only (`{ isPublished: boolean }`).
- `DELETE /advisories/admin/:id` — `admin` only.

---

## 7. Weather Forecast Proxy API (FR-11)

### `GET /weather?farmId=<id>`
Proxies Open-Meteo (`forecast_days=5`, 4s `AbortController` timeout, 30-min in-memory cache by rounded coords, 30 req/min per-user rate limit).
* **Access:** `farmer` (own farm) or `admin` (any farm). `advisor` → `403`.
* **Error Codes:**
  - `422 { code: "FARM_LOCATION_MISSING" }` when `farm.location.coordinates` are unset.
  - `502 { code: "WEATHER_UNAVAILABLE" }` on upstream failure or timeout.

---

## 8. Role-Based Access Control (RBAC)

- **`farmer`:** Manages own farm, fields, activities, timeline, yield, weather, CSV exports; reads published contextual advisories.
- **`advisor`:** Authors advisory drafts and edits own advisories; browses published Advisory Hub; blocked (`403`) from all farmer data and publish/delete/user-role endpoints.
- **`admin`:** Manages all advisories (publish/unpublish/delete), manages user roles (`farmer` ↔ `advisor`), and has read-only API oversight over farms, fields, activities, yields, CSV exports, and weather (`POST/PUT/PATCH/DELETE` on farmer data returns `403`).

---

## 9. Error Handling Standard (NFR-03)

Standardized JSON error envelope:
```json
{
  "success": false,
  "message": "Error description message",
  "errors": [
    {
      "field": "area",
      "message": "Area must be a number between 0.01 and 100,000 hectares"
    }
  ]
}
```
Validation middleware (`validations/validate.js`) returns `422 Unprocessable Entity`; controller business-logic checks (e.g. changing own role) return `400 Bad Request`; missing/invalid tokens return `401`; unauthorized roles or ownership mismatches return `403`; missing resources return `404`; upstream weather unavailability returns `502`.
