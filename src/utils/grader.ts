import type {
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

export function normNum(v: unknown): string {
  return String(v ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(',', '.')
    .toLowerCase();
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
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

/**
 * Official V-SAT 2027 150-point auto-grader:
 * - Part I (tf, Q1-9): 1/4 = 1pt, 2/4 = 2pts, 3/4 = 3pts, 4/4 = 6pts
 * - Part II (mcq, Q10-15): correct = 6pts
 * - Part III (match, Q16-20): each correct pair = 1.5pts
 * - Part IV (short, Q21-25): correct = 6pts (accepts both ',' and '.' decimal separators)
 */
export function gradeVsat(exam: VsatExam, userAnswers: UserAnswers): GradeResult {
  let totalPts = 0;
  let p1Pts = 0;
  let p2Pts = 0;
  let p3Pts = 0;
  let p4Pts = 0;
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
      const tfUa = ua && typeof ua === 'object' ? (ua as Record<string, boolean>) : null;
      let rightSubs = 0;
      let answeredAny = false;
      const subRes: TfSubResult[] = [];

      (q.items || []).forEach((it, si) => {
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

      earned = [0, 1, 2, 3, 6][Math.min(4, rightSubs)];
      p1Pts += earned;
      if (rightSubs === 4) {
        status = 'correct';
        fullCorrectQs++;
      } else if (answeredAny) {
        status = 'partial';
      }
      details.push({ num, type: 'tf', earned, maxPts, status, rightSubs, subRes });
    } else if (q.type === 'mcq') {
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
      const matchUa = ua && typeof ua === 'object' ? (ua as Record<string, string>) : null;
      let rightSubs = 0;
      let answeredAny = false;
      const subRes: Record<string, MatchSubResult> = {};

      (q.col1 || []).forEach((c) => {
        const id = String(c.id);
        const uv = matchUa && matchUa[id] ? String(matchUa[id]).trim().toUpperCase() : '';
        if (uv) answeredAny = true;
        const corr = q.answer && q.answer[id] ? String(q.answer[id]).trim().toUpperCase() : '';
        const ok = Boolean(uv && uv === corr);
        if (ok) rightSubs++;
        subRes[id] = { user: uv, correct: corr, ok };
      });

      earned = rightSubs * 1.5;
      p3Pts += earned;
      if (q.col1 && rightSubs === q.col1.length) {
        status = 'correct';
        fullCorrectQs++;
      } else if (answeredAny) {
        status = 'partial';
      }
      details.push({ num, type: 'match', earned, maxPts, status, rightSubs, subRes });
    } else if (q.type === 'short') {
      const uv = ua !== undefined && ua !== null ? String(ua).trim() : '';
      const corr = String(q.answer).trim();
      if (!uv) {
        status = 'blank';
      } else {
        const nU = normNum(uv);
        const nC = normNum(corr);
        const eq =
          nU === nC ||
          (nU !== '' &&
            nC !== '' &&
            !Number.isNaN(Number(nU)) &&
            !Number.isNaN(Number(nC)) &&
            Math.abs(Number(nU) - Number(nC)) < 1e-6);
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
    fullCorrectQs,
    details,
  };
}
