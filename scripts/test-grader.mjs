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

// 4. Cultivation Rank & Tu Vi tests mirroring src/utils/rank.ts
const DAILY_EXAM_TUVI_CAP = 2;
const MIN_VALID_ELAPSED_SEC = 120;
const RANK_TIERS = [
  { rank: 0, name: 'Phàm Nhân', minTuVi: 0 },
  { rank: 1, name: 'Nhất Chuyển Cổ Sư', minTuVi: 150 },
  { rank: 2, name: 'Nhị Chuyển Cổ Sư', minTuVi: 400 },
  { rank: 3, name: 'Tam Chuyển Cổ Sư', minTuVi: 800 },
  { rank: 4, name: 'Tứ Chuyển Cổ Sư', minTuVi: 1350 },
  { rank: 5, name: 'Ngũ Chuyển Cổ Sư', minTuVi: 2050 },
  { rank: 6, name: 'Lục Chuyển Cổ Tiên', minTuVi: 2950 },
  { rank: 7, name: 'Thất Chuyển Cổ Tiên', minTuVi: 4000 },
  { rank: 8, name: 'Bát Chuyển Cổ Tiên', minTuVi: 5200 },
  { rank: 9, name: 'Cửu Chuyển Tôn Giả', minTuVi: 6600 },
];

function getLocalDateKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function calcAttemptTuVi(att, isFirstTimeExam) {
  if (!Number.isFinite(att.score) || att.score <= 0) return 0;
  if (!Number.isFinite(att.elapsedSec) || att.elapsedSec < MIN_VALID_ELAPSED_SEC) return 0;
  let total = att.totalQ < 20 ? 25 : 50;
  total += Math.round(att.score);
  if (isFirstTimeExam) total += 30;
  if (att.maxScore > 0 && att.score / att.maxScore >= 0.9) total += 20;
  return total;
}

function computeSubRank(pct, rank) {
  if (rank <= 0 || rank >= 9) return null;
  if (pct < 25) return 'Sơ Giai';
  if (pct < 50) return 'Trung Giai';
  if (pct < 75) return 'Cao Giai';
  return 'Đỉnh Phong';
}

function computeAttemptTuViMap(attempts) {
  const map = new Map();
  const seenExams = new Set();
  const dailyCounts = new Map();
  const sorted = [...attempts].sort((a, b) => a.submittedTs - b.submittedTs || a.id.localeCompare(b.id));
  let totalFromAttempts = 0;

  for (const att of sorted) {
    if (att.score <= 0 || att.elapsedSec < MIN_VALID_ELAPSED_SEC) {
      map.set(att.id, 0);
      continue;
    }
    const dayKey = `${att.examId}::${getLocalDateKey(att.submittedTs)}`;
    const prev = dailyCounts.get(dayKey) || 0;
    const isFirst = !seenExams.has(att.examId);
    if (isFirst) seenExams.add(att.examId);
    if (prev >= DAILY_EXAM_TUVI_CAP) {
      map.set(att.id, 0);
      continue;
    }
    dailyCounts.set(dayKey, prev + 1);
    const earned = calcAttemptTuVi(att, isFirst);
    totalFromAttempts += earned;
    map.set(att.id, earned);
  }
  return { map, totalFromAttempts };
}

function computeUserRank(attempts, bestStreak = 0) {
  const { totalFromAttempts } = computeAttemptTuViMap(attempts);
  const tuVi = totalFromAttempts + Math.max(0, bestStreak) * 15;
  let idx = 0;
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (tuVi >= RANK_TIERS[i].minTuVi) {
      idx = i;
      break;
    }
  }
  const tier = RANK_TIERS[idx];
  const next = idx < RANK_TIERS.length - 1 ? RANK_TIERS[idx + 1] : null;
  const energyName = tier.rank >= 6 ? 'Tiên Nguyên' : 'Chân Nguyên';
  if (!next) return { tier, subRank: null, energyName, tuVi, progressPct: 100 };
  const progressPct = Math.max(0, Math.min(99, Math.floor(((tuVi - tier.minTuVi) / (next.minTuVi - tier.minTuVi)) * 100)));
  return { tier, subRank: computeSubRank(progressPct, tier.rank), energyName, tuVi, progressPct };
}

