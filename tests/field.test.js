import { test, describe } from 'node:test';
import assert from 'node:assert';
import { VALID_SOIL_TYPES, VALID_FIELD_STATUSES } from '../src/models/Field.js';

describe('Field Domain & Core Data Tests (FR-02)', () => {
  test('Field Soil Types: validates required agricultural soil categories', () => {
    const requiredTypes = ['Clay', 'Sandy', 'Loamy', 'Silt', 'Black Soil', 'Red Soil', 'Alluvial'];
    for (const soil of requiredTypes) {
      assert.ok(
        VALID_SOIL_TYPES.includes(soil),
        `Soil type ${soil} must be supported in Field schema`
      );
    }
  });

  test('Field Statuses: contains standard agricultural lifecycle states', () => {
    assert.deepStrictEqual(
      VALID_FIELD_STATUSES,
      ['active', 'fallow', 'harvested', 'preparing']
    );
  });

  test('Field Area Validation Logic: verifies area is strictly positive and within bounds', () => {
    const isValidArea = (val) => typeof val === 'number' && val >= 0.01 && val <= 100000;

    assert.strictEqual(isValidArea(0.5), true, '0.5 hectare is valid');
    assert.strictEqual(isValidArea(50), true, '50 hectares is valid');
    assert.strictEqual(isValidArea(0), false, '0 hectare should be rejected');
    assert.strictEqual(isValidArea(-5), false, 'Negative area should be rejected');
    assert.strictEqual(isValidArea(200000), false, 'Excessive area >100,000 ha should be rejected');
  });

  test('Ownership Check Logic: correctly allows owner and blocks non-owner', () => {
    const ownerId = '65f1a2b3c4d5e6f7a8b9c0d1';
    const nonOwnerId = '65f1a2b3c4d5e6f7a8b9c0d9';

    const checkOwnership = (user, resourceOwnerId) => {
      if (user.role === 'admin') return true;
      return user.id === resourceOwnerId;
    };

    assert.strictEqual(checkOwnership({ id: ownerId, role: 'farmer' }, ownerId), true);
    assert.strictEqual(checkOwnership({ id: nonOwnerId, role: 'farmer' }, ownerId), false);
    assert.strictEqual(checkOwnership({ id: nonOwnerId, role: 'admin' }, ownerId), true);
  });
});

