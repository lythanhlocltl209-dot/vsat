import type {
  ConversionPresetId,
  GradeResult,
  GradeStatus,
  MatchSubResult,
  QuestionGradeDetail,
  QuestionUserAnswer,
  TfSubResult,
  UserAnswers,
  VsatExam,
  VsatQuestion,
} from '../types/vsat';

/**
 * Normalize numeric/short-answer strings:
 * supports Vietnamese decimal comma, negative zero, leading/trailing zeros,
 * and simple fractions (e.g. "3/2" -> 1.5).
 */
export function parseNumericValue(v: unknown): number | null {
  const s = String(v ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/−/g, '-')
    .replace(/,/g, '.');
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
  if (Number.isFinite(n)) {
    return Object.is(n, -0) ? 0 : n;
  }
  return null;
}

export function normNum(v: unknown): string {
  const parsed = parseNumericValue(v);
  if (parsed !== null) {
    return String(parsed);
  }
  return String(v ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/−/g, '-')
    .replace(/,/g, '.')
    .toLowerCase();
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function formatDurationLabel(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  if (s < 60) return `${s} giây`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}g ${m}p`;
  return `${m} phút`;
}

export function formatPercent(score: number, maxScore: number): number {
  if (!maxScore || maxScore <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((score / maxScore) * 100)));
}

export interface MasteryTier {
  label: string;
  chipClass: 'chip-ok' | 'chip-blue' | 'chip-warn' | 'chip-bad';
  color: string;
}

export function getMasteryTier(score: number, maxScore: number): MasteryTier {
  const pct = formatPercent(score, maxScore);
  if (pct >= 85) {
    return { label: 'Xuất sắc', chipClass: 'chip-ok', color: 'var(--ok)' };
  }
  if (pct >= 70) {
    return { label: 'Khá giỏi', chipClass: 'chip-blue', color: 'var(--brand)' };
  }
  if (pct >= 50) {
    return { label: 'Đạt yêu cầu', chipClass: 'chip-warn', color: 'var(--warn)' };
  }
  return { label: 'Cần củng cố', chipClass: 'chip-bad', color: 'var(--bad)' };
}

export function isQuestionAnswered(qObj: VsatQuestion, val: QuestionUserAnswer): boolean {
  if (val === undefined || val === null) return false;
  if (qObj.type === 'tf' || qObj.type === 'match') {
    return typeof val === 'object' && Object.keys(val).length > 0;
  }
  return String(val).trim() !== '';
}

export function countAnswered(exam: VsatExam | null | undefined, ua: UserAnswers): number {
  if (!exam || !exam.questions) return 0;
  return exam.questions.reduce((acc, q, idx) => {
    const num = String(q.number || idx + 1);
    return acc + (isQuestionAnswered(q, ua[num]) ? 1 : 0);
  }, 0);
}

export interface IncompleteQuestionInfo {
  num: string;
  reason: string;
}

/**
 * Returns questions that are either completely unanswered or partially filled
 * (e.g. TF with 2/4 items or Match with 3/4 pairs).
 */
export function getIncompleteQuestions(
  exam: VsatExam | null | undefined,
  ua: UserAnswers
): IncompleteQuestionInfo[] {
  if (!exam?.questions) return [];
  const out: IncompleteQuestionInfo[] = [];
  exam.questions.forEach((q, idx) => {
    const num = String(q.number || idx + 1);
    const val = ua[num];
    if (q.type === 'tf') {
      const total = q.items?.length || 4;
      const obj = val && typeof val === 'object' ? (val as Record<string, boolean>) : {};
      const filled = Object.values(obj).filter((v) => v === true || v === false).length;
      if (filled < total) {
        out.push({ num, reason: filled === 0 ? 'Chưa làm' : `Mới chọn ${filled}/${total} ý` });
      }
    } else if (q.type === 'match') {
      const total = q.col1?.length || 4;
      const obj = val && typeof val === 'object' ? (val as Record<string, string>) : {};
      const filled = Object.values(obj).filter((v) => Boolean(String(v || '').trim())).length;
      if (filled < total) {
        out.push({ num, reason: filled === 0 ? 'Chưa làm' : `Mới ghép ${filled}/${total} cặp` });
      }
    } else if (!isQuestionAnswered(q, val)) {
      out.push({ num, reason: 'Chưa làm' });
    }
  });
  return out;
}

/**
 * Official V-SAT 2027 150-point auto-grader:
 * - Part I (tf, Q1-9): 1/4 = 1pt, 2/4 = 2pts, 3/4 = 3pts, 4/4 = 6pts
 * - Part II (mcq, Q10-15): correct = 6pts
 * - Part III (match, Q16-20): each correct pair = 1.5pts
 * - Part IV (short, Q21-25): correct = 6pts (accepts ',', '.', fractions, -0)
 */
export function gradeVsat(exam: VsatExam, userAnswers: UserAnswers): GradeResult {
  let totalPts = 0;
  let p1Pts = 0;
  let p2Pts = 0;
  let p3Pts = 0;
  let p4Pts = 0;
  let p1Max = 0;
  let p2Max = 0;
  let p3Max = 0;
  let p4Max = 0;
  let fullCorrectQs = 0;
  const details: QuestionGradeDetail[] = [];
  const qs = exam.questions || [];

  qs.forEach((q, idx) => {
    const num = Number(q.number || idx + 1);
    const ua = userAnswers[String(num)];
    let earned = 0;
    const maxPts = 6;
    let status: GradeStatus = 'blank';

    if (q.type === 'tf') {
      p1Max += maxPts;
      const tfUa = ua && typeof ua === 'object' ? (ua as Record<string, boolean>) : null;
      let rightSubs = 0;
      let answeredAny = false;
      const subRes: TfSubResult[] = [];
      const items = q.items || [];

      items.forEach((it, si) => {
        const rawVal = tfUa ? tfUa[String(si)] : undefined;
        const uv = rawVal === true || rawVal === false ? rawVal : null;
        if (uv !== null) answeredAny = true;
        const corr = Boolean(q.answer[si]);
        const ok = uv === corr;
        if (ok) rightSubs++;
        subRes.push({
          label: it.label || `${si + 1})`,
          user: uv,
          correct: corr,
          ok,
        });
      });

      const totalSubs = items.length || 4;
      if (totalSubs === 4) {
        earned = [0, 1, 2, 3, 6][Math.min(4, rightSubs)];
      } else {
        earned = Number(((rightSubs / totalSubs) * maxPts).toFixed(2));
      }
      p1Pts += earned;
      if (rightSubs === totalSubs) {
        status = 'correct';
        fullCorrectQs++;
      } else if (answeredAny) {
        status = 'partial';
      }
      details.push({ num, type: 'tf', earned, maxPts, status, rightSubs, subRes });
    } else if (q.type === 'mcq') {
      p2Max += maxPts;
      const uv = typeof ua === 'string' ? ua.trim().toUpperCase() : '';
      const corr = String(q.answer).trim().toUpperCase();
      if (!uv) {
        status = 'blank';
      } else if (uv === corr) {
        earned = 6;
        status = 'correct';
        fullCorrectQs++;
      } else {
        status = 'wrong';
      }
      p2Pts += earned;
      details.push({ num, type: 'mcq', earned, maxPts, status, user: uv, correct: corr });
    } else if (q.type === 'match') {
      p3Max += maxPts;
      const matchUa = ua && typeof ua === 'object' ? (ua as Record<string, string>) : null;
      let rightSubs = 0;
      let answeredAny = false;
      const subRes: Record<string, MatchSubResult> = {};
      const col1 = q.col1 || [];

      col1.forEach((c) => {
        const id = String(c.id);
        const uv = matchUa && matchUa[id] ? String(matchUa[id]).trim().toUpperCase() : '';
        if (uv) answeredAny = true;
        const corr = q.answer && q.answer[id] ? String(q.answer[id]).trim().toUpperCase() : '';
        const ok = Boolean(uv && uv === corr);
        if (ok) rightSubs++;
        subRes[id] = { user: uv, correct: corr, ok };
      });

      const pairPts = col1.length > 0 ? maxPts / col1.length : 1.5;
      earned = Number((rightSubs * pairPts).toFixed(2));
      p3Pts += earned;
      if (col1.length > 0 && rightSubs === col1.length) {
        status = 'correct';
        fullCorrectQs++;
      } else if (answeredAny) {
        status = 'partial';
      }
      details.push({ num, type: 'match', earned, maxPts, status, rightSubs, subRes });
    } else if (q.type === 'short') {
      p4Max += maxPts;
      const uv = ua !== undefined && ua !== null ? String(ua).trim() : '';
      const corr = String(q.answer).trim();
      if (!uv) {
        status = 'blank';
      } else {
        const numU = parseNumericValue(uv);
        const numC = parseNumericValue(corr);
        const eq =
          normNum(uv) === normNum(corr) ||
          (numU !== null && numC !== null && Math.abs(numU - numC) < 1e-5);
        if (eq) {
          earned = 6;
          status = 'correct';
          fullCorrectQs++;
        } else {
          status = 'wrong';
        }
      }
      p4Pts += earned;
      details.push({ num, type: 'short', earned, maxPts, status, user: uv, correct: corr });
    }

    totalPts += earned;
  });

  return {
    totalPts: Number(totalPts.toFixed(2)),
    maxScore: qs.length * 6,
    p1Pts: Number(p1Pts.toFixed(2)),
    p2Pts: Number(p2Pts.toFixed(2)),
    p3Pts: Number(p3Pts.toFixed(2)),
    p4Pts: Number(p4Pts.toFixed(2)),
    p1Max,
    p2Max,
    p3Max,
    p4Max,
    fullCorrectQs,
    details,
  };
}

export interface GradeAnalytics {
  tfNearMissCount: number; // TF questions with 3/4 correct (lost 3pts each!)
  tfNearMissLostPts: number;
  tfRightSubs: number;
  tfTotalSubs: number;
  blankCount: number;
  wrongCount: number;
  partialCount: number;
  maxCorrectStreak: number;
}

export function getGradeAnalytics(graded: GradeResult): GradeAnalytics {
  let tfNearMissCount = 0;
  let tfRightSubs = 0;
  let tfTotalSubs = 0;
  let blankCount = 0;
  let wrongCount = 0;
  let partialCount = 0;
  let maxCorrectStreak = 0;
  let curStreak = 0;

  for (const d of graded.details) {
    if (d.status === 'correct') {
      curStreak++;
      if (curStreak > maxCorrectStreak) maxCorrectStreak = curStreak;
    } else {
      curStreak = 0;
      if (d.status === 'blank') blankCount++;
      else if (d.status === 'wrong') wrongCount++;
      else if (d.status === 'partial') partialCount++;
    }
    if (d.type === 'tf') {
      tfRightSubs += d.rightSubs;
      tfTotalSubs += d.subRes.length;
      if (d.subRes.length === 4 && d.rightSubs === 3) {
        tfNearMissCount++;
      }
    }
  }

  return {
    tfNearMissCount,
    tfNearMissLostPts: tfNearMissCount * 3,
    tfRightSubs,
    tfTotalSubs,
    blankCount,
    wrongCount,
    partialCount,
    maxCorrectStreak,
  };
}

// CTU 2026 Math percentile conversion table: [a, b, c, d] for a < x <= b
const VSAT_TO_10_TABLE: ReadonlyArray<[number, number, number, number]> = [
  [144, 150, 9.5, 10],
  [140.5, 144, 9.5, 9.5],
  [136.5, 140.5, 9, 9.5],
  [129.5, 136.5, 9, 9],
  [122.5, 129.5, 8.5, 9],
  [113, 122.5, 8.25, 8.5],
  [105.5, 113, 7.75, 8.25],
  [98.5, 105.5, 7.5, 7.75],
  [92.5, 98.5, 7.25, 7.5],
  [86, 92.5, 6.75, 7.25],
  [79, 86, 6.25, 6.75],
  [71.5, 79, 5.75, 6.25],
  [61, 71.5, 5, 5.75],
  [0, 61, 0, 5],
];

export const VSAT_CONVERSION_PRESETS: Record<
  ConversionPresetId,
  { label: string; note: string }
> = {
  ctu2026: {
    label: 'Bách phân vị ĐH Cần Thơ (CTU 2026)',
    note: 'Nội suy tuyến tính theo bảng bách phân vị môn Toán V-SAT của ĐH Cần Thơ.',
  },
  linear: {
    label: 'Tuyến tính trực tiếp (điểm / 15)',
    note: 'Quy đổi tuyến tính đơn giản: thang 150 chia 15 sang thang 10.',
  },
};

export function convertVsatTo10(
  rawScore: number,
  preset: ConversionPresetId = 'ctu2026'
): number {
  const x = Math.min(150, Math.max(0, Number.isFinite(rawScore) ? rawScore : 0));
  if (preset === 'linear') {
    return Number(((x / 150) * 10).toFixed(2));
  }
  if (x === 0) return 0;
  if (x === 150) return 10;
  const band = VSAT_TO_10_TABLE.find(([a, b]) => x > a && x <= b);
  if (!band) return 0;
  const [a, b, c, d] = band;
  const y = c === d ? c : c + ((x - a) / (b - a)) * (d - c);
  return Math.min(10, Math.max(0, Number(y.toFixed(2))));
}

export function formatScore10Vi(y: number): string {
  return y.toFixed(2).replace('.', ',');
}

export function getJokeBucketKey(y: number): string {
  // +1e-9 avoids IEEE-754 floor traps like 9.6 / 0.2 === 47.99999999999999
  const idx = Math.min(49, Math.max(0, Math.floor((y + 1e-9) / 0.2)));
  return `${(idx * 0.2).toFixed(1)}-${((idx + 1) * 0.2).toFixed(1)}`;
}
