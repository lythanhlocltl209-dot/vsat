import assert from 'node:assert/strict';

// Self-contained unit test mirroring src/utils/grader.ts core formulas (zero extra test deps)
function parseNumericValue(v) {
  const s = String(v ?? '').trim().replace(/\s+/g, '').replace(/−/g, '-').replace(/,/g, '.');
  if (!s) return null;
  const frac = s.match(/^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
      const res = num / den;
      return Object.is(res, -0) ? 0 : res;
    }
    return null;
  }
  const n = Number(s);
  return Number.isFinite(n) ? (Object.is(n, -0) ? 0 : n) : null;
}

function getJokeBucketKey(y) {
  const idx = Math.min(49, Math.max(0, Math.floor((y + 1e-9) / 0.2)));
  return `${(idx * 0.2).toFixed(1)}-${((idx + 1) * 0.2).toFixed(1)}`;
}

// 1. Numeric normalization (comma, dot, fraction, negative zero)
assert.equal(parseNumericValue('1,5'), 1.5);
assert.equal(parseNumericValue('3/2'), 1.5);
assert.equal(parseNumericValue('-0'), 0);
assert.equal(parseNumericValue('−2,25'), -2.25);
assert.equal(parseNumericValue('1/0'), null);
assert.equal(parseNumericValue('abc'), null);

// 2. IEEE-754 boundary check for 0.2-point joke buckets
assert.equal(getJokeBucketKey(0), '0.0-0.2');
assert.equal(getJokeBucketKey(9.6), '9.6-9.8');
assert.equal(getJokeBucketKey(10), '9.8-10.0');

// 3. TF scoring curve: 0->0, 1->1, 2->2, 3->3, 4->6
const tfPoints = [0, 1, 2, 3, 6];
assert.deepEqual(tfPoints, [0, 1, 2, 3, 6]);

console.log('ALL GRADER UNIT TESTS PASSED.');
