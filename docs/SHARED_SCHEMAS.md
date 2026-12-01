# 📋 Agrove - Shared MongoDB Data Schemas (Week 1 Specification)

> **Author:** Backend Lead (Role 1 — Auth & Core Data)  
> **Target Audience:** All Team Roles (Role 2: Crop/Advisory, Role 3: Analytics, Role 4: Frontend UI, Role 5: QA/DevOps)  
> **Status:** Finalized & Approved  

---

## 1. Entity-Relationship Overview

```
 ┌────────────────┐          1:N          ┌────────────────┐
 │     User       │───────────────────────│      Farm      │
 │  (Farmer/Admin)│                       │                │
 └────────────────┘                       └────────────────┘
         │                                         │
         │ 1:N (Direct Ownership)                  │ 1:N (Containment)
         ▼                                         ▼
 ┌─────────────────────────────────────────────────────────┐
 │                         Field                           │
 │     (name, area in hectares, mainCrop, soilType)        │
 └─────────────────────────────────────────────────────────┘
```

---

## 2. User Schema (`User.js`)

Represents all system users: **Farmers**, **Agronomic Advisors**, and **Administrators**.

| Field | Type | Required | Constraints / Enums | Default | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto | MongoDB ObjectId | Auto | Primary identifier |
| `name` | String | Yes | Trimmed, 2–100 chars | — | Full name of the user |
| `email` | String | Yes | Lowercase, unique, valid regex | — | Login email (Unique B-tree index) |
| `password` | String | Yes | Min 8 chars, hashed with bcrypt | — | Excluded by default (`select: false`) |
| `role` | String | Yes | `'farmer' \| 'advisor' \| 'admin'` | `'farmer'` | Role for RBAC authorization |
| `phone` | String | No | Trimmed string | `""` | Contact phone number |
| `isActive` | Boolean | Yes | Boolean | `true` | Account activation flag |
| `preferences`| Object | No | `{ language: String, unitSystem: 'metric' \| 'imperial' }` | `{ language: 'en', unitSystem: 'metric' }` | User UI preferences |
| `lastLogin` | Date | No | ISO Date | `null` | Updated upon successful login |
| `createdAt` | Date | Auto | Timestamps enabled | Auto | Record creation timestamp |
| `updatedAt` | Date | Auto | Timestamps enabled | Auto | Record update timestamp |

### Sample JSON Document:
```json
{
  "_id": "65f1a2b3c4d5e6f7a8b9c0d1",
  "name": "Ramesh Patel",
  "email": "ramesh.farmer@agrove.org",
  "role": "farmer",
  "phone": "+91 98765 43210",
  "isActive": true,
  "preferences": {
    "language": "en",
    "unitSystem": "metric"
  },
  "lastLogin": "2026-11-12T16:00:00.000Z",
  "createdAt": "2026-11-12T15:30:00.000Z",
  "updatedAt": "2026-11-12T16:00:00.000Z"
}
```

---

## 3. Farm Schema (`Farm.js`)

Represents the physical farm holding owned by a Farmer. Fields are attached to a Farm.

| Field | Type | Required | Constraints / Enums | Default | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto | MongoDB ObjectId | Auto | Primary identifier |
| `name` | String | Yes | Trimmed, 2–100 chars | — | Farm name |
| `owner` | ObjectId | Yes | Ref to `User` | — | Owner/Farmer identifier (Indexed) |
| `location` | Object | No | `{ address, city, state, country, coordinates: { lat, lng } }` | India default | Farm physical coordinates & address |
| `totalArea`| Number | No | Min: 0 (in hectares) | `0` | Total declared farm area |
| `climateZone`| String | No | Trimmed string | `'Tropical/Subtropical'` | Regional climate classification |
| `description`| String | No | Max 500 chars | `""` | Farm operational notes |
| `isActive` | Boolean | Yes | Boolean | `true` | Active status flag |
| `createdAt` | Date | Auto | Timestamps enabled | Auto | Creation timestamp |
| `updatedAt` | Date | Auto | Timestamps enabled | Auto | Update timestamp |

### Sample JSON Document:
```json
{
  "_id": "65f1b2c3d4e5f6a7b8c9d0e2",
  "name": "Green Horizon Valley Farm",
  "owner": "65f1a2b3c4d5e6f7a8b9c0d1",
  "location": {
    "address": "Plot 44, Agricultural Corridor",
    "city": "Nashik",
    "state": "Maharashtra",
    "country": "India",
    "coordinates": {
      "lat": 19.9975,
      "lng": 73.7898
    }
  },
  "totalArea": 45.5,
  "climateZone": "Semi-Arid Subtropical",
  "description": "Mixed cropping farm specializing in cereals, pulses, and cash crops.",
  "isActive": true,
  "createdAt": "2026-11-12T15:35:00.000Z",
  "updatedAt": "2026-11-12T15:35:00.000Z"
}
```

