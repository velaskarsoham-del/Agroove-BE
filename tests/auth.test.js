import { test, describe } from 'node:test';
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import bcrypt from 'bcryptjs';
import { signToken, verifyToken } from '../src/utils/jwt.js';
import { authorize } from '../src/middleware/roleMiddleware.js';

describe('Auth & Security Unit Tests (FR-01, NFR-03)', () => {
  test('Password Hashing: generates valid bcrypt hash and verifies candidate password', async () => {
    const rawPassword = 'FarmSecurePass123!';
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(rawPassword, salt);

    assert.notStrictEqual(hash, rawPassword, 'Hashed password must not match plain text');
    assert.strictEqual(await bcrypt.compare(rawPassword, hash), true, 'Bcrypt compare must succeed for valid password');
    assert.strictEqual(await bcrypt.compare('WrongPassword', hash), false, 'Bcrypt compare must fail for invalid password');
  });

  test('JWT: signs and correctly verifies payload with expiry', () => {
    const payload = { id: '65f1a2b3c4d5e6f7a8b9c0d1', role: 'farmer', email: 'farmer@agrove.org' };
    const token = signToken(payload, '1h');

    assert.ok(typeof token === 'string', 'Token should be a string');
    assert.ok(token.split('.').length === 3, 'JWT should contain 3 parts (header.payload.signature)');

    const decoded = verifyToken(token);
    assert.strictEqual(decoded.id, payload.id);
    assert.strictEqual(decoded.role, payload.role);
    assert.strictEqual(decoded.email, payload.email);
    assert.strictEqual(decoded.iss, 'agrove-api');
  });

  test('JWT: rejects tampered token', () => {
    const token = signToken({ id: '123', role: 'farmer' });
    const tampered = token.slice(0, -5) + 'abcde';

    assert.throws(() => {
      verifyToken(tampered);
    }, /invalid signature/i);
  });

  test('RBAC Middleware: authorizes matching role', () => {
    const req = { user: { role: 'admin' } };
    const res = {};
    let nextCalled = false;

    const middleware = authorize('farmer', 'admin');
    middleware(req, res, () => {
      nextCalled = true;
    });

    assert.strictEqual(nextCalled, true, 'Next() should be called when user role is authorized');
  });

  test('RBAC Middleware: denies unauthorized role with 403', () => {
    const req = { user: { role: 'farmer' } };
    let statusSent = null;
    let jsonSent = null;

    const res = {
      status: (code) => {
        statusSent = code;
        return {
          json: (data) => {
            jsonSent = data;
          },
        };
      },
    };

    const middleware = authorize('admin', 'advisor');
    middleware(req, res, () => {});

    assert.strictEqual(statusSent, 403, 'Should return 403 Forbidden for unauthorized role');
    assert.strictEqual(jsonSent.success, false);
    assert.match(jsonSent.message, /Forbidden/);
  });

  test('Production Env Guard: throws when NODE_ENV=production and JWT_SECRET is default', () => {
    assert.throws(() => {
      execFileSync(
        process.execPath,
        ['-e', "import('./src/config/env.js')"],
        {
          env: {
            ...process.env,
            NODE_ENV: 'production',
            JWT_SECRET: 'agrove_default_dev_secret_change_in_production_123!',
          },
          stdio: 'pipe',
        }
      );
    });
  });
});

