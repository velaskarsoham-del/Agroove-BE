import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { autoSeedIfEmpty } from '../src/seeds/autoSeed.js';
import Advisory from '../src/models/Advisory.js';
import Field from '../src/models/Field.js';
import Farm from '../src/models/Farm.js';
import Activity from '../src/models/Activity.js';
import User from '../src/models/User.js';
import { clearWeatherCache } from '../src/services/weatherService.js';

describe('RBAC Role-Matrix & Security Hardening Tests (Section 4 & Section 6)', () => {
  let mongod;
  let originalFetch;
  let farmerToken;
  let farmer2Token;
  let advisorToken;
  let adminToken;

  let farmerUser;
  let farmer2User;
  let advisorUser;
  let adminUser;

  let farmerFarm;
  let farmerField;
  let farmerActivity;
  let farmer2Farm;
  let farmer2Field;
  let advisorOwnAdvisory;
  let adminOwnAdvisory;
  let draftAdvisory;

  const loginAs = async (email, password) => {
    const res = await request(app).post('/api/v1/auth/login').send({ email, password });
    assert.strictEqual(res.status, 200, `Login failed for ${email}`);
    return res.body.data;
  };

  before(async () => {
    originalFetch = globalThis.fetch;
    clearWeatherCache();
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({
        current: {
          temperature_2m: 28,
          relative_humidity_2m: 52,
          precipitation: 0,
          weather_code: 1,
          wind_speed_10m: 10,
        },
        daily: {
          time: ['2026-12-02'],
          weather_code: [0],
          temperature_2m_max: [31],
          temperature_2m_min: [17],
          precipitation_sum: [0],
        },
      }),
    });
    mongod = await MongoMemoryServer.create({
      instance: { launchTimeout: 60000 },
      binary: { checkMD5: false },
    });
    await mongoose.connect(mongod.getUri());
    await autoSeedIfEmpty();

    const f1 = await loginAs('ramesh.farmer@agrove.org', 'Password123!');
    const f2 = await loginAs('priya.farmer@agrove.org', 'Password123!');
    const adv = await loginAs('sunita.advisor@agrove.org', 'Password123!');
    const adm = await loginAs('admin@agrove.org', 'AdminPassword123!');

    farmerToken = f1.token;
    farmerUser = f1.user;
    farmer2Token = f2.token;
    farmer2User = f2.user;
    advisorToken = adv.token;
    advisorUser = adv.user;
    adminToken = adm.token;
    adminUser = adm.user;

    farmerFarm = await Farm.findOne({ owner: farmerUser.id });
    farmerField = await Field.findOne({ owner: farmerUser.id });
    farmerActivity = await Activity.findOne({ userId: farmerUser.id });

    farmer2Farm = await Farm.findOne({ owner: farmer2User.id });
    farmer2Field = await Field.findOne({ owner: farmer2User.id });

    advisorOwnAdvisory = await Advisory.findOne({ authorId: advisorUser.id });
    adminOwnAdvisory = await Advisory.findOne({ authorId: adminUser.id });
    draftAdvisory = await Advisory.create({
      title: 'Draft Agronomy Guidance',
      category: 'general',
      cropTypes: ['wheat'],
      soilTypes: ['loamy'],
      summary: 'Internal draft waiting for review.',
      content: 'Detailed draft guidance content.',
      authorId: advisorUser.id,
      isPublished: false,
    });
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    clearWeatherCache();
    await mongoose.connection.close();
    if (mongod) await mongod.stop();
  });

  test('Table-driven role matrix matches Section 4.3 for every endpoint group', async () => {
    // Create disposable targets for destructive checks at the end of each row
    const disposableField = await Field.create({
      name: 'Matrix Temp Field',
      farm: farmerFarm._id,
      owner: farmerUser.id,
      area: 1.5,
      mainCrop: 'Wheat',
      soilType: 'Loamy',
    });

    const disposableFarm = await Farm.create({
      name: 'Matrix Temp Farm',
      owner: farmerUser.id,
    });

    const disposableActivity = await Activity.create({
      fieldId: farmerField._id,
      userId: farmerUser.id,
      activityType: 'irrigation',
      date: new Date('2026-09-20'),
      notes: 'Matrix test activity',
    });

    const disposableAdminAdv = await Advisory.create({
      title: 'Matrix Disposable Advisory',
      category: 'general',
      summary: 'To be deleted by admin',
      content: 'Content body',
      authorId: advisorUser.id,
      isPublished: false,
    });

    const rows = [
      {
        name: 'GET /auth/me',
        method: 'get',
        path: '/api/v1/auth/me',
        expected: { none: 401, farmer: 200, advisor: 200, admin: 200 },
      },
      {
        name: 'PUT /auth/me',
        method: 'put',
        path: '/api/v1/auth/me',
        body: { phone: '+91 90000 00001' },
        expected: { none: 401, farmer: 200, advisor: 200, admin: 200 },
      },
      {
        name: 'GET /farms',
        method: 'get',
        path: '/api/v1/farms',
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'GET /farms/:id (own farmer vs admin vs advisor)',
        method: 'get',
        path: `/api/v1/farms/${farmerFarm._id}`,
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'POST /farms',
        method: 'post',
        path: '/api/v1/farms',
        body: { name: 'Ramesh Extra Farm' },
        expected: { none: 401, farmer: 201, advisor: 403, admin: 403 },
      },
      {
        name: 'PUT /farms/:id',
        method: 'put',
        path: `/api/v1/farms/${farmerFarm._id}`,
        body: { description: 'Updated farm note' },
        expected: { none: 401, farmer: 200, advisor: 403, admin: 403 },
      },
      {
        name: 'PATCH /farms/:id',
        method: 'patch',
        path: `/api/v1/farms/${farmerFarm._id}`,
        body: { description: 'Patched farm note' },
        expected: { none: 401, farmer: 200, advisor: 403, admin: 403 },
      },
      {
        name: 'DELETE /farms/:id',
        method: 'delete',
        path: `/api/v1/farms/${disposableFarm._id}`,
        expected: { none: 401, advisor: 403, admin: 403, farmer: 200 },
      },
      {
        name: 'GET /fields',
        method: 'get',
        path: '/api/v1/fields',
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'GET /fields/:id',
        method: 'get',
        path: `/api/v1/fields/${farmerField._id}`,
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'POST /fields',
        method: 'post',
        path: '/api/v1/fields',
        body: {
          name: `Matrix Field ${Date.now()}`,
          farm: farmerFarm._id,
          area: 2.0,
          mainCrop: 'Wheat',
          soilType: 'Loamy',
        },
        expected: { none: 401, farmer: 201, advisor: 403, admin: 403 },
      },
      {
        name: 'PUT /fields/:id',
        method: 'put',
        path: `/api/v1/fields/${disposableField._id}`,
        body: { notes: 'Updated notes' },
        expected: { none: 401, farmer: 200, advisor: 403, admin: 403 },
      },
      {
        name: 'PATCH /fields/:id',
        method: 'patch',
        path: `/api/v1/fields/${disposableField._id}`,
        body: { notes: 'Patched notes' },
        expected: { none: 401, farmer: 200, advisor: 403, admin: 403 },
      },
      {
        name: 'DELETE /fields/:id',
        method: 'delete',
        path: `/api/v1/fields/${disposableField._id}`,
        expected: { none: 401, advisor: 403, admin: 403, farmer: 200 },
      },
      {
        name: 'GET /activities',
        method: 'get',
        path: '/api/v1/activities',
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'GET /activities/:id',
        method: 'get',
        path: `/api/v1/activities/${farmerActivity._id}`,
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'POST /fields/:fieldId/activities',
        method: 'post',
        path: `/api/v1/fields/${farmerField._id}/activities`,
        body: { activityType: 'irrigation', date: '2026-09-21', notes: 'Matrix spray' },
        expected: { none: 401, farmer: 201, advisor: 403, admin: 403 },
      },
      {
        name: 'PUT /activities/:id',
        method: 'put',
        path: `/api/v1/activities/${disposableActivity._id}`,
        body: { notes: 'Updated matrix activity' },
        expected: { none: 401, farmer: 200, advisor: 403, admin: 403 },
      },
      {
        name: 'DELETE /activities/:id',
        method: 'delete',
        path: `/api/v1/activities/${disposableActivity._id}`,
        expected: { none: 401, advisor: 403, admin: 403, farmer: 200 },
      },
      {
        name: 'GET /activities/timeline',
        method: 'get',
        path: '/api/v1/activities/timeline',
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'GET /activities/yield-summary',
        method: 'get',
        path: '/api/v1/activities/yield-summary',
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'GET /activities/export/csv',
        method: 'get',
        path: '/api/v1/activities/export/csv',
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'GET /fields/export/csv',
        method: 'get',
        path: '/api/v1/fields/export/csv',
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'GET /weather?farmId=',
        method: 'get',
        path: `/api/v1/weather?farmId=${farmerFarm._id}`,
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'GET /advisories',
        method: 'get',
        path: '/api/v1/advisories',
        expected: { none: 401, farmer: 200, advisor: 200, admin: 200 },
      },
      {
        name: 'GET /advisories/contextual/:fieldId',
        method: 'get',
        path: `/api/v1/advisories/contextual/${farmerField._id}`,
        expected: { none: 401, farmer: 200, advisor: 403, admin: 200 },
      },
      {
        name: 'GET /advisories/admin',
        method: 'get',
        path: '/api/v1/advisories/admin',
        expected: { none: 401, farmer: 403, advisor: 200, admin: 200 },
      },
      {
        name: 'GET /advisories/admin/:id',
        method: 'get',
        path: `/api/v1/advisories/admin/${draftAdvisory._id}`,
        expected: { none: 401, farmer: 403, advisor: 200, admin: 200 },
      },
      {
        name: 'GET /advisories/admin/metrics',
        method: 'get',
        path: '/api/v1/advisories/admin/metrics',
        expected: { none: 401, farmer: 403, advisor: 200, admin: 200 },
      },
      {
        name: 'POST /advisories/admin',
        method: 'post',
        path: '/api/v1/advisories/admin',
        body: {
          title: 'Matrix Advisory Entry',
          category: 'crop_care',
          summary: 'Short advisory summary',
          content: 'Full advisory details',
          isPublished: true,
        },
        expected: { none: 401, farmer: 403, advisor: 201, admin: 201 },
      },
      {
        name: 'PUT /advisories/admin/:id (advisor own)',
        method: 'put',
        path: `/api/v1/advisories/admin/${draftAdvisory._id}`,
        body: { summary: 'Updated by advisor own' },
        expected: { none: 401, farmer: 403, advisor: 200, admin: 200 },
      },
      {
        name: 'PUT /advisories/admin/:id (advisor on admin-owned advisory -> 403)',
        method: 'put',
        path: `/api/v1/advisories/admin/${adminOwnAdvisory._id}`,
        body: { summary: 'Attempted foreign edit' },
        expected: { none: 401, farmer: 403, advisor: 403, admin: 200 },
      },
      {
        name: 'PATCH /advisories/admin/:id/publish',
        method: 'patch',
        path: `/api/v1/advisories/admin/${draftAdvisory._id}/publish`,
        body: { isPublished: true },
        expected: { none: 401, farmer: 403, advisor: 403, admin: 200 },
      },
      {
        name: 'DELETE /advisories/admin/:id',
        method: 'delete',
        path: `/api/v1/advisories/admin/${disposableAdminAdv._id}`,
        expected: { none: 401, farmer: 403, advisor: 403, admin: 200 },
      },
      {
        name: 'GET /users',
        method: 'get',
        path: '/api/v1/users',
        expected: { none: 401, farmer: 403, advisor: 403, admin: 200 },
      },
      {
        name: 'PATCH /users/:id/role',
        method: 'patch',
        path: `/api/v1/users/${farmer2User.id}/role`,
        body: { role: 'farmer' },
        expected: { none: 401, farmer: 403, advisor: 403, admin: 200 },
      },
    ];

    const tokens = {
      none: null,
      farmer: farmerToken,
      advisor: advisorToken,
      admin: adminToken,
    };

    for (const row of rows) {
      for (const [caller, expectedStatus] of Object.entries(row.expected)) {
        const req = request(app)[row.method](row.path);
        if (tokens[caller]) {
          req.set('Authorization', `Bearer ${tokens[caller]}`);
        }
        if (row.body) {
          req.send(row.body);
        }
        const res = await req;
        assert.strictEqual(
          res.status,
          expectedStatus,
          `${row.name} as ${caller}: expected ${expectedStatus}, got ${res.status} (${res.body?.message})`
        );
      }
    }
  });

  test('Tenant isolation: Farmer 1 sees only own rows and gets 403 on Farmer 2 resources; Admin sees all rows', async () => {
    const f1Fields = await request(app)
      .get('/api/v1/fields')
      .set('Authorization', `Bearer ${farmerToken}`);
    assert.strictEqual(f1Fields.status, 200);
    assert.ok(f1Fields.body.data.every((f) => f.owner.toString() === farmerUser.id));

    const f1OnF2Field = await request(app)
      .get(`/api/v1/fields/${farmer2Field._id}`)
      .set('Authorization', `Bearer ${farmerToken}`);
    assert.strictEqual(f1OnF2Field.status, 403);

    const f1OnF2Farm = await request(app)
      .put(`/api/v1/farms/${farmer2Farm._id}`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ name: 'Hijack Attempt' });
    assert.strictEqual(f1OnF2Farm.status, 403);

    const adminFields = await request(app)
      .get('/api/v1/fields')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(adminFields.status, 200);
    const owners = new Set(adminFields.body.data.map((f) => String(f.owner)));
    assert.ok(owners.has(farmerUser.id) && owners.has(farmer2User.id));
  });

  test('Signup ignores role="advisor" and role="admin"; profile update ignores role escalation', async () => {
    const resAdv = await request(app).post('/api/v1/auth/signup').send({
      name: 'Attempt Advisor',
      email: 'attempt.advisor@agrove.org',
      password: 'Password123!',
      role: 'advisor',
    });
    assert.strictEqual(resAdv.status, 201);
    assert.strictEqual(resAdv.body.data.user.role, 'farmer');

    const resAdm = await request(app).post('/api/v1/auth/signup').send({
      name: 'Attempt Admin',
      email: 'attempt.admin@agrove.org',
      password: 'Password123!',
      role: 'admin',
    });
    assert.strictEqual(resAdm.status, 201);
    assert.strictEqual(resAdm.body.data.user.role, 'farmer');

    const profileRes = await request(app)
      .put('/api/v1/auth/me')
      .set('Authorization', `Bearer ${resAdv.body.data.token}`)
      .send({ name: 'Updated Farmer Name', role: 'admin' });
    assert.strictEqual(profileRes.status, 200);
    assert.strictEqual(profileRes.body.data.user.role, 'farmer');
  });

  test('Advisor advisory creation forces draft and editing published own advisory reverts to draft', async () => {
    const createRes = await request(app)
      .post('/api/v1/advisories/admin')
      .set('Authorization', `Bearer ${advisorToken}`)
      .send({
        title: 'Advisor Draft Rule Check',
        category: 'crop_care',
        summary: 'Must start unpublished even if isPublished=true passed.',
        content: 'Detailed guidance.',
        isPublished: true,
      });
    assert.strictEqual(createRes.status, 201);
    assert.strictEqual(createRes.body.data.isPublished, false);

    // Farmer cannot fetch unpublished advisory by ID
    const farmerFetch = await request(app)
      .get(`/api/v1/advisories/${createRes.body.data._id}`)
      .set('Authorization', `Bearer ${farmerToken}`);
    assert.strictEqual(farmerFetch.status, 404);

    // Admin publishes advisor's advisory
    const pubRes = await request(app)
      .patch(`/api/v1/advisories/admin/${advisorOwnAdvisory._id}/publish`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isPublished: true });
    assert.strictEqual(pubRes.status, 200);
    assert.strictEqual(pubRes.body.data.isPublished, true);

    // Advisor edits published own advisory -> reverts to draft
    const editRes = await request(app)
      .put(`/api/v1/advisories/admin/${advisorOwnAdvisory._id}`)
      .set('Authorization', `Bearer ${advisorToken}`)
      .send({ summary: 'Edited published advisory requires re-approval' });
    assert.strictEqual(editRes.status, 200);
    assert.strictEqual(editRes.body.data.isPublished, false);
    assert.strictEqual(editRes.body.revertedToDraft, true);
    assert.match(editRes.body.message, /reverted to draft/i);
  });

  test('Role management: admin promotes farmer -> advisor, change takes effect immediately, self-change & invalid role blocked', async () => {
    const promoSignup = await request(app).post('/api/v1/auth/signup').send({
      name: 'Promoted User',
      email: 'promote.me@agrove.org',
      password: 'Password123!',
    });
    const userId = promoSignup.body.data.user.id;
    const userToken = promoSignup.body.data.token;

    // Confirm user currently has farmer access
    const beforeFields = await request(app)
      .get('/api/v1/fields')
      .set('Authorization', `Bearer ${userToken}`);
    assert.strictEqual(beforeFields.status, 200);

    // Admin cannot change own role
    const selfChange = await request(app)
      .patch(`/api/v1/users/${adminUser.id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'farmer' });
    assert.strictEqual(selfChange.status, 400);

    // Invalid role value rejected
    const badRole = await request(app)
      .patch(`/api/v1/users/${userId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'admin' });
    assert.strictEqual(badRole.status, 422);

    // List users never exposes password hash
    const listRes = await request(app)
      .get('/api/v1/users?q=promote.me')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.body.data.length, 1);
    assert.strictEqual(listRes.body.data[0].password, undefined);

    // Promote farmer -> advisor
    const promoteRes = await request(app)
      .patch(`/api/v1/users/${userId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'advisor' });
    assert.strictEqual(promoteRes.status, 200);
    assert.strictEqual(promoteRes.body.data.user.role, 'advisor');

    // Immediate enforcement on next request with the SAME token!
    const afterFields = await request(app)
      .get('/api/v1/fields')
      .set('Authorization', `Bearer ${userToken}`);
    assert.strictEqual(afterFields.status, 403);

    const afterAdminAdv = await request(app)
      .get('/api/v1/advisories/admin')
      .set('Authorization', `Bearer ${userToken}`);
    assert.strictEqual(afterAdminAdv.status, 200);

    // Clean up test user
    await User.deleteOne({ _id: userId });
  });
});
