import { convertVsatTo10, formatScore10Vi, formatTime, getMasteryTier } from './grader';
import type { AttemptRecord, GradeResult, StudyStreak, VsatExam } from '../types/vsat';

/**
 * Generates and downloads a 1200x630 shareable PNG Result Card in LTL style.
 */
export function exportResultCardPng(
  exam: VsatExam,
  attempt: AttemptRecord,
  graded: GradeResult,
  brandSub: string
): boolean {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, '#003D8E');
    grad.addColorStop(1, '#0F52BA');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    // Inner card
    ctx.fillStyle = '#FFFBF2';
    ctx.beginPath();
    ctx.roundRect(44, 44, 1112, 542, 28);
    ctx.fill();

    // Header
    ctx.fillStyle = '#003D8E';
    ctx.font = '800 30px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('KẾT QUẢ LUYỆN ĐỀ V-SAT 2027 TOÁN', 84, 108);

    ctx.fillStyle = '#64748B';
    ctx.font = '600 20px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(`${exam.title}  ·  ${brandSub}`, 84, 144);

    // Big Score box
    ctx.fillStyle = '#EEF5FF';
    ctx.beginPath();
    ctx.roundRect(84, 178, 360, 210, 22);
    ctx.fill();

    ctx.fillStyle = '#003D8E';
    ctx.font = '800 76px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(`${graded.totalPts}`, 114, 272);

    ctx.fillStyle = '#475569';
    ctx.font = '700 26px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(`/ ${graded.maxScore} điểm`, 114, 314);

    const conv10 = formatScore10Vi(convertVsatTo10(graded.totalPts));
    const tier = getMasteryTier(graded.totalPts, graded.maxScore);
    ctx.fillStyle = '#0F766E';
    ctx.font = '700 22px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(`Quy đổi CTU: ${conv10}/10 · ${tier.label}`, 114, 360);

    // 4-part bars
    const parts = [
      { label: 'Phần I · Đúng/Sai', pts: graded.p1Pts, max: graded.p1Max, color: '#2563EB' },
      { label: 'Phần II · Trắc nghiệm', pts: graded.p2Pts, max: graded.p2Max, color: '#0284C7' },
      { label: 'Phần III · Ghép cột', pts: graded.p3Pts, max: graded.p3Max, color: '#0D9488' },
      { label: 'Phần IV · Trả lời ngắn', pts: graded.p4Pts, max: graded.p4Max, color: '#D97706' },
    ];
    parts.forEach((p, idx) => {
      const y = 194 + idx * 52;
      ctx.fillStyle = '#334155';
      ctx.font = '600 19px "Be Vietnam Pro", system-ui, sans-serif';
      ctx.fillText(p.label, 480, y);
      ctx.fillText(`${p.pts}/${p.max}`, 1015, y);

      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.roundRect(480, y + 10, 620, 14, 7);
      ctx.fill();

      const ratio = p.max > 0 ? Math.min(1, p.pts / p.max) : 0;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.roundRect(480, y + 10, Math.max(8, 620 * ratio), 14, 7);
      ctx.fill();
    });

    // Meta footer
    ctx.fillStyle = '#475569';
    ctx.font = '600 20px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(
      `Đúng trọn: ${graded.fullCorrectQs}/${exam.questionCount} câu   ·   Thời gian: ${formatTime(attempt.elapsedSec)}   ·   ${attempt.submittedAt}`,
      84,
      446
    );

    if (attempt.joke) {
      ctx.fillStyle = '#1E293B';
      ctx.font = 'italic 600 21px "Be Vietnam Pro", system-ui, sans-serif';
      const clipped = attempt.joke.length > 92 ? `${attempt.joke.slice(0, 89)}...` : attempt.joke;
      ctx.fillText(`“${clipped}”`, 84, 502);
    }

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 17px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('Phòng Luyện Đề V-SAT 2027 Toán · Lý Vân Phong – LTL', 84, 552);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `VSAT2027_${exam.id}_${graded.totalPts}d.png`;
    a.click();
    return true;
  } catch {
    return false;
  }
}

/**
 * Exports a V-SAT exam into a clean XeLaTeX (.tex) document in LTL format.
 */
