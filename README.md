# 🌾 Agrove — Backend Service: Auth & Core Data

> **Role:** Role 1 — Backend Lead: Auth & Core Data  
> **Requirements Covered:** `FR-01`, `FR-02`, `NFR-02`, `NFR-03`  
> **Technology Stack:** Node.js (ESM), Express 4, MongoDB (Mongoose 8), JWT, BcryptJS, Helmet, Express-Validator, Node Native Test Runner  

---

## 🚀 Quick Start Guide

### 1. Installation
Navigate into the `backend` folder and install dependencies:
```bash
cd backend
npm install
```

### 2. Environment Configuration (NFR-03 Compliance)
Copy `.env.example` to create your local `.env`:
```bash
cp .env.example .env
```
Ensure your `.env` contains your MongoDB connection string (e.g. MongoDB Atlas or local `mongodb://127.0.0.1:27017/agrove_db`).
> ⚠️ **Note:** `.env` is ignored by `.gitignore` and must **never** be committed to Git.

### 3. Run Development Server
```bash
npm run dev
```
The server will boot on port `5000` (or `PORT` specified in `.env`):
- Health check: `http://localhost:5000/health`
- Base API: `http://localhost:5000/api/v1`

### 4. Run Test Suite
Execute the 17 automated unit and integration tests:
```bash
npm test
```

### 5. Seed Demo Data (Optional for Team Testing)
Seeds demo users (Farmer, Advisor, Admin), a demo farm, and 5 demo fields:
```bash
npm run seed
```

### 6. Run Scalability Query Benchmark (NFR-02)
Verify database indexes and execution plans:
```bash
npm run benchmark
```

---

## 📁 Project Architecture

```
backend/
├── docs/
│   ├── SHARED_SCHEMAS.md     # Week 1 Mongo schemas shared with team
│   └── API_DOCUMENTATION.md  # Comprehensive REST API reference & examples
├── src/
│   ├── config/
│   │   ├── db.js             # Mongoose connection with retry & error hooks
│   │   └── env.js            # Environment validation & default fallbacks
│   ├── controllers/
│   │   ├── authController.js # Signup, login, profile, password change
│   │   ├── farmController.js # Farm CRUD operations
│   │   └── fieldController.js# Field CRUD, filtering, pagination (FR-02)
│   ├── middleware/
│   │   ├── authMiddleware.js # JWT validation & user attachment
│   │   ├── roleMiddleware.js # Role-based access control (RBAC) & ownership
│   │   ├── rateLimiter.js    # Rate limiting for DDoS and brute-force (NFR-03)
│   │   └── errorMiddleware.js# Central error handler & 404 router
│   ├── models/
│   │   ├── User.js           # User schema (roles, bcrypt pre-save, indexes)
│   │   ├── Farm.js           # Farm schema
│   │   └── Field.js          # Field schema (area in ha, crop, soil, indexes)
│   ├── routes/
│   │   ├── authRoutes.js     # /api/v1/auth
│   │   ├── farmRoutes.js     # /api/v1/farms
│   │   └── fieldRoutes.js    # /api/v1/fields
│   ├── scripts/
│   │   ├── seedData.js       # Database seeder for demo data
│   │   └── benchmarkQuery.js # NFR-02 query execution & indexing verification
│   ├── utils/
│   │   ├── apiResponse.js    # Standardized JSON response envelope
│   │   └── jwt.js            # JWT sign & verify helpers
│   ├── validations/
│   │   ├── authValidation.js # Input validation rules for auth
│   │   ├── farmValidation.js # Input validation rules for farms
│   │   ├── fieldValidation.js# Input validation rules for fields
│   │   └── validate.js       # express-validator middleware runner
│   ├── app.js                # Express app configuration & middleware
│   └── server.js             # Server bootstrap & graceful shutdown
├── tests/
│   ├── api.test.js           # API route & security header tests
│   ├── auth.test.js          # Bcrypt, JWT, and RBAC middleware tests
│   └── field.test.js         # Domain rules, validation, and soil types
├── .env.example              # Public template for environment variables
├── package.json              # Backend dependencies & npm scripts
└── README.md                 # This documentation file
```

---

## 🎯 Verification Against Assigned Requirements

### 1. Schemas for User, Farm, Field (Shared with team in Week 1)
- **User**: Name, email (unique), password (bcrypt salt rounds 12, `select: false`), role (`farmer`, `advisor`, `admin`), phone, preferences.
- **Farm**: Name, owner (User ref), location (coordinates, address), totalArea, climateZone.
- **Field**: Name, farm (Farm ref), owner (User ref), area in hectares (min 0.01), mainCrop, soilType (validated agricultural categories), status, irrigationType, boundaries.
- Full shared specification document created at `docs/SHARED_SCHEMAS.md`.

### 2. Scaffold Express App & DB Connection
- Modular Express 4 application with security headers (`helmet`), CORS, rate limiting, and request body size constraints.
- Resilient Mongoose connection with reconnection events, connection pooling options, and graceful shutdown handlers (`SIGINT`/`SIGTERM`).

### 3. Signup / Login / Profile APIs (FR-01)
- `POST /api/v1/auth/signup`: Validates input, hashes password, generates JWT.
- `POST /api/v1/auth/login`: Authenticates credentials with bcrypt compare, generates JWT.
- `GET /api/v1/auth/me`: Fetches profile of current user.
- `PUT /api/v1/auth/me`: Updates profile details.
- `PUT /api/v1/auth/change-password`: Verifies existing password and updates to new password.
- `POST /api/v1/auth/logout`: Invalidates session.

### 4. Role-Based Authorization Middleware
- `protect`: Extracts and verifies JWT from Bearer header, validates user exists and is active.
- `authorize(...roles)`: Restricts endpoints to specific roles (`farmer`, `advisor`, `admin`).
- `verifyOwnershipOrAdmin`: Ensures users can only view or modify their own farms and fields unless they are administrators.

### 5. Field CRUD APIs (FR-02)
- `POST /api/v1/fields`: Registers field with name, area in hectares, main crop, soil type, and farm link.
- `GET /api/v1/fields`: Retrieves fields with pagination, filtering by farm, crop, soil type, and search query.
- `GET /api/v1/fields/:id`: Fetches single field details.
- `PUT /api/v1/fields/:id`: Updates field attributes with ownership protection.
- `DELETE /api/v1/fields/:id`: Deletes field with ownership protection.
- `GET /api/v1/fields/farm/:farmId`: Returns all fields belonging to a specific farm.

### 6. Credentials Protection (NFR-03)
- `.gitignore` strictly excludes `.env`, `backend/.env`, and any secrets files.
- `.env.example` provides non-sensitive template documentation.
- Database credentials and JWT secrets are only loaded from `process.env`.
- Passwords are encrypted with `bcryptjs` (salt 12) and excluded from queries by default (`select: false`).
- Production error handler conceals internal database errors and stack traces.
- Brute-force rate limiting applied to authentication endpoints (`authLimiter`).

### 7. Scalability Checks (NFR-02)
- Strategic MongoDB indexing:
  - `{ email: 1 }` (Unique B-tree index on User)
  - `{ farm: 1, name: 1 }` (Unique compound index on Field)
  - `{ owner: 1, createdAt: -1 }` (Pre-sorted dashboard queries)
  - `{ farm: 1, mainCrop: 1 }` (Advisory and crop filtering)
  - Text index on `{ name: "text", mainCrop: "text" }`
- `.lean()` applied to read queries for zero-overhead JSON serialization.
- Verified query execution plans with `npm run benchmark`.

