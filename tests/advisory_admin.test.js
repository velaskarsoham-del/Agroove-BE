import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { autoSeedIfEmpty } from '../src/seeds/autoSeed.js';
import { VALID_SOIL_TYPES } from '../src/models/Field.js';
import Field from '../src/models/Field.js';

describe('Admin Advisory Panel & Role Authoring Workflows (FR-05)', () => {
  let mongod;
  let farmerToken;
  let advisorToken;
  let adminToken;
  let wheatFieldId;

  const loginAs = async (email, password) => {
    const res = await request(app).post('/api/v1/auth/login').send({ email, password });
    assert.strictEqual(res.status, 200);
    return res.body.data;
  };

  before(async () => {
    mongod = await MongoMemoryServer.create({
      instance: { launchTimeout: 60000 },
      binary: { checkMD5: false },
    });
    await mongoose.connect(mongod.getUri());
    await autoSeedIfEmpty();

    farmerToken = (await loginAs('ramesh.farmer@agrove.org', 'Password123!')).token;
    advisorToken = (await loginAs('sunita.advisor@agrove.org', 'Password123!')).token;
    adminToken = (await loginAs('admin@agrove.org', 'AdminPassword123!')).token;

    const f = await Field.findOne({ mainCrop: 'Wheat' });
    wheatFieldId = f._id;
  });

  after(async () => {
    await mongoose.connection.close();
    if (mongod) await mongod.stop();
  });

  test('admin list returns unpublished drafts and /admin/options returns VALID_SOIL_TYPES', async () => {
    const optRes = await request(app)
      .get('/api/v1/advisories/admin/options')
      .set('Authorization', `Bearer ${advisorToken}`);
    assert.strictEqual(optRes.status, 200);
    assert.deepStrictEqual(optRes.body.data.soilTypes, VALID_SOIL_TYPES);

    const listAll = await request(app)
      .get('/api/v1/advisories/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(listAll.status, 200);
    assert.ok(listAll.body.data.some((a) => a.isPublished === false));

    const draftsOnly = await request(app)
      .get('/api/v1/advisories/admin?published=false')
      .set('Authorization', `Bearer ${advisorToken}`);
    assert.strictEqual(draftsOnly.status, 200);
    assert.ok(draftsOnly.body.data.length >= 2);
    assert.ok(draftsOnly.body.data.every((a) => a.isPublished === false));
  });

  test('normalizes cropTypes/soilTypes to lowercase deduped and matches case-insensitively in hub', async () => {
    const createRes = await request(app)
      .post('/api/v1/advisories/admin')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Case-Normalized Wheat Guidance',
        category: 'crop_care',
        cropTypes: ['  Wheat  ', 'wheat', 'WHEAT'],
        soilTypes: ['Loamy', 'loamy'],
        summary: 'Normalised target tags verify case-insensitive matching.',
        content: 'Full wheat care guidance body.',
        severityLevel: 'warning',
        isPublished: true,
        images: [{ url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400' }],
      });

    assert.strictEqual(createRes.status, 201);
    assert.deepStrictEqual(createRes.body.data.cropTypes, ['wheat']);
    assert.deepStrictEqual(createRes.body.data.soilTypes, ['loamy']);

    const ctxRes = await request(app)
      .get(`/api/v1/advisories/contextual/${wheatFieldId}`)
      .set('Authorization', `Bearer ${farmerToken}`);
    assert.strictEqual(ctxRes.status, 200);
    const matched = ctxRes.body.data.find((a) => a._id === createRes.body.data._id);
    assert.ok(matched, 'Farmer wheat/Loamy field must match lowercased wheat/loamy advisory');
    assert.strictEqual(matched.matchType, 'Exact Crop & Soil');

    // Unpublish hides from farmer hub but keeps in admin list
    const unpub = await request(app)
      .patch(`/api/v1/advisories/admin/${createRes.body.data._id}/publish`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isPublished: false });
    assert.strictEqual(unpub.status, 200);

    const ctxAfter = await request(app)
      .get(`/api/v1/advisories/contextual/${wheatFieldId}`)
      .set('Authorization', `Bearer ${farmerToken}`);
    assert.ok(!ctxAfter.body.data.some((a) => a._id === createRes.body.data._id));

    const adminGet = await request(app)
      .get(`/api/v1/advisories/admin/${createRes.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(adminGet.status, 200);
    assert.strictEqual(adminGet.body.data.isPublished, false);
  });

  test('rejects non-https image URLs and >4 images with 422', async () => {
    const badImg = await request(app)
      .post('/api/v1/advisories/admin')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Bad Image Protocol',
        category: 'general',
        summary: 'Testing http rejection.',
        content: 'Full content.',
        images: [{ url: 'http://example.com/insecure.jpg' }],
      });
    assert.strictEqual(badImg.status, 422);

    const tooManyImgs = await request(app)
      .post('/api/v1/advisories/admin')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Too Many Images',
        category: 'general',
        summary: 'Testing max 4 images.',
        content: 'Full content.',
        images: [1, 2, 3, 4, 5].map((i) => ({ url: `https://example.com/img${i}.jpg` })),
      });
    assert.strictEqual(tooManyImgs.status, 422);
  });
});
