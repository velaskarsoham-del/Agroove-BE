import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { autoSeedIfEmpty } from '../src/seeds/autoSeed.js';

describe('Unified Backend Integration Tests (Auth, Farms, Fields, Activities, Advisories)', () => {
  let mongod;

  before(async () => {
    mongod = await MongoMemoryServer.create({
      instance: { launchTimeout: 60000 },
      binary: { checkMD5: false },
    });
    await mongoose.connect(mongod.getUri());
    await autoSeedIfEmpty();
  });

  after(async () => {
    await mongoose.connection.close();
    if (mongod) await mongod.stop();
  });

  test('AutoSeed + Farmer Login + Fields + Timeline + Yield + Contextual Advisory flow', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ramesh.farmer@agrove.org', password: 'Password123!' });

    assert.strictEqual(loginRes.status, 200);
    assert.ok(loginRes.body.data.token);
    const token = loginRes.body.data.token;

    const fieldsRes = await request(app)
      .get('/api/v1/fields')
      .set('Authorization', `Bearer ${token}`);
    assert.strictEqual(fieldsRes.status, 200);
    assert.ok(fieldsRes.body.data.length >= 4);

    const wheatField = fieldsRes.body.data.find((f) => f.mainCrop === 'Wheat');
    assert.ok(wheatField);

    const timelineRes = await request(app)
      .get('/api/v1/activities/timeline')
      .set('Authorization', `Bearer ${token}`);
    assert.strictEqual(timelineRes.status, 200);
    assert.ok(timelineRes.body.data.length >= 4);

    const yieldRes = await request(app)
      .get('/api/v1/activities/yield-summary')
      .set('Authorization', `Bearer ${token}`);
    assert.strictEqual(yieldRes.status, 200);
    assert.ok(yieldRes.body.data.groups.length >= 1);
    assert.ok(yieldRes.body.data.totals.totalYieldKg > 0);

    const advisoryRes = await request(app)
      .get(`/api/v1/advisories/contextual/${wheatField._id}`)
      .set('Authorization', `Bearer ${token}`);
    assert.strictEqual(advisoryRes.status, 200);
    assert.ok(advisoryRes.body.data.length >= 1);
    assert.strictEqual(advisoryRes.body.data[0].matchType, 'Exact Crop & Soil');
  });

  test('Signup auto-creates default farm, allows creating field, logging harvest, and cascade-deleting field', async () => {
    const signupRes = await request(app)
      .post('/api/v1/auth/signup')
      .send({
        name: 'Kiran Desai',
        email: 'kiran.farmer@agrove.org',
        password: 'Password123!',
      });

    assert.strictEqual(signupRes.status, 201);
    const { token, farm } = signupRes.body.data;
    assert.ok(token);
    assert.ok(farm?._id);

    const createFieldRes = await request(app)
      .post('/api/v1/fields')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Riverbank Plot',
        farm: farm._id,
        area: 3.2,
        mainCrop: 'Wheat',
        soilType: 'Alluvial Soil',
      });
    assert.strictEqual(createFieldRes.status, 201);
    const fieldId = createFieldRes.body.data.field._id;

    const actRes = await request(app)
      .post(`/api/v1/fields/${fieldId}/activities`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        activityType: 'harvest',
        date: '2026-10-05',
        notes: 'First harvest',
        details: { yieldQuantity: 6400, yieldUnit: 'kg' },
      });
    assert.strictEqual(actRes.status, 201);

    const csvRes = await request(app)
      .get('/api/v1/activities/export/csv')
      .set('Authorization', `Bearer ${token}`);
    assert.strictEqual(csvRes.status, 200);
    assert.match(csvRes.text, /Riverbank Plot/);

    const delRes = await request(app)
      .delete(`/api/v1/fields/${fieldId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.strictEqual(delRes.status, 200);

    const remainingActs = await request(app)
      .get('/api/v1/activities')
      .set('Authorization', `Bearer ${token}`);
    assert.strictEqual(remainingActs.status, 200);
    assert.strictEqual(remainingActs.body.data.length, 0);
  });
});
