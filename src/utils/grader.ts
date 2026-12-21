import type { GradeResult, GradeStatus, QuestionGradeDetail, QuestionUserAnswer, UserAnswers, VsatExam, VsatQuestion } from '../types/vsat';

const norm = (v: unknown) => String(v ?? '').trim().replace(/\s+/g, '').replace(',', '.').toLowerCase();
const round2 = (n: number) => Number(n.toFixed(2));

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function isAnswered(q: VsatQuestion, val: QuestionUserAnswer): boolean {
  if (val == null) return false;
  return q.type === 'tf' || q.type === 'match'
    ? typeof val === 'object' && Object.keys(val).length > 0
    : String(val).trim() !== '';
}

export function countAnswered(exam: VsatExam, ua: UserAnswers): number {
  return exam.questions.reduce((n, q, i) => n + (isAnswered(q, ua[String(q.number || i + 1)]) ? 1 : 0), 0);
}

// V-SAT 150-point grader: TF [0,1,2,3,6], MCQ 6, Match 1.5/pair, Short 6
export function gradeVsat(exam: VsatExam, answers: UserAnswers): GradeResult {
  const part = { tf: 0, mcq: 0, match: 0, short: 0 };
  let fullCorrectQs = 0;
  const details: QuestionGradeDetail[] = [];

  exam.questions.forEach((q, idx) => {
    const num = Number(q.number || idx + 1);
    const ua = answers[String(num)];
    const maxPts = 6;

    if (q.type === 'tf') {
      const map = ua && typeof ua === 'object' ? (ua as Record<string, boolean>) : {};
      let right = 0;
      let any = false;
      const subRes = q.items.map((it, si) => {
        const raw = map[String(si)];
        const user = raw === true || raw === false ? raw : null;
        if (user !== null) any = true;
        const correct = Boolean(q.answer[si]);
        const ok = user === correct;
        if (ok) right++;
        return { label: it.label || `${si + 1})`, user, correct, ok };
      });
      const earned = [0, 1, 2, 3, 6][Math.min(4, right)];
      const status: GradeStatus = right === q.items.length ? 'correct' : any ? 'partial' : 'blank';
      if (status === 'correct') fullCorrectQs++;
      part.tf += earned;
      details.push({ num, type: 'tf', earned, maxPts, status, subRes });
    } else if (q.type === 'mcq') {
      const user = typeof ua === 'string' ? ua.trim().toUpperCase() : '';
      const correct = String(q.answer).trim().toUpperCase();
      const status: GradeStatus = !user ? 'blank' : user === correct ? 'correct' : 'wrong';
      const earned = status === 'correct' ? 6 : 0;
      if (earned) fullCorrectQs++;
      part.mcq += earned;
      details.push({ num, type: 'mcq', earned, maxPts, status, user, correct });
    } else if (q.type === 'match') {
      const map = ua && typeof ua === 'object' ? (ua as Record<string, string>) : {};
      let right = 0;
      let any = false;
      const subRes: Record<string, { user: string; correct: string; ok: boolean }> = {};
      q.col1.forEach((c) => {
        const id = String(c.id);
        const user = map[id] ? String(map[id]).trim().toUpperCase() : '';
        if (user) any = true;
        const correct = q.answer[id] ? String(q.answer[id]).trim().toUpperCase() : '';
        const ok = Boolean(user && user === correct);
        if (ok) right++;
        subRes[id] = { user, correct, ok };
      });
      const earned = right * 1.5;
      const status: GradeStatus = right === q.col1.length ? 'correct' : any ? 'partial' : 'blank';
      if (status === 'correct') fullCorrectQs++;
      part.match += earned;
      details.push({ num, type: 'match', earned, maxPts, status, subRes });
    } else {
      const user = ua != null ? String(ua).trim() : '';
      const correct = String(q.answer).trim();
      const nu = norm(user);
      const nc = norm(correct);
      const eq = nu === nc || (nu !== '' && nc !== '' && !Number.isNaN(+nu) && !Number.isNaN(+nc) && Math.abs(+nu - +nc) < 1e-6);
      const status: GradeStatus = !user ? 'blank' : eq ? 'correct' : 'wrong';
      const earned = status === 'correct' ? 6 : 0;
      if (earned) fullCorrectQs++;
      part.short += earned;
      details.push({ num, type: 'short', earned, maxPts, status, user, correct });
    }
  });

  return {
    totalPts: round2(part.tf + part.mcq + part.match + part.short),
    maxScore: exam.questions.length * 6,
    p1Pts: round2(part.tf),
    p2Pts: round2(part.mcq),
    p3Pts: round2(part.match),
    p4Pts: round2(part.short),
    fullCorrectQs,
    details,
  };
}
