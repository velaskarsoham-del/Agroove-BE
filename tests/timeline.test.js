import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import Activity from '../src/models/Activity.js';

describe('Seasonal Activity Timeline API (FR-07)', () => {
  let mongod;
  let farmerAToken;
  let farmerAId;
  let farmerBToken;
  let field1Id;
  let field2Id;

  before(async () => {
    mongod = await MongoMemoryServer.create({
      instance: { launchTimeout: 60000 },
      binary: { checkMD5: false },
    });
    await mongoose.connect(mongod.getUri());
    await Activity.syncIndexes();

    const resA = await request(app).post('/api/v1/auth/signup').send({
      name: 'Timeline Farmer A',
      email: 'timeline.a@agrove.org',
      password: 'Password123!',
    });
    farmerAToken = resA.body.data.token;
    farmerAId = resA.body.data.user.id;
    const farmAId = resA.body.data.farm._id;

    const resB = await request(app).post('/api/v1/auth/signup').send({
      name: 'Timeline Farmer B',
      email: 'timeline.b@agrove.org',
      password: 'Password123!',
    });
    farmerBToken = resB.body.data.token;

    const f1 = await request(app)
      .post('/api/v1/fields')
      .set('Authorization', `Bearer ${farmerAToken}`)
      .send({
        name: 'Timeline Plot 1',
        farm: farmAId,
        area: 2.0,
        mainCrop: 'Wheat',
        soilType: 'Loamy',
      });
    field1Id = f1.body.data.field._id;

    const f2 = await request(app)
      .post('/api/v1/fields')
      .set('Authorization', `Bearer ${farmerAToken}`)
      .send({
        name: 'Timeline Plot 2',
        farm: farmAId,
        area: 3.0,
        mainCrop: 'Rice',
        soilType: 'Clay',
      });
    field2Id = f2.body.data.field._id;

    const fB = await request(app)
      .post('/api/v1/fields')
      .set('Authorization', `Bearer ${farmerBToken}`)
      .send({
        name: 'Foreign Plot B',
        farm: resB.body.data.farm._id,
        area: 4.0,
        mainCrop: 'Soybean',
        soilType: 'Black Soil',
      });

    // Seed activities spanning Rabi 2025-26 (Nov 2025 - Mar 2026) and Kharif 2026 (Jun - Oct 2026)
    const docs = [
      { fieldId: field1Id, userId: farmerAId, activityType: 'sowing', date: '2025-11-15', notes: 'Rabi start sowing' },
      { fieldId: field1Id, userId: farmerAId, activityType: 'irrigation', date: '2026-01-10', notes: 'Rabi Jan irrigation' },
      { fieldId: field1Id, userId: farmerAId, activityType: 'harvest', date: '2026-03-20', notes: 'Rabi harvest', details: { yieldQuantity: 4, yieldUnit: 'tonnes' } },
      { fieldId: field2Id, userId: farmerAId, activityType: 'sowing', date: '2026-06-25', notes: 'Kharif paddy sowing' },
      { fieldId: field2Id, userId: farmerAId, activityType: 'pesticide', date: '2026-08-05', notes: 'Kharif pest control' },
      { fieldId: field2Id, userId: farmerAId, activityType: 'fertiliser', date: '2026-09-01', notes: 'Kharif fertiliser' },
      { fieldId: field2Id, userId: farmerAId, activityType: 'harvest', date: '2026-10-18', notes: 'Kharif harvest', details: { yieldQuantity: 30, yieldUnit: 'quintals' } },
      { fieldId: fB.body.data.field._id, userId: resB.body.data.user.id, activityType: 'sowing', date: '2026-07-01', notes: 'Foreign farmer record' },
    ];
    await Activity.insertMany(docs);
  });

  after(async () => {
    await mongoose.connection.close();
    if (mongod) await mongod.stop();
  });

  test('filters by fieldId, multi-type, season/date range, and order', async () => {
    // Rabi 2025-26 spans Nov 2025 through Mar 2026
    const rabiRes = await request(app)
      .get('/api/v1/activities/timeline?from=2025-11-01&to=2026-03-31&order=asc')
      .set('Authorization', `Bearer ${farmerAToken}`);

    assert.strictEqual(rabiRes.status, 200);
    assert.strictEqual(rabiRes.body.data.length, 3);
    assert.strictEqual(rabiRes.body.data[0].notes, 'Rabi start sowing');
    assert.strictEqual(rabiRes.body.data[2].notes, 'Rabi harvest');

    // Combined fieldId + multi-type filter
    const comboRes = await request(app)
      .get(`/api/v1/activities/timeline?fieldId=${field2Id}&type=sowing,harvest&order=desc`)
      .set('Authorization', `Bearer ${farmerAToken}`);

    assert.strictEqual(comboRes.status, 200);
    assert.strictEqual(comboRes.body.data.length, 2);
    assert.strictEqual(comboRes.body.data[0].activityType, 'harvest');
    assert.strictEqual(comboRes.body.data[1].activityType, 'sowing');
    assert.strictEqual(comboRes.body.pagination.total, 2);
  });

  test('paginates cleanly, enforces tenant isolation, and validates invalid params', async () => {
    const p1 = await request(app)
      .get('/api/v1/activities/timeline?page=1&limit=3')
      .set('Authorization', `Bearer ${farmerAToken}`);
    assert.strictEqual(p1.status, 200);
    assert.strictEqual(p1.body.data.length, 3);
    assert.strictEqual(p1.body.pagination.total, 7);
    assert.strictEqual(p1.body.pagination.pages, 3);

    const p3 = await request(app)
      .get('/api/v1/activities/timeline?page=3&limit=3')
      .set('Authorization', `Bearer ${farmerAToken}`);
    assert.strictEqual(p3.status, 200);
    assert.strictEqual(p3.body.data.length, 1);

    // Tenant isolation: never sees Farmer B
    const allA = await request(app)
      .get('/api/v1/activities/timeline?limit=50')
      .set('Authorization', `Bearer ${farmerAToken}`);
    assert.ok(allA.body.data.every((a) => a.notes !== 'Foreign farmer record'));

    // Invalid params -> 422
    const badType = await request(app)
      .get('/api/v1/activities/timeline?type=sowing,unknown_type')
      .set('Authorization', `Bearer ${farmerAToken}`);
    assert.strictEqual(badType.status, 422);

    const badRange = await request(app)
      .get('/api/v1/activities/timeline?from=2026-10-01&to=2026-09-01')
      .set('Authorization', `Bearer ${farmerAToken}`);
    assert.strictEqual(badRange.status, 422);

    const badLimit = await request(app)
      .get('/api/v1/activities/timeline?limit=500')
      .set('Authorization', `Bearer ${farmerAToken}`);
    assert.strictEqual(badLimit.status, 422);
  });

  test('timeline compound query uses IXSCAN (NFR-02)', async () => {
    const explain = await Activity.find({
      userId: new mongoose.Types.ObjectId(farmerAId),
      fieldId: new mongoose.Types.ObjectId(field1Id),
      date: { $gte: new Date('2025-11-01'), $lte: new Date('2026-10-31') },
    })
      .sort({ date: -1 })
      .limit(20)
      .explain('executionStats');

    const plan = explain.queryPlanner.winningPlan;
    const findStage = (node) => {
      if (!node) return null;
      if (node.stage === 'IXSCAN') return node;
      return findStage(node.inputStage);
    };
    const ixScan = findStage(plan);
    assert.ok(ixScan, `Expected IXSCAN in plan, got ${JSON.stringify(plan)}`);
  });
});
