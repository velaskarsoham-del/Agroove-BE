import { test, describe, before, after, beforeEach } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { autoSeedIfEmpty } from '../src/seeds/autoSeed.js';
import { clearWeatherCache, getWeatherForecast } from '../src/services/weatherService.js';
import Farm from '../src/models/Farm.js';

describe('Weather Forecast Proxy & Cache (FR-11)', () => {
  let mongod;
  let originalFetch;
  let farmerToken;
  let advisorToken;
  let adminToken;
  let farmerFarmId;
  let foreignFarmId;
  let noCoordsFarmId;

  const mockOpenMeteoPayload = {
    current: {
      temperature_2m: 29.4,
      relative_humidity_2m: 48.2,
      precipitation: 0,
      weather_code: 2,
      wind_speed_10m: 11.4,
    },
    daily: {
      time: ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'],
      weather_code: [0, 61, 3, 1, 95],
      temperature_2m_max: [31, 28, 27, 30, 29],
      temperature_2m_min: [16, 17, 15, 16, 18],
      precipitation_sum: [0, 14.5, 2.1, 0, 18.0],
    },
  };

  before(async () => {
    originalFetch = globalThis.fetch;
    mongod = await MongoMemoryServer.create({
      instance: { launchTimeout: 60000 },
      binary: { checkMD5: false },
    });
    await mongoose.connect(mongod.getUri());
    await autoSeedIfEmpty();

    const f1 = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ramesh.farmer@agrove.org', password: 'Password123!' });
    farmerToken = f1.body.data.token;
    const f1Id = f1.body.data.user.id;

    const f2 = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'priya.farmer@agrove.org', password: 'Password123!' });
    const f2Id = f2.body.data.user.id;

    const adv = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'sunita.advisor@agrove.org', password: 'Password123!' });
    advisorToken = adv.body.data.token;

    const adm = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@agrove.org', password: 'AdminPassword123!' });
    adminToken = adm.body.data.token;

    const farm1 = await Farm.findOne({ owner: f1Id });
    farmerFarmId = farm1._id;

    const farm2 = await Farm.findOne({ owner: f2Id });
    foreignFarmId = farm2._id;

    const noCoordsFarm = await Farm.create({
      name: 'No Coordinates Farm',
      owner: f1Id,
      location: { city: 'Indore', state: 'MP', coordinates: { lat: null, lng: null } },
    });
    noCoordsFarmId = noCoordsFarm._id;
  });

  beforeEach(() => {
    clearWeatherCache();
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    clearWeatherCache();
    await mongoose.connection.close();
    if (mongod) await mongod.stop();
  });

  test('maps Open-Meteo response and serves second request within TTL from cache with 1 fetch call', async () => {
    let fetchCount = 0;
    globalThis.fetch = async () => {
      fetchCount += 1;
      return {
        ok: true,
        json: async () => mockOpenMeteoPayload,
      };
    };

    const first = await request(app)
      .get(`/api/v1/weather?farmId=${farmerFarmId}`)
      .set('Authorization', `Bearer ${farmerToken}`);

    assert.strictEqual(first.status, 200);
    assert.strictEqual(first.body.data.cached, false);
    assert.strictEqual(first.body.data.current.tempC, 29);
    assert.strictEqual(first.body.data.current.condition, 'Partly cloudy');
    assert.strictEqual(first.body.data.current.icon, 'partly-cloudy');
    assert.strictEqual(first.body.data.daily.length, 5);
    assert.strictEqual(first.body.data.daily[1].condition, 'Rain');
    assert.strictEqual(first.body.data.daily[4].icon, 'thunderstorm');
    assert.strictEqual(fetchCount, 1);

    const second = await request(app)
      .get(`/api/v1/weather?farmId=${farmerFarmId}`)
      .set('Authorization', `Bearer ${farmerToken}`);

    assert.strictEqual(second.status, 200);
    assert.strictEqual(second.body.data.cached, true);
    assert.strictEqual(fetchCount, 1);
  });

  test('returns 502 WEATHER_UNAVAILABLE on upstream 5xx or timeout without crashing', async () => {
    globalThis.fetch = async () => ({
      ok: false,
      status: 503,
    });

    const errRes = await request(app)
      .get(`/api/v1/weather?farmId=${farmerFarmId}`)
      .set('Authorization', `Bearer ${farmerToken}`);
    assert.strictEqual(errRes.status, 502);
    assert.strictEqual(errRes.body.code, 'WEATHER_UNAVAILABLE');

    // Timeout simulation via AbortController
    clearWeatherCache();
    globalThis.fetch = async (_url, options) => {
      return new Promise((_, reject) => {
        options.signal.addEventListener('abort', () => {
          const abortErr = new Error('The operation was aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    };

    await assert.rejects(
      () => getWeatherForecast({ lat: 19.99, lng: 73.78, timeoutMs: 25 }),
      /Failed to retrieve weather forecast/
    );
  });

  test('returns 422 FARM_LOCATION_MISSING when farm coordinates are unset, and enforces 403/200 roles', async () => {
    const missingCoords = await request(app)
      .get(`/api/v1/weather?farmId=${noCoordsFarmId}`)
      .set('Authorization', `Bearer ${farmerToken}`);
    assert.strictEqual(missingCoords.status, 422);
    assert.strictEqual(missingCoords.body.code, 'FARM_LOCATION_MISSING');

    // Foreign farm -> 403
    const foreign = await request(app)
      .get(`/api/v1/weather?farmId=${foreignFarmId}`)
      .set('Authorization', `Bearer ${farmerToken}`);
    assert.strictEqual(foreign.status, 403);

    // Advisor -> 403
    const advisor = await request(app)
      .get(`/api/v1/weather?farmId=${farmerFarmId}`)
      .set('Authorization', `Bearer ${advisorToken}`);
    assert.strictEqual(advisor.status, 403);

    // Admin -> 200 on any farm
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => mockOpenMeteoPayload,
    });
    const adminRes = await request(app)
      .get(`/api/v1/weather?farmId=${foreignFarmId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(adminRes.status, 200);
  });
});
