import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { KG_PER_UNIT, convertToKg } from '../src/utils/yield.js';
import Field from '../src/models/Field.js';
import Activity from '../src/models/Activity.js';

describe('Yield Unit Normalization & Aggregation (FR-08)', () => {
  test('convertToKg converts kg, quintals, tonnes, bags, and defaults missing unit to kg', () => {
    assert.strictEqual(KG_PER_UNIT.bags, 50);
    assert.strictEqual(convertToKg(250, 'kg'), 250);
    assert.strictEqual(convertToKg(3, 'quintals'), 300);
    assert.strictEqual(convertToKg(2, 'tonnes'), 2000);
    assert.strictEqual(convertToKg(4, 'bags'), 200);
    assert.strictEqual(convertToKg(125, undefined), 125);
  });

  describe('GET /api/v1/activities/yield-summary', () => {
    let mongod;
    let farmerAToken;
    let farmerAUserId;
    let farmerAFarmId;
    let farmerBToken;

    before(async () => {
      mongod = await MongoMemoryServer.create({
        instance: { launchTimeout: 60000 },
        binary: { checkMD5: false },
      });
      await mongoose.connect(mongod.getUri());

      const resA = await request(app).post('/api/v1/auth/signup').send({
        name: 'Yield Farmer A',
        email: 'yield.a@agrove.org',
        password: 'Password123!',
      });
      farmerAToken = resA.body.data.token;
      farmerAUserId = resA.body.data.user.id;
      farmerAFarmId = resA.body.data.farm._id;

      const resB = await request(app).post('/api/v1/auth/signup').send({
        name: 'Yield Farmer B',
        email: 'yield.b@agrove.org',
        password: 'Password123!',
      });
      farmerBToken = resB.body.data.token;

      const field1 = await request(app)
        .post('/api/v1/fields')
        .set('Authorization', `Bearer ${farmerAToken}`)
        .send({
          name: 'Wheat North',
          farm: farmerAFarmId,
          area: 2.0,
          mainCrop: 'Wheat',
          soilType: 'Loamy',
        });
      const f1Id = field1.body.data.field._id;

      const field2 = await request(app)
        .post('/api/v1/fields')
        .set('Authorization', `Bearer ${farmerAToken}`)
        .send({
          name: 'Rice South',
          farm: farmerAFarmId,
          area: 4.0,
          mainCrop: 'Rice',
          soilType: 'Clay',
        });
      const f2Id = field2.body.data.field._id;

      // Two harvests on the SAME 2.0 ha field: 2 tonnes (2000 kg) + 300 kg = 2300 kg
      // Area must count once (2.0 ha) -> 1150 kg/ha
      await request(app)
        .post(`/api/v1/fields/${f1Id}/activities`)
        .set('Authorization', `Bearer ${farmerAToken}`)
        .send({
          activityType: 'harvest',
          date: '2026-09-10',
          details: { yieldQuantity: 2, yieldUnit: 'tonnes' },
        });

      await request(app)
        .post(`/api/v1/fields/${f1Id}/activities`)
        .set('Authorization', `Bearer ${farmerAToken}`)
        .send({
          activityType: 'harvest',
          date: '2026-09-20',
          details: { yieldQuantity: 300, yieldUnit: 'kg' },
        });

      // Second crop with quintals & bags & missing unit:
      // 10 quintals (1000 kg) + 4 bags (200 kg) + 100 (missing unit -> 100 kg) = 1300 kg on 4.0 ha
      await request(app)
        .post(`/api/v1/fields/${f2Id}/activities`)
        .set('Authorization', `Bearer ${farmerAToken}`)
        .send({
          activityType: 'harvest',
          date: '2026-10-05',
          details: { yieldQuantity: 10, yieldUnit: 'quintals' },
        });

      await request(app)
        .post(`/api/v1/fields/${f2Id}/activities`)
        .set('Authorization', `Bearer ${farmerAToken}`)
        .send({
          activityType: 'harvest',
          date: '2026-10-10',
          details: { yieldQuantity: 4, yieldUnit: 'bags' },
        });

      // Direct DB insert with missing yieldUnit to test default kg fallback
      await Activity.create({
        fieldId: f2Id,
        userId: farmerAUserId,
        activityType: 'harvest',
        date: new Date('2026-10-12T00:00:00Z'),
        details: { yieldQuantity: 100, yieldUnit: undefined },
      });

      // Zero-area edge case directly via model
      const zeroField = await Field.create({
        name: 'Zero Area Edge',
        farm: farmerAFarmId,
        owner: farmerAUserId,
        area: 0.01,
        mainCrop: 'Millet',
        soilType: 'Sandy',
      });
      // Force area: 0 directly in DB to verify zero-area divide-by-zero guard
      await Field.updateOne({ _id: zeroField._id }, { $set: { area: 0 } });
      await Activity.create({
        fieldId: zeroField._id,
        userId: farmerAUserId,
        activityType: 'harvest',
        date: new Date('2026-08-01T00:00:00Z'),
        details: { yieldQuantity: 50, yieldUnit: 'kg' },
      });

      // Farmer B harvest (must stay isolated)
      const fieldB = await request(app)
        .post('/api/v1/fields')
        .set('Authorization', `Bearer ${farmerBToken}`)
        .send({
          name: 'B Field',
          farm: resB.body.data.farm._id,
          area: 5.0,
          mainCrop: 'Maize',
          soilType: 'Red Soil',
        });

      await request(app)
        .post(`/api/v1/fields/${fieldB.body.data.field._id}/activities`)
        .set('Authorization', `Bearer ${farmerBToken}`)
        .send({
          activityType: 'harvest',
          date: '2026-09-15',
          details: { yieldQuantity: 99, yieldUnit: 'tonnes' },
        });
    });

    after(async () => {
      await mongoose.connection.close();
      if (mongod) await mongod.stop();
    });

    test('computes unit-normalized totals, deduplicates repeated field areas, and guards zero area', async () => {
      const res = await request(app)
        .get('/api/v1/activities/yield-summary?from=2026-09-01&to=2026-10-31')
        .set('Authorization', `Bearer ${farmerAToken}`);

      assert.strictEqual(res.status, 200);
      const { totals, groups } = res.body.data;
      // 2300 (Wheat) + 1300 (Rice) = 3600 kg across 6.0 ha (not 12 ha)
      assert.strictEqual(totals.totalYieldKg, 3600);
      assert.strictEqual(totals.harvestCount, 5);
      assert.strictEqual(totals.harvestedAreaHa, 6);
      assert.strictEqual(totals.avgYieldPerHaKg, 600);
      assert.strictEqual(totals.topCrop, 'Wheat');

      assert.strictEqual(groups.length, 2);
      assert.strictEqual(groups[0].crop, 'Wheat');
      assert.strictEqual(groups[0].totalYieldKg, 2300);
      assert.strictEqual(groups[0].areaHa, 2);
      assert.strictEqual(groups[0].yieldPerHaKg, 1150);

      assert.strictEqual(groups[1].crop, 'Rice');
      assert.strictEqual(groups[1].totalYieldKg, 1300);
      assert.strictEqual(groups[1].areaHa, 4);
      assert.strictEqual(groups[1].yieldPerHaKg, 325);

      // Zero-area field in August must produce yieldPerHaKg: 0 instead of Infinity/error
      const zeroRes = await request(app)
        .get('/api/v1/activities/yield-summary?from=2026-08-01&to=2026-08-31&groupBy=field')
        .set('Authorization', `Bearer ${farmerAToken}`);
      assert.strictEqual(zeroRes.status, 200);
      assert.strictEqual(zeroRes.body.data.totals.totalYieldKg, 50);
      assert.strictEqual(zeroRes.body.data.totals.avgYieldPerHaKg, 0);
      assert.strictEqual(zeroRes.body.data.groups[0].yieldPerHaKg, 0);
    });

    test('supports groupBy=field, date filtering, invalid query rejection, and tenant isolation', async () => {
      const resField = await request(app)
        .get('/api/v1/activities/yield-summary?groupBy=field&from=2026-09-01&to=2026-09-30')
        .set('Authorization', `Bearer ${farmerAToken}`);

      assert.strictEqual(resField.status, 200);
      assert.strictEqual(resField.body.data.groups.length, 1);
      assert.strictEqual(resField.body.data.groups[0].fieldName, 'Wheat North');
      assert.strictEqual(resField.body.data.groups[0].totalYieldKg, 2300);

      // Tenant isolation: Farmer B only sees Maize (99,000 kg)
      const resB = await request(app)
        .get('/api/v1/activities/yield-summary')
        .set('Authorization', `Bearer ${farmerBToken}`);
      assert.strictEqual(resB.status, 200);
      assert.strictEqual(resB.body.data.totals.totalYieldKg, 99000);
      assert.strictEqual(resB.body.data.groups.length, 1);

      // Invalid groupBy rejected
      const badRes = await request(app)
        .get('/api/v1/activities/yield-summary?groupBy=invalid')
        .set('Authorization', `Bearer ${farmerAToken}`);
      assert.strictEqual(badRes.status, 422);
    });
  });
});