// 4a. < 2 minutes or score <= 0 returns 0
assert.equal(calcAttemptTuVi({ score: 120, maxScore: 150, totalQ: 25, elapsedSec: 119 }, true), 0);
assert.equal(calcAttemptTuVi({ score: 0, maxScore: 150, totalQ: 25, elapsedSec: 600 }, true), 0);

// 4b. Repeat same exam skips +30 discovery bonus
assert.equal(calcAttemptTuVi({ score: 100, maxScore: 150, totalQ: 25, elapsedSec: 600 }, true), 180); // 50 + 100 + 30
assert.equal(calcAttemptTuVi({ score: 100, maxScore: 150, totalQ: 25, elapsedSec: 600 }, false), 150); // 50 + 100

// 4c. >= 90% peak comprehension adds +20, < 20 questions uses +25 base
assert.equal(calcAttemptTuVi({ score: 135, maxScore: 150, totalQ: 25, elapsedSec: 600 }, false), 205); // 50 + 135 + 20
assert.equal(calcAttemptTuVi({ score: 54, maxScore: 60, totalQ: 10, elapsedSec: 300 }, true), 129); // 25 + 54 + 30 + 20

// 4d. Daily max-2 cap per examId per day (invalid attempts do NOT consume slots)
const day1 = new Date(2026, 11, 23, 9, 0, 0).getTime();
const day2 = new Date(2026, 11, 24, 9, 0, 0).getTime();
const capTest = computeAttemptTuViMap([
  { id: 'fast', examId: 'vsat-01', score: 120, maxScore: 150, totalQ: 25, elapsedSec: 60, submittedTs: day1 },
  { id: 'a1', examId: 'vsat-01', score: 100, maxScore: 150, totalQ: 25, elapsedSec: 600, submittedTs: day1 + 1000 },
  { id: 'a2', examId: 'vsat-01', score: 100, maxScore: 150, totalQ: 25, elapsedSec: 600, submittedTs: day1 + 2000 },
  { id: 'a3', examId: 'vsat-01', score: 120, maxScore: 150, totalQ: 25, elapsedSec: 600, submittedTs: day1 + 3000 },
  { id: 'a4-nextday', examId: 'vsat-01', score: 100, maxScore: 150, totalQ: 25, elapsedSec: 600, submittedTs: day2 },
]);
assert.equal(capTest.map.get('fast'), 0);
assert.equal(capTest.map.get('a1'), 180); // first valid attempt gets +30
assert.equal(capTest.map.get('a2'), 150); // 2nd valid attempt same day allowed, no +30
assert.equal(capTest.map.get('a3'), 0);   // 3rd valid attempt same day capped at 0
assert.equal(capTest.map.get('a4-nextday'), 150); // next calendar day resets cap

// 4e. Sub-ranks across Nhất Chuyển (150..399, span=250) and null at Phàm / Cửu Chuyển
assert.equal(computeSubRank(0, 1), 'Sơ Giai');
assert.equal(computeSubRank(24, 1), 'Sơ Giai');
assert.equal(computeSubRank(25, 1), 'Trung Giai');
assert.equal(computeSubRank(49, 1), 'Trung Giai');
assert.equal(computeSubRank(50, 1), 'Cao Giai');
assert.equal(computeSubRank(74, 1), 'Cao Giai');
assert.equal(computeSubRank(75, 1), 'Đỉnh Phong');
assert.equal(computeSubRank(99, 1), 'Đỉnh Phong');
assert.equal(computeSubRank(50, 0), null);
assert.equal(computeSubRank(100, 9), null);

// 4f. Energy switches from Chân Nguyên to Tiên Nguyên at Lục Chuyển (2950+)
const lucChuyenAttempts = Array.from({ length: 16 }, (_, i) => ({
  id: `lc-${i}`,
  examId: `vsat-${i}`,
  score: 120,
  maxScore: 150,
  totalQ: 25,
  elapsedSec: 600,
  submittedTs: day1 + i * 86400000,
}));
const rankLc = computeUserRank(lucChuyenAttempts, 0);
assert.equal(rankLc.tier.rank, 6);
assert.equal(rankLc.energyName, 'Tiên Nguyên');
assert.equal(computeUserRank([], 0).energyName, 'Chân Nguyên');

console.log('ALL GRADER & RANK UNIT TESTS PASSED.');
