import { test, describe } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import app from '../src/app.js';

describe('HTTP API Endpoints & Security Headers (FR-01, FR-02, NFR-03)', () => {
  test('GET /health: returns 200 with service health info and Role 1 identifier', async () => {
    const res = await request(app).get('/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, 'healthy');
    assert.strictEqual(res.body.role, 'Role 1 - Auth & Core Data');
  });

  test('GET /api/v1/health: returns versioned health check', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.version, 'v1');
  });

  test('Security Headers (Helmet): verifies essential HTTP protection headers', async () => {
    const res = await request(app).get('/health');
    assert.strictEqual(res.headers['x-dns-prefetch-control'], 'off');
    assert.strictEqual(res.headers['x-content-type-options'], 'nosniff');
    assert.strictEqual(res.headers['x-frame-options'], 'SAMEORIGIN');
  });

  test('Protected Route: GET /api/v1/fields returns 401 Unauthorized without Bearer token', async () => {
    const res = await request(app).get('/api/v1/fields');
    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.success, false);
    assert.match(res.body.message, /Access denied|token/i);
  });

  test('Protected Route: GET /api/v1/farms returns 401 Unauthorized without Bearer token', async () => {
    const res = await request(app).get('/api/v1/farms');
    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.success, false);
  });

  test('Auth Signup Validation: rejects invalid payload with 422 Unprocessable Entity', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .send({
        name: 'A', // Too short
        email: 'invalid-email',
        password: 'short', // Too short, no numbers
      });

    assert.strictEqual(res.status, 422);
    assert.strictEqual(res.body.success, false);
    assert.ok(Array.isArray(res.body.errors));
  });

  test('Auth Login Validation: rejects missing credentials with 422', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({});

    assert.strictEqual(res.status, 422);
    assert.strictEqual(res.body.success, false);
  });

  test('404 Route: returns structured JSON error for unknown route', async () => {
    const res = await request(app).get('/api/v1/unknown-route');
    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.success, false);
    assert.match(res.body.message, /Endpoint not found/i);
  });
});