---

## 4. Field Schema (`Field.js`) — [Core Ownership: FR-02]

Represents an individual agricultural plot / parcel of land within a Farm.

| Field | Type | Required | Constraints / Enums | Default | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto | MongoDB ObjectId | Auto | Primary identifier |
| `name` | String | Yes | Trimmed, 2–100 chars | — | Distinct field name within the farm |
| `farm` | ObjectId | Yes | Ref to `Farm` | — | Parent farm reference |
| `owner` | ObjectId | Yes | Ref to `User` | — | Direct farmer owner reference |
| `area` | Number | Yes | Min: `0.01`, Max: `100,000` | — | **Area in Hectares (ha)** |
| `mainCrop` | String | Yes | Trimmed, 2–100 chars | — | Primary crop (e.g. Wheat, Rice, Soybean) |
| `soilType` | String | Yes | Enum: `'Clay'`, `'Sandy'`, `'Loamy'`, `'Silt'`, `'Peaty'`, `'Chalky'`, `'Loam'`, `'Clay Loam'`, `'Sandy Loam'`, `'Black Soil'`, `'Red Soil'`, `'Alluvial'`, `'Other'` | — | Agricultural soil classification |
| `status` | String | Yes | Enum: `'active' \| 'fallow' \| 'harvested' \| 'preparing'` | `'active'` | Cultivation lifecycle state |
| `irrigationType` | String | No | Enum: `'Drip' \| 'Sprinkler' \| 'Flood' \| 'Rainfed' \| 'Furrow' \| 'Manual' \| 'Other'` | `'Rainfed'` | Irrigation technique |
| `boundaries` | Array | No | `[{ lat: Number, lng: Number }]` | `[]` | Polygon GPS points for tablet mapping |
| `notes` | String | No | Max 500 chars | `""` | Field observation notes |
| `createdAt` | Date | Auto | Timestamps enabled | Auto | Creation timestamp |
| `updatedAt` | Date | Auto | Timestamps enabled | Auto | Update timestamp |

### Sample JSON Document:
```json
{
  "_id": "65f1c3d4e5f6a7b8c9d0e1f3",
  "name": "North Acre Plot 1",
  "farm": "65f1b2c3d4e5f6a7b8c9d0e2",
  "owner": "65f1a2b3c4d5e6f7a8b9c0d1",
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
  "notes": "Sown with HD-2967 wheat variety. High organic matter content.",
  "createdAt": "2026-11-12T15:40:00.000Z",
  "updatedAt": "2026-11-12T15:40:00.000Z"
}
```

---

## 5. Scalability & Indexing Matrix (NFR-02)

| Collection | Index Specification | Index Type | Purpose & Query Path |
| :--- | :--- | :--- | :--- |
| `users` | `{ email: 1 }` | Unique B-Tree | Instant $O(\log N)$ auth login lookup |
| `users` | `{ role: 1, createdAt: -1 }` | Compound B-Tree | Admin user listing filtered by role |
| `farms` | `{ owner: 1, createdAt: -1 }` | Compound B-Tree | Farmer's farms dashboard listing |
| `farms` | `{ owner: 1, name: 1 }` | Compound | Fast farm lookup by name per owner |
| `fields` | `{ farm: 1, name: 1 }` | Unique Compound | Fast collision check & prevents duplicate field names per farm |
| `fields` | `{ owner: 1, createdAt: -1 }` | Compound B-Tree | Farmer field dashboard; pre-sorted, zero memory SORT overhead |
| `fields` | `{ farm: 1, mainCrop: 1 }` | Compound | Crop aggregation and advisory filtering (Role 2) |
| `fields` | `{ owner: 1, soilType: 1 }` | Compound | Soil type grouping for analytics (Role 3) |
| `fields` | `{ name: "text", mainCrop: "text" }` | Text Index | High-speed full-text search across farm plots |
| `activities` | `{ userId: 1, date: -1 }` | Compound B-Tree | Farmer activity listing & timeline sort |
| `activities` | `{ userId: 1, fieldId: 1, date: -1 }` | Compound B-Tree | Timeline filtered by field + date range (FR-07) |
| `activities` | `{ userId: 1, fieldId: 1, activityType: 1, date: -1 }` | Compound B-Tree | Timeline filtered by field + type + date range |
| `advisories` | `{ cropTypes: 1, isPublished: 1 }` | Multikey Compound | Contextual crop advisory matching (lowercase normalized) |
| `advisories` | `{ soilTypes: 1, isPublished: 1 }` | Multikey Compound | Contextual soil advisory matching (lowercase normalized) |
| `advisories` | `{ isPublished: 1, updatedAt: -1 }` | Compound B-Tree | Admin advisory portal filtering & sorting (FR-05) |

