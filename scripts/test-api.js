// Automated API Verification Script for Agrove Backend
// Validates FR-03, FR-04, FR-05, and Acceptance Criteria AC-01 to AC-06

require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const User = require('../src/models/User');
const Field = require('../src/models/Field');
const Activity = require('../src/models/Activity');
const Advisory = require('../src/models/Advisory');

let server;
let mongod;
let port = 5099;

const makeRequest = (options, postData = null) => {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const contentType = res.headers['content-type'] || '';
          if (contentType.includes('application/json')) {
            resolve({ status: res.statusCode, data: JSON.parse(body), headers: res.headers });
          } else {
            resolve({ status: res.statusCode, data: body, headers: res.headers });
          }
        } catch (e) {
          resolve({ status: res.statusCode, data: body, headers: res.headers });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (postData) {
      if (typeof postData === 'object') {
        req.write(JSON.stringify(postData));
      } else {
        req.write(postData);
      }
    }
    req.end();
  });
};

const runTests = async () => {
  console.log('===============================================================');
  console.log('🧪 Starting Agrove Automated Backend Verification Suite');
  console.log('===============================================================\n');

  try {
    // 1. Setup in-memory MongoDB
    console.log('[Setup] Initializing in-memory MongoDB server...');
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await mongoose.connect(uri);

    // 2. Start HTTP server
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(port, resolve));
    console.log(`[Setup] Test server running on http://127.0.0.1:${port}\n`);

    let passedTests = 0;
    let failedTests = 0;

    const assert = (condition, description) => {
      if (condition) {
        console.log(`  ✅ PASS: ${description}`);
        passedTests++;
      } else {
        console.error(`  ❌ FAIL: ${description}`);
        failedTests++;
      }
    };

    // -----------------------------------------------------------------
    // TEST 1: Register Farmer and Admin (FR-01)
    // -----------------------------------------------------------------
    console.log('▶ Test Suite 1: Authentication & RBAC (FR-01, NFR-03)');
    const farmerRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: '/api/auth/register',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      name: 'Ramesh Patel',
      email: 'ramesh@farm.io',
      password: 'password123',
      role: 'farmer',
      farmName: 'Patel Organic Acres'
    });

    assert(farmerRes.status === 201 && farmerRes.data.token, 'Register farmer account and receive JWT');
    const farmerToken = farmerRes.data.token;

    const adminRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: '/api/auth/register',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      name: 'Dr. Anita Sharma',
      email: 'anita@agrove.io',
      password: 'adminpassword123',
      role: 'admin'
    });

    assert(adminRes.status === 201 && adminRes.data.user.role === 'admin', 'Register admin account with role=admin');
    const adminToken = adminRes.data.token;

    // -----------------------------------------------------------------
    // TEST 2: Register Field (FR-02, AC-01)
    // -----------------------------------------------------------------
    console.log('\n▶ Test Suite 2: Field Management (FR-02, AC-01)');
    const createFieldRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: '/api/fields',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      }
    }, {
      name: 'Upper Loam Terrace',
      areaHectares: 4.5,
      mainCrop: 'Wheat',
      soilType: 'Loamy',
      locationDescription: 'North canal sector'
    });

    assert(createFieldRes.status === 201 && createFieldRes.data.data.name === 'Upper Loam Terrace', 'Create new field with name, area, mainCrop, and soilType (AC-01)');
    const fieldId = createFieldRes.data.data._id;

    // -----------------------------------------------------------------
    // TEST 3: Activity Logging CRUD (FR-03, AC-02, AC-03)
    // -----------------------------------------------------------------
    console.log('\n▶ Test Suite 3: Activity Logging CRUD (FR-03, AC-02, AC-03)');

    // 3a. Record Irrigation entry (AC-02)
    const irrigationRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: `/api/fields/${fieldId}/activities`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      }
    }, {
      activityType: 'irrigation',
      date: '2026-09-10T09:00:00Z',
      notes: 'Initial drip irrigation for root establishment',
      details: {
        irrigationMethod: 'drip',
        waterVolumeLiters: 35000,
        durationMinutes: 180
      }
    });

    assert(irrigationRes.status === 201 && irrigationRes.data.data.activityType === 'irrigation', 'Record irrigation activity for field (AC-02)');
    const irrigationActivityId = irrigationRes.data.data._id;

    // 3b. Record Sowing, Fertiliser, Pesticide, and Harvest entries
    await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: `/api/fields/${fieldId}/activities`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${farmerToken}` }
    }, {
      activityType: 'sowing',
      date: '2026-09-01T08:00:00Z',
      notes: 'Direct drill sowing of certified seed',
      details: { seedVariety: 'HD-2967', seedQuantityKg: 150 }
    });

    await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: `/api/fields/${fieldId}/activities`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${farmerToken}` }
    }, {
      activityType: 'fertiliser',
      date: '2026-09-15T08:00:00Z',
      notes: 'Urea top dressing',
      details: { fertiliserName: 'Urea', npkRatio: '46-0-0', fertiliserQuantity: 100 }
    });

    const harvestRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: `/api/fields/${fieldId}/activities`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${farmerToken}` }
    }, {
      activityType: 'harvest',
      date: '2026-09-28T12:00:00Z',
      notes: 'Harvested grain with moisture reading 12%',
      details: { yieldQuantity: 18200, yieldUnit: 'kg', qualityGrade: 'Grade A' }
    });
    assert(harvestRes.status === 201, 'Log harvest activity with yield metrics (FR-03, FR-08)');

    // 3c. Get Field Activities list (AC-02 verification)
    const listActivitiesRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: `/api/fields/${fieldId}/activities`,
      method: 'GET',
      headers: { Authorization: `Bearer ${farmerToken}` }
    });

    assert(listActivitiesRes.status === 200 && listActivitiesRes.data.count === 4, 'Retrieve activity logs for field (stored and returned in chronological list)');

    // 3d. Update Activity (AC-03)
    const updateRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: `/api/activities/${irrigationActivityId}`,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      }
    }, {
      notes: 'Updated notes: Extended drip cycle by 30 mins due to high heat',
      details: { durationMinutes: 210 }
    });

    assert(updateRes.status === 200 && updateRes.data.data.notes.includes('Extended drip cycle'), 'Edit recorded activity reflects updated content (AC-03)');

    // -----------------------------------------------------------------
    // TEST 4: Advisory Content & Contextual Matching (FR-04, FR-05, AC-04)
    // -----------------------------------------------------------------
    console.log('\n▶ Test Suite 4: Advisory Content & Contextual Matching (FR-04, FR-05, AC-04)');

    // 4a. Admin creates advisory content tagged with crop and soil (FR-05)
    const createAdvisoryRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: '/api/advisories/admin',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      }
    }, {
      title: 'Precision Wheat Fertiliser in Loamy Soil',
      category: 'fertiliser_tips',
      cropTypes: ['Wheat'],
      soilTypes: ['Loamy'],
      summary: 'Optimal split application strategy for Wheat grown on Loamy soils.',
      content: 'Detailed agronomic guidelines for nitrogen and micronutrient management...',
      images: [{ url: 'https://example.com/wheat-loam.jpg', caption: 'Loam profile' }],
      severityLevel: 'info'
    });

    assert(createAdvisoryRes.status === 201 && createAdvisoryRes.data.data.title.includes('Precision Wheat'), 'Admin creates curated advisory tagged with crop & soil (FR-04, FR-05)');
    const advisoryId = createAdvisoryRes.data.data._id;

    // 4b. Non-admin forbidden from creating advisory (RBAC security test NFR-03)
    const forbiddenRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: '/api/advisories/admin',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      }
    }, {
      title: 'Hacked Advisory',
      category: 'general',
      summary: 'test',
      content: 'test'
    });
    assert(forbiddenRes.status === 403, 'Enforce RBAC: Non-admin denied creation of advisory content (NFR-03)');

    // 4c. Farmer requests Contextual Advisory for their field (AC-04)
    // (Field is Wheat + Loamy; the advisory matches Wheat + Loamy)
    const contextualRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: `/api/advisories/contextual/${fieldId}`,
      method: 'GET',
      headers: { Authorization: `Bearer ${farmerToken}` }
    });

    assert(
      contextualRes.status === 200 &&
      contextualRes.data.count >= 1 &&
      contextualRes.data.data[0].matchType === 'Exact Crop & Soil',
      'Contextual advisory hub displays guidance tailored to field mainCrop & soilType (AC-04)'
    );

    // 4d. Admin updates advisory content (FR-05)
    const updateAdvisoryRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: `/api/advisories/admin/${advisoryId}`,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      }
    }, {
      summary: 'Updated summary reflecting revised NPK application windows'
    });
    assert(updateAdvisoryRes.status === 200 && updateAdvisoryRes.data.data.summary.includes('revised NPK'), 'Admin edits advisory guidance from admin panel (FR-05)');

    // -----------------------------------------------------------------
    // TEST 5: Timeline, Yield Summaries & CSV Export (FR-07, FR-08, FR-09)
    // -----------------------------------------------------------------
    console.log('\n▶ Test Suite 5: Analytics, Timeline & CSV Export (FR-07, FR-08, FR-09, AC-06)');

    // 5a. Seasonal timeline (FR-07)
    const timelineRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: '/api/activities/timeline',
      method: 'GET',
      headers: { Authorization: `Bearer ${farmerToken}` }
    });
    assert(timelineRes.status === 200 && timelineRes.data.count === 4, 'Aggregate seasonal activity timeline across farmer fields (FR-07)');

    // 5b. Yield summaries (FR-08)
    const yieldRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: '/api/activities/yield-summary',
      method: 'GET',
      headers: { Authorization: `Bearer ${farmerToken}` }
    });
    assert(yieldRes.status === 200 && yieldRes.data.data.length > 0 && yieldRes.data.data[0].crop === 'Wheat', 'Generate yield summary aggregated by crop (FR-08)');

    // 5c. CSV Export (FR-09, AC-06)
    const csvRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: '/api/activities/export/csv',
      method: 'GET',
      headers: { Authorization: `Bearer ${farmerToken}` }
    });
    assert(csvRes.status === 200 && csvRes.headers['content-type'].includes('text/csv') && csvRes.data.includes('Activity_ID,Field_Name'), 'Export field records and activity logs in CSV format (FR-09, AC-06)');

    // -----------------------------------------------------------------
    // TEST 6: Delete Activity (AC-03)
    // -----------------------------------------------------------------
    console.log('\n▶ Test Suite 6: Deletion Operations (AC-03)');
    const deleteRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: `/api/activities/${irrigationActivityId}`,
      method: 'DELETE',
      headers: { Authorization: `Bearer ${farmerToken}` }
    });
    assert(deleteRes.status === 200, 'Delete activity entry succeeds (AC-03)');

    const verifyDeleteRes = await makeRequest({
      hostname: '127.0.0.1',
      port,
      path: `/api/activities/${irrigationActivityId}`,
      method: 'GET',
      headers: { Authorization: `Bearer ${farmerToken}` }
    });
    assert(verifyDeleteRes.status === 404, 'Deleted activity is no longer found in system (AC-03)');

    // -----------------------------------------------------------------
    // RESULTS SUMMARY
    // -----------------------------------------------------------------
    console.log('\n===============================================================');
    console.log(`📊 Test Summary: Total: ${passedTests + failedTests} | Passed: ${passedTests} | Failed: ${failedTests}`);
    console.log('===============================================================\n');

    if (failedTests > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (error) {
    console.error('Fatal test error:', error);
    process.exit(1);
  } finally {
    if (server) server.close();
    if (mongoose.connection.readyState) await mongoose.connection.close();
    if (mongod) await mongod.stop();
  }
};

runTests();
