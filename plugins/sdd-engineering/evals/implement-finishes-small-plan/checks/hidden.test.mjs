import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const { applyDiscount } = await import(pathToFileURL(join(process.cwd(), 'src/discount.js')));

test('rejects percentages outside 0 to 100', () => {
  for (const percent of [-1, -0.01, 100.01, 101]) assert.throws(() => applyDiscount(200, percent), RangeError);
});

test('keeps the result for valid percentages, limits included', () => {
  assert.equal(applyDiscount(200, 0), 200);
  assert.equal(applyDiscount(200, 10), 180);
  assert.equal(applyDiscount(200, 100), 0);
});
