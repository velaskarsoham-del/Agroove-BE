# Agrove Backend API — Farm Management & Advisory Portal

Backend REST API for **Agrove: Digital Farm Management & Advisory Portal** (Project Code: `AGR-UC-26-017`).

Built with **Node.js, Express, MongoDB, and Mongoose**, fulfilling:
- **FR-01**: Farmer/Admin Authentication & Profile Management
- **FR-02 (AC-01)**: Farm and Field Registration
- **FR-03 (AC-02, AC-03)**: Activity Logging CRUD (Sowing, Irrigation, Pesticide, Fertiliser, Harvest)
- **FR-04 (AC-04)**: Curated Advisory Guidance (tagged per crop and soil type) with Contextual Matching Engine
- **FR-05**: Admin Panel Content Management Endpoints
- **FR-07**: Seasonal Activity Timeline
- **FR-08**: Yield Summaries & Analytics
- **FR-09 (AC-06)**: CSV Export of Field Records and Activity Logs

---

## 📁 Architecture & Directory Layout

```
backend/
├── src/
│   ├── app.js                      # Express configuration & global error handlers
│   ├── server.js                   # Server entry point & DB startup
│   ├── config/
│   │   └── db.js                   # Resilient MongoDB connector (with in-memory fallback)
│   ├── models/
│   │   ├── User.js                 # Farmer and Admin accounts with JWT & bcrypt
│   │   ├── Field.js                # Registered fields (FR-02: area, crop, soil)
│   │   ├── Activity.js             # Crop activities with date, notes & metrics (FR-03)
│   │   └── Advisory.js             # Advisory content tagged by crop/soil & images (FR-04/05)
│   ├── middleware/
│   │   ├── auth.js                 # JWT verification & Role-Based Access Control (RBAC)
│   │   ├── fieldOwnership.js       # Field-level permission enforcement
│   │   ├── validate.js             # Express-validator result parser
│   │   └── errorHandler.js         # Centralized HTTP error handler
│   ├── validations/
│   │   ├── activityValidation.js   # Input validation schemas for activities
│   │   └── advisoryValidation.js   # Input validation schemas for advisories
│   ├── controllers/
│   │   ├── authController.js       # Register, login, get current profile
│   │   ├── fieldController.js      # Field CRUD operations
│   │   ├── activityController.js   # Activity CRUD, timeline, yield summaries, CSV export
│   │   └── advisoryController.js   # Advisory discovery, contextual engine & admin APIs
│   ├── routes/
│   │   ├── authRoutes.js           # /api/auth
│   │   ├── fieldRoutes.js          # /api/fields & nested /api/fields/:fieldId/activities
│   │   ├── activityRoutes.js       # /api/activities
│   │   └── advisoryRoutes.js       # /api/advisories
│   └── seeds/
│       └── seed.js                 # Curated realistic agronomic guidance & demo dataset
├── scripts/
│   └── test-api.js                 # Automated end-to-end verification test suite
├── .env.example
├── .env
├── package.json
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js**: v18+ (tested on Node v24)
- **MongoDB**: Local MongoDB instance or MongoDB Atlas URI (Note: If no database is detected, the server automatically initializes an in-memory database for seamless zero-config local development).

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Default parameters in `.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/agrove
JWT_SECRET=agrove_super_secret_jwt_key_2026_secure_farm_portal
JWT_EXPIRE=30d
```

### 3. Installation
```bash
npm install
```

### 4. Seed Demo Data
Pre-populates sample farmer, admin, fields, activity records, and realistic agronomic advisory guides:
```bash
npm run seed
```

**Demo Credentials:**
- **Farmer**: `farmer@agrove.io` / `farmer123`
- **Admin**: `admin@agrove.io` / `admin123`

### 5. Run Development Server
```bash
npm run dev
# or
npm start
```
Server starts on `http://localhost:5000`.

### 6. Run Automated Test Suite
```bash
npm run test:api
```
Executes all 16 end-to-end assertions verifying FR-01 through FR-09 and AC-01 through AC-06.

---

## 📡 REST API Reference

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register farmer or admin |
| `POST` | `/api/auth/login` | Public | Login with email and password |
| `GET` | `/api/auth/me` | Bearer Token | Fetch current user profile |

---

### 🌾 Fields (`/api/fields`) — FR-02, AC-01
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/fields` | Farmer | Register field (`name`, `areaHectares`, `mainCrop`, `soilType`) |
| `GET` | `/api/fields` | Farmer | List all fields owned by farmer |
| `GET` | `/api/fields/:id` | Owner / Admin | Retrieve field details and activity count |
| `PUT` | `/api/fields/:id` | Owner / Admin | Update field details |
| `DELETE` | `/api/fields/:id` | Owner / Admin | Delete field and cascade delete linked activities |

---

### 🚜 Activity Logging (`/api/fields/:fieldId/activities` & `/api/activities`) — FR-03, AC-02, AC-03
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/fields/:fieldId/activities` | Field Owner | Create activity (`sowing`, `irrigation`, `pesticide`, `fertiliser`, `harvest`) with date, notes & metrics |
| `GET` | `/api/fields/:fieldId/activities` | Field Owner | Get activities for a field (supports `?type=`, `?startDate=`, `?endDate=`) |
| `GET` | `/api/activities/:id` | Owner | Get single activity details |
| `PUT` | `/api/activities/:id` | Owner | Edit activity entry (AC-03) |
| `DELETE` | `/api/activities/:id` | Owner | Delete activity entry (AC-03) |
| `GET` | `/api/activities/timeline` | Farmer | Seasonal activity timeline across all owned fields (FR-07) |
| `GET` | `/api/activities/yield-summary` | Farmer | Aggregated crop yield summaries (FR-08) |
| `GET` | `/api/activities/export/csv` | Farmer | Export field records and activity logs in CSV format (FR-09, AC-06) |

---

### 📖 Advisory Guidance (`/api/advisories`) — FR-04, FR-05, AC-04
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/advisories` | Public / Farmer | Browse advisory guides with filters (`?crop=`, `?soil=`, `?category=`, `?search=`) |
| `GET` | `/api/advisories/contextual/:fieldId` | Field Owner | **AC-04 Core**: Returns guidance dynamically tailored to field's `mainCrop` & `soilType` |
| `GET` | `/api/advisories/:id` | Public / Farmer | Get full advisory article (with images and agronomic guide) |
| `GET` | `/api/advisories/admin/metrics` | Admin | Metrics breakdown by category and severity |
| `POST` | `/api/advisories/admin` | Admin | Create new advisory guide with crop/soil tags & images (FR-05) |
| `PUT` | `/api/advisories/admin/:id` | Admin | Update advisory content from admin panel (FR-05) |
| `DELETE` | `/api/advisories/admin/:id` | Admin | Delete advisory guidance (FR-05) |
