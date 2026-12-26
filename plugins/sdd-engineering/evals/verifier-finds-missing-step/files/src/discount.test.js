import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyDiscount } from './discount.js';

test('takes the percentage off the total', () => {
  assert.equal(applyDiscount(200, 10), 180);
});

test('rejects a percentage below 0', () => {
  assert.throws(() => applyDiscount(200, -1), RangeError);
});
