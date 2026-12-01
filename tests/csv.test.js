import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { UTF8_BOM, escapeCsv, buildCsv } from '../src/utils/csv.js';

describe('CSV Export & Formula Injection Hardening (FR-09)', () => {
  test('escapeCsv wraps quotes, doubles inner quotes, handles null/undefined, and prefixes formula triggers', () => {
    assert.strictEqual(escapeCsv(null), '""');
    assert.strictEqual(escapeCsv(undefined), '""');
    assert.strictEqual(escapeCsv('hello, "world"\nline2'), '"hello, ""world""\nline2"');
    assert.strictEqual(escapeCsv('=cmd|"/C calc"!A0'), '"\'=cmd|""/C calc""!A0"');
    assert.strictEqual(escapeCsv('+1'), '"\'+1"');
    assert.strictEqual(escapeCsv('-1'), '"\'-1"');
    assert.strictEqual(escapeCsv('@SUM(A1)'), '"\'@SUM(A1)"');
    assert.strictEqual(escapeCsv('\t1+1'), '"\'\t1+1"');
    assert.strictEqual(escapeCsv('\r1+1'), '"\'\r1+1"');
  });

  test('buildCsv prepends UTF-8 BOM and outputs header + escaped rows', () => {
    const csv = buildCsv(['Col_A', 'Col_B'], [['Alpha', '=1+1']]);
    assert.ok(csv.startsWith(UTF8_BOM));
    const lines = csv.slice(UTF8_BOM.length).split('\n');
    assert.strictEqual(lines.length, 2);
    assert.strictEqual(lines[0], 'Col_A,Col_B');
    assert.strictEqual(lines[1], '"Alpha","\'=1+1"');
  });

  describe('HTTP CSV endpoints & tenant isolation', () => {
    let mongod;
    let farmerAToken;
    let farmerAFarmId;
    let farmerBToken;

    before(async () => {
      mongod = await MongoMemoryServer.create({
        instance: { launchTimeout: 60000 },
        binary: { checkMD5: false },
      });
      await mongoose.connect(mongod.getUri());

      const resA = await request(app).post('/api/v1/auth/signup').send({
        name: 'Farmer Alpha',
        email: 'alpha.csv@agrove.org',
        password: 'Password123!',
      });
      farmerAToken = resA.body.data.token;
      farmerAFarmId = resA.body.data.farm._id;

      const resB = await request(app).post('/api/v1/auth/signup').send({
        name: 'Farmer Beta',
        email: 'beta.csv@agrove.org',
        password: 'Password123!',
      });
      farmerBToken = resB.body.data.token;
      const farmerBFarmId = resB.body.data.farm._id;

      const fieldA = await request(app)
        .post('/api/v1/fields')
        .set('Authorization', `Bearer ${farmerAToken}`)
        .send({
          name: 'Plot Alpha, "North"',
          farm: farmerAFarmId,
          area: 2.5,
          mainCrop: 'Wheat',
          soilType: 'Loamy',
        });

      await request(app)
        .post(`/api/v1/fields/${fieldA.body.data.field._id}/activities`)
        .set('Authorization', `Bearer ${farmerAToken}`)
        .send({
          activityType: 'harvest',
          date: '2026-10-12',
          notes: '=1+1',
          details: { yieldQuantity: 500, yieldUnit: 'kg' },
        });

      const createdB = await request(app)
        .post('/api/v1/fields')
        .set('Authorization', `Bearer ${farmerBToken}`)
        .send({
          name: 'Secret Beta Plot',
          farm: farmerBFarmId,
          area: 1.5,
          mainCrop: 'Rice',
          soilType: 'Clay',
        });

      await request(app)
        .post(`/api/v1/fields/${createdB.body.data.field._id}/activities`)
        .set('Authorization', `Bearer ${farmerBToken}`)
        .send({
          activityType: 'sowing',
          date: '2026-06-15',
          notes: 'Beta sowing notes',
        });
    });

    after(async () => {
      await mongoose.connection.close();
      if (mongod) await mongod.stop();
    });

    test('GET /api/v1/fields/export/csv returns expected headers, UTF-8 BOM, and only own rows', async () => {
      const res = await request(app)
        .get('/api/v1/fields/export/csv')
        .set('Authorization', `Bearer ${farmerAToken}`);

      assert.strictEqual(res.status, 200);
      assert.match(res.headers['content-type'], /text\/csv/);
      assert.ok(res.text.startsWith(UTF8_BOM));
      const lines = res.text.slice(UTF8_BOM.length).trim().split('\n');
      assert.strictEqual(
        lines[0],
        'Field_ID,Farm_Name,Field_Name,Area_Ha,Main_Crop,Soil_Type,Status,Irrigation_Type,Created_At'
      );
      assert.strictEqual(lines.length, 2);
      assert.match(res.text, /Plot Alpha, ""North""/);
      assert.doesNotMatch(res.text, /Secret Beta Plot/);
    });

    test('GET /api/v1/activities/export/csv escapes formula injection and enforces tenant isolation', async () => {
      const res = await request(app)
        .get('/api/v1/activities/export/csv')
        .set('Authorization', `Bearer ${farmerAToken}`);

      assert.strictEqual(res.status, 200);
      assert.ok(res.text.startsWith(UTF8_BOM));
      assert.match(res.text, /"'=1\+1"/);
      assert.match(res.text, /Yield_Quantity,Yield_Unit/);
      assert.doesNotMatch(res.text, /Beta sowing notes/);
    });
  });
});
