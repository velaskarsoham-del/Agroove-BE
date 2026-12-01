# 📡 Agrove Backend REST API Reference

> **API Version:** `v1`  
> **Base URL:** `http://localhost:5000/api/v1`  
> **Auth Scheme:** Bearer Token (`Authorization: Bearer <JWT_TOKEN>`)  

---

## 📑 Table of Contents
1. [Authentication & Profile Management (FR-01)](#1-authentication--profile-management-fr-01)
2. [Farm Management APIs (Core Data)](#2-farm-management-apis-core-data)
3. [Field CRUD APIs (FR-02)](#3-field-crud-apis-fr-02)
4. [Role-Based Access Control (RBAC)](#4-role-based-access-control-rbac)
5. [Error Handling & Security Standard (NFR-03)](#5-error-handling--security-standard-nfr-03)

---

## 1. Authentication & Profile Management (FR-01)

### `POST /auth/signup`
Register a new Farmer, Advisor, or Administrator.
* **Rate Limit:** 15 requests per 15 minutes.
* **Access:** Public

#### Request Body:
```json
{
  "name": "Ramesh Patel",
  "email": "ramesh.farmer@agrove.org",
  "password": "Password123!",
  "role": "farmer",
  "phone": "+91 98765 43210",
  "preferences": {
    "language": "en",
    "unitSystem": "metric"
  }
}
```

#### Success Response (`201 Created`):
```json
{
  "success": true,
  "message": "User registered successfully.",
  "data": {
    "user": {
      "id": "65f1a2b3c4d5e6f7a8b9c0d1",
      "name": "Ramesh Patel",
      "email": "ramesh.farmer@agrove.org",
      "role": "farmer",
      "phone": "+91 98765 43210",
      "preferences": {
        "language": "en",
        "unitSystem": "metric"
      },
      "createdAt": "2026-11-12T16:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### `POST /auth/login`
Authenticate existing user and receive JWT.
* **Access:** Public

#### Request Body:
```json
{
  "email": "ramesh.farmer@agrove.org",
  "password": "Password123!"
}
```

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "user": {
      "id": "65f1a2b3c4d5e6f7a8b9c0d1",
      "name": "Ramesh Patel",
      "email": "ramesh.farmer@agrove.org",
      "role": "farmer",
      "phone": "+91 98765 43210",
      "lastLogin": "2026-11-12T16:15:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### `GET /auth/me`
Retrieve profile of currently authenticated user.
* **Access:** Private (Bearer Token required)

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "message": "Profile retrieved successfully.",
  "data": {
    "user": {
      "_id": "65f1a2b3c4d5e6f7a8b9c0d1",
      "name": "Ramesh Patel",
      "email": "ramesh.farmer@agrove.org",
      "role": "farmer",
      "phone": "+91 98765 43210",
      "preferences": { "language": "en", "unitSystem": "metric" }
    }
  }
}
```

---

### `PUT /auth/me`
Update current user profile attributes (name, phone, preferences).
* **Access:** Private

#### Request Body:
```json
{
  "name": "Ramesh K. Patel",
  "phone": "+91 98765 99999",
  "preferences": {
    "language": "mr",
    "unitSystem": "metric"
  }
}
```

---

### `PUT /auth/change-password`
Change password securely verifying the old password.
* **Access:** Private

#### Request Body:
```json
{
  "currentPassword": "Password123!",
  "newPassword": "NewSecurePassword456!"
}
```

---

## 2. Farm Management APIs (Core Data)

### `POST /farms`
Create a new farm holding.
* **Access:** Private (`farmer`, `admin`)

#### Request Body:
```json
{
  "name": "Green Horizon Valley Farm",
  "totalArea": 45.5,
  "climateZone": "Semi-Arid Subtropical",
  "location": {
    "address": "Plot 44, Agricultural Corridor",
    "city": "Nashik",
    "state": "Maharashtra",
    "country": "India",
    "coordinates": { "lat": 19.9975, "lng": 73.7898 }
  },
  "description": "Mixed cropping farm specializing in cereals and pulses."
}
```

---

### `GET /farms`
List farms belonging to the authenticated farmer (or all farms if requested by `admin`).
* **Query Parameters:** `page` (default 1), `limit` (default 10, max 100), `search`

---

### `GET /farms/:id`
Get farm details including aggregated field counts and total cultivated hectares.

---

### `PUT /farms/:id`
Update farm details (Owner or Admin only).

---

### `DELETE /farms/:id`
Delete farm and cascade-deletes associated fields (Owner or Admin only).

---

## 3. Field CRUD APIs (FR-02)

### `POST /fields`
Create and register a field parcel.
* **Access:** Private (`farmer`, `admin`)

#### Request Body:
```json
{
  "name": "North Acre Plot 1",
  "farm": "65f1b2c3d4e5f6a7b8c9d0e2",
  "area": 12.5,
  "mainCrop": "Wheat",
  "soilType": "Loamy",
  "status": "active",
  "irrigationType": "Sprinkler",
  "boundaries": [
    { "lat": 19.9981, "lng": 73.7901 },
    { "lat": 19.9985, "lng": 73.7915 },
    { "lat": 19.9972, "lng": 73.7918 },
    { "lat": 19.9968, "lng": 73.7903 }
  ],
  "notes": "Sown with HD-2967 wheat variety."
}
```

#### Allowed Soil Types:
`'Clay'`, `'Sandy'`, `'Loamy'`, `'Silt'`, `'Peaty'`, `'Chalky'`, `'Loam'`, `'Clay Loam'`, `'Sandy Loam'`, `'Black Soil'`, `'Red Soil'`, `'Alluvial'`, `'Other'`

#### Allowed Statuses:
`'active'`, `'fallow'`, `'harvested'`, `'preparing'`

---

### `GET /fields`
Retrieve fields with high-performance filtering and pagination (**NFR-02 Scalability**).
* **Access:** Private

#### Query Parameters:
| Param | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `page` | Integer | `1` | Page number |
| `limit` | Integer | `10` | Records per page (capped at 100) |
| `farm` | MongoId | — | Filter by specific Farm ID |
| `mainCrop` | String | — | Filter by crop name (case-insensitive) |
| `soilType` | String | — | Filter by exact soil classification |
| `status` | String | — | Filter by status (`active`, `fallow`, etc.) |
| `sortBy` | String | `'createdAt'`| Field to sort by (`area`, `name`, `createdAt`) |
| `order` | String | `'desc'` | Sort order (`asc` or `desc`) |
| `search` | String | — | Full-text search across field name & crop |

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "message": "Fields retrieved successfully.",
  "data": [
    {
      "_id": "65f1c3d4e5f6a7b8c9d0e1f3",
      "name": "North Acre Plot 1",
      "farm": {
        "_id": "65f1b2c3d4e5f6a7b8c9d0e2",
        "name": "Green Horizon Valley Farm",
        "location": { "city": "Nashik", "state": "Maharashtra" }
      },
      "area": 12.5,
      "mainCrop": "Wheat",
      "soilType": "Loamy",
      "status": "active",
      "irrigationType": "Sprinkler",
      "createdAt": "2026-11-12T15:40:00.000Z"
    }
  ],
  "meta": {
    "summary": {
      "returnedCount": 1,
      "totalMatchingAreaHectares": 12.5
    },
    "pagination": {
      "totalRecords": 5,
      "currentPage": 1,
      "totalPages": 1,
      "limit": 10,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

---

### `GET /fields/:id`
Retrieve detailed profile of a single field by its ID.

---

### `PUT /fields/:id`
Update an existing field parcel.
* **Access:** Private (Owner or Admin)

#### Request Body (All fields optional):
```json
{
  "name": "North Acre Plot 1 - Sown",
  "area": 13.0,
  "mainCrop": "Wheat HD-2967",
  "soilType": "Loamy",
  "status": "active",
  "irrigationType": "Drip"
}
```

---

### `DELETE /fields/:id`
Delete a field record.
* **Access:** Private (Owner or Admin)

---

### `GET /fields/farm/:farmId`
Get all fields belonging to a specific farm holding with aggregated farm metrics.

---

## 4. Role-Based Access Control (RBAC)

The portal implements strict role-based access control:

| Role | Permissions |
| :--- | :--- |
| **`farmer`** | Create, view, update, delete own farms & fields. Manage personal profile. |
| **`advisor`** | View-only access to farmer plots and records to generate tailored agronomic advice. |
| **`admin`** | Full unrestricted access to manage all farms, fields, and user records. |

---

## 5. Error Handling & Security Standard (NFR-03)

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

### HTTP Status Code Conventions:
- `200 OK`: Request succeeded.
- `201 Created`: Resource successfully created.
- `400 Bad Request`: Malformed request or business logic rejection.
- `401 Unauthorized`: Token missing, expired, or invalid signature.
- `403 Forbidden`: User lacks necessary permissions or role.
- `404 Not Found`: Target resource does not exist.
- `409 Conflict`: Duplicate key conflict (e.g., email already registered or duplicate field name on the same farm).
- `422 Unprocessable Entity`: Input validation failure.
- `429 Too Many Requests`: Rate limit threshold exceeded.
- `500 Internal Server Error`: Server exception (stack traces suppressed in production).