export function exportExamToLatex(exam: VsatExam, includeSolutions = false): void {
  const lines: string[] = [
    '% !TEX program = xelatex',
    '\\documentclass[12pt,a4paper]{article}',
    '\\usepackage[utf8]{inputenc}',
    '\\usepackage[vietnamese]{babel}',
    '\\usepackage{amsmath,amssymb,geometry}',
    '\\geometry{margin=2cm}',
    '\\begin{document}',
    `\\section*{${exam.title}}`,
    `\\textit{${exam.subtitle} -- Lý Vân Phong -- LTL}\\par\\medskip`,
  ];

  exam.questions.forEach((q, idx) => {
    const num = q.number || idx + 1;
    lines.push(`\\noindent\\textbf{Câu ${num}:[LTL]} ${q.stem || ''}\\par`);
    if (q.type === 'tf') {
      q.items.forEach((it, si) => {
        lines.push(`\\quad ${it.label || `${String.fromCharCode(97 + si)})`} ${it.text}\\par`);
      });
    } else if (q.type === 'mcq') {
      q.options.forEach((opt) => {
        lines.push(`\\quad \\textbf{${opt.key}.} ${opt.text}\\par`);
      });
    } else if (q.type === 'match') {
      lines.push('\\textit{Cột I:} ' + q.col1.map((c) => `${c.id}. ${c.text}`).join(' ; ') + '\\par');
      lines.push('\\textit{Cột II:} ' + q.col2.map((c) => `${c.key}. ${c.text}`).join(' ; ') + '\\par');
    }
    if (includeSolutions && q.explanation) {
      lines.push(`\\noindent\\textit{Lời giải:} ${q.explanation}\\par`);
    }
    lines.push('\\medskip');
  });

  lines.push('\\end{document}');
  const blob = new Blob([lines.join('\n')], { type: 'application/x-tex;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${exam.id}-LTL.tex`;
  a.click();
  URL.revokeObjectURL(url);
}

export interface ChallengeInfo {
  examId: string;
  score: number;
  maxScore: number;
  from: string;
}

export function buildChallengeLink(exam: VsatExam, score: number, maxScore: number, from = 'Bạn của bạn'): string {
  const payload = `${score}|${maxScore}|${from.slice(0, 24)}`;
  const encoded = btoa(unescape(encodeURIComponent(payload)));
  return `${window.location.origin}${window.location.pathname}?exam=${encodeURIComponent(exam.id)}&chal=${encodeURIComponent(encoded)}`;
}

export function parseChallengeParam(examId: string, chalParam: string | null): ChallengeInfo | null {
  if (!chalParam) return null;
  try {
    const raw = decodeURIComponent(escape(atob(chalParam)));
    const [sStr, mStr, from] = raw.split('|');
    const score = Number(sStr);
    const maxScore = Number(mStr);
    if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) return null;
    return { examId, score, maxScore, from: from || 'Bạn của bạn' };
  } catch {
    return null;
  }
}

export interface AchievementBadge {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
}

export function computeAchievements(
  attempts: AttemptRecord[],
  streak: StudyStreak
): AchievementBadge[] {
  const distinctExams = new Set(attempts.map((a) => a.examId)).size;
  const maxScore = attempts.reduce((m, a) => Math.max(m, a.score), 0);
  const fastFinish = attempts.some((a) => a.totalQ >= 25 && a.elapsedSec > 60 && a.elapsedSec <= 75 * 60);
  const hasPerfect150 = attempts.some((a) => a.maxScore >= 150 && a.score >= 150);

  return [
    {
      id: 'first-step',
      title: 'Tửu Trùng',
      desc: 'Hoàn tất bí cảnh luyện cổ đầu tiên',
      unlocked: attempts.length >= 1,
    },
    {
      id: 'five-exams',
      title: 'Thanh Mao Hộ Vệ',
      desc: 'Khai phá ít nhất 5 bí cảnh khác nhau',
      unlocked: distinctExams >= 5,
    },
    {
      id: 'score-100',
      title: 'Bạch Ngân Xá Lợi Cổ',
      desc: 'Đạt từ 100/150 điểm trở lên',
      unlocked: maxScore >= 100,
    },
    {
      id: 'score-125',
      title: 'Hoàng Kim Xá Lợi Cổ',
      desc: 'Đạt từ 125/150 điểm trở lên',
      unlocked: maxScore >= 125,
    },
    {
      id: 'fast-solver',
      title: 'Định Tiên Du',
      desc: 'Hoàn thành bí cảnh 25 câu sớm hơn 15 phút',
      unlocked: fastFinish,
    },
    {
      id: 'streak-3',
      title: 'Xuân Thu Thiền',
      desc: 'Duy trì bế quan 3 ngày liên tiếp',
      unlocked: streak.best >= 3,
    },
    {
      id: 'vinh-sinh-150',
      title: 'Vĩnh Sinh · 150/150',
      desc: 'Đạt điểm tuyệt đối 150/150 trong một kỳ V-SAT',
      unlocked: hasPerfect150,
    },
  ];
}
