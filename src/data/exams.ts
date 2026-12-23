import builtinRaw from './builtinVsatData.json';
import { gradeVsat } from '../utils/grader';
import { safeImageUrl } from '../utils/storage';
import type {
  AttemptRecord,
  RawVsatExam,
  VsatExam,
  VsatQuestion,
} from '../types/vsat';

export const VSAT_DRIVE = {
  folderUrl: 'https://drive.google.com/drive/folders/176RajzDBxOVn0XkCLeY560wJkR81SIZO',
  deId: '1z3nqCsp3taByx7db_40JxmCJgJfttqpj',
  loiGiaiId: '1I9MTCS3bcam4b-ha2ulS_l3uVFDWe3U5',
} as const;

export const VSAT_DE_PAGES: Record<string, number> = {
  '01': 1,
  '02': 12,
  '03': 23,
  '04': 35,
  '05': 47,
  '06': 59,
  '07': 71,
  '08': 82,
  '09': 94,
  '10': 106,
};

export const VSAT_LG_PAGES: Record<string, number> = {
  '01': 1,
  '02': 23,
  '03': 45,
  '04': 68,
  '05': 90,
  '06': 114,
  '07': 139,
  '08': 161,
  '09': 184,
  '10': 207,
};

const BUILTIN_VSAT_JSON = builtinRaw as unknown as Record<string, RawVsatExam>;

export const BUILTIN_EXAMS: VsatExam[] = Object.keys(BUILTIN_VSAT_JSON)
  .sort((a, b) => {
    const aVsat = a.startsWith('vsat-') ? 0 : 1;
    const bVsat = b.startsWith('vsat-') ? 0 : 1;
    if (aVsat !== bVsat) return aVsat - bVsat;
    return a.localeCompare(b);
  })
  .map((id, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const raw = BUILTIN_VSAT_JSON[id];
    const questions = Array.isArray(raw.questions) ? raw.questions : [];
    const dpMatch = id.match(/^vsat-(\d{2})$/);
    return {
      id,
      num,
      isCustom: false,
      title: raw.title || `V-SAT 2027 · Đề tự luyện số ${num}`,
      subtitle: raw.subtitle || 'Môn Toán · 25 câu · 90 phút',
      tag: raw.tag || 'DPAD',
      durationMinutes: Number(raw.durationMinutes) || 90,
      questionCount: questions.length,
      maxScore: questions.length * 6,
      questions,
      dePage: dpMatch ? VSAT_DE_PAGES[dpMatch[1]] : undefined,
      lgPage: dpMatch ? VSAT_LG_PAGES[dpMatch[1]] : undefined,
    };
  });

export const MAX_IMPORT_QUESTIONS = 200;
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2MB

export function normalizeExamJson(rawInput: unknown, fallbackName?: string): VsatExam {
  if (!rawInput || typeof rawInput !== 'object') {
    throw new Error('File JSON không hợp lệ.');
  }
  const raw = rawInput as Partial<RawVsatExam>;
  if (!Array.isArray(raw.questions) || raw.questions.length === 0) {
    throw new Error('File JSON phải có mảng "questions" không rỗng.');
  }
  if (raw.questions.length > MAX_IMPORT_QUESTIONS) {
    throw new Error(`Đề thi tối đa ${MAX_IMPORT_QUESTIONS} câu hỏi.`);
  }

  const validTypes = new Set(['tf', 'mcq', 'match', 'short']);
  const sanitizedQuestions: VsatQuestion[] = raw.questions.map((q: VsatQuestion, i: number) => {
    if (!q || typeof q !== 'object' || !validTypes.has(q.type)) {
      throw new Error(`Câu ${i + 1}: sai trường "type" (chỉ hỗ trợ tf, mcq, match, short).`);
    }
    if (q.answer === undefined || q.answer === null) {
      throw new Error(`Câu ${i + 1}: thiếu trường "answer".`);
    }
    if (q.type === 'tf' && (!Array.isArray(q.items) || !Array.isArray(q.answer))) {
      throw new Error(`Câu ${i + 1}: dạng Đúng/Sai phải có mảng "items" và mảng "answer".`);
    }
    if (q.type === 'mcq' && !Array.isArray(q.options)) {
      throw new Error(`Câu ${i + 1}: dạng Trắc nghiệm phải có mảng "options".`);
    }
    if (
      q.type === 'match' &&
      (!Array.isArray(q.col1) || !Array.isArray(q.col2) || typeof q.answer !== 'object')
    ) {
      throw new Error(`Câu ${i + 1}: dạng Ghép cột phải có "col1", "col2" và đối tượng "answer".`);
    }
    const cleanImg = q.image ? safeImageUrl(String(q.image)) : undefined;
    return {
      ...q,
      image: cleanImg || undefined,
    };
  });

  const dur = Math.max(5, Math.min(300, Number(raw.durationMinutes) || 90));
  const n = sanitizedQuestions.length;
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    num: 'JSON',
    isCustom: true,
    title: String(raw.title || fallbackName || 'Đề V-SAT nhập từ JSON'),
    subtitle: String(raw.subtitle || `Môn Toán · ${n} câu · ${dur} phút`),
    tag: String(raw.tag || 'JSON'),
    durationMinutes: dur,
    questionCount: n,
    maxScore: n * 6,
    questions: sanitizedQuestions,
  };
}

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

/**
 * Generates a fresh 25-question V-SAT mock exam (9 TF + 6 MCQ + 5 Match + 5 Short)
 * sampled from all available visible exams.
 */
export function buildRandomVsatExam(exams: VsatExam[]): VsatExam {
  const pool = exams.filter((e) => !e.hidden).flatMap((e) => e.questions || []);
  const tf = pickRandom(pool.filter((q) => q.type === 'tf'), 9);
  const mcq = pickRandom(pool.filter((q) => q.type === 'mcq'), 6);
  const match = pickRandom(pool.filter((q) => q.type === 'match'), 5);
  const short = pickRandom(pool.filter((q) => q.type === 'short'), 5);
  const combined = [...tf, ...mcq, ...match, ...short].map((q, idx) => ({
    ...q,
    number: idx + 1,
    context: undefined, // avoid orphaned multi-question context when mixing
  }));
  return {
    id: `virtual-random-${Date.now()}`,
    num: 'MIX',
    isCustom: false,
    isVirtual: true,
    title: 'Đề trộn ngẫu nhiên V-SAT 2027',
    subtitle: `Môn Toán · ${combined.length} câu trộn · 90 phút`,
    tag: 'Ngẫu nhiên',
    durationMinutes: 90,
    questionCount: combined.length,
    maxScore: combined.length * 6,
    questions: combined,
  };
}

/**
 * Generates a focused practice exam for one specific V-SAT part.
 */
export function buildPartPracticeExam(
  exams: VsatExam[],
  partType: 'tf' | 'mcq' | 'match' | 'short',
  count = 10
): VsatExam {
  const labels: Record<typeof partType, string> = {
    tf: 'Phần I · Đúng / Sai',
    mcq: 'Phần II · Trắc nghiệm',
    match: 'Phần III · Ghép cột',
    short: 'Phần IV · Trả lời ngắn',
  };
  const pool = exams
    .filter((e) => !e.hidden)
    .flatMap((e) => e.questions || [])
    .filter((q) => q.type === partType);
  const picked = pickRandom(pool, count).map((q, idx) => ({
    ...q,
    number: idx + 1,
    context: undefined,
  }));
  const dur = Math.max(15, picked.length * 3);
  return {
    id: `virtual-part-${partType}-${Date.now()}`,
    num: partType.toUpperCase(),
    isCustom: false,
    isVirtual: true,
    title: `Luyện riêng ${labels[partType]}`,
    subtitle: `Môn Toán · ${picked.length} câu chọn lọc · ${dur} phút`,
    tag: 'Luyện dạng',
    durationMinutes: dur,
    questionCount: picked.length,
    maxScore: picked.length * 6,
    questions: picked,
  };
}

/**
 * Builds a review exam from all questions previously answered wrong/partial/blank.
 */
export function buildWrongReviewExam(
  exams: VsatExam[],
  attempts: AttemptRecord[],
  specificAttempt?: AttemptRecord
): VsatExam | null {
  const sourceAttempts = specificAttempt ? [specificAttempt] : attempts.slice(0, 15);
  const seen = new Set<string>();
  const picked: VsatQuestion[] = [];

  for (const att of sourceAttempts) {
    const ex = exams.find((e) => e.id === att.examId);
    if (!ex) continue;
    const graded = gradeVsat(ex, att.answers);
    graded.details.forEach((d, idx) => {
      if (d.status !== 'correct') {
        const q = ex.questions[idx];
        if (!q) return;
        const key = `${ex.id}#${d.num}`;
        if (!seen.has(key)) {
          seen.add(key);
          picked.push({ ...q, number: picked.length + 1 });
        }
      }
    });
    if (picked.length >= 25) break;
  }

  if (picked.length === 0) return null;
  const dur = Math.max(15, Math.min(90, picked.length * 4));
  return {
    id: `virtual-wrong-${Date.now()}`,
    num: 'ÔN',
    isCustom: false,
    isVirtual: true,
    title: specificAttempt
      ? `Ôn câu sai · ${specificAttempt.examTitle}`
      : `Sổ tay câu sai (${picked.length} câu)`,
    subtitle: `Môn Toán · ${picked.length} câu cần củng cố · ${dur} phút`,
    tag: 'Ôn câu sai',
    durationMinutes: dur,
    questionCount: picked.length,
    maxScore: picked.length * 6,
    questions: picked,
  };
}

// Lazy-loaded feedback jokes cache (keeps 626KB out of initial JS bundle)
let cachedJokes: Record<string, string[]> | null = null;
let lastJokeText = '';

export async function fetchJokeForBucket(bucketKey: string): Promise<string> {
  try {
    if (!cachedJokes) {
      const res = await fetch('/data/vsat_jokes_5000.json');
      if (res.ok) {
        cachedJokes = (await res.json()) as Record<string, string[]>;
      }
    }
    const pool = cachedJokes?.[bucketKey] ?? [];
    if (!pool.length) return '';
    if (pool.length === 1) return pool[0];
    let candidate = pool[Math.floor(Math.random() * pool.length)];
    if (candidate === lastJokeText) {
      candidate = pool[(pool.indexOf(candidate) + 1) % pool.length];
    }
    lastJokeText = candidate;
    return candidate;
  } catch {
    return '';
  }
}

export const SAMPLE_EXAM_TEMPLATE: RawVsatExam = {
  title: 'V-SAT 2027 · Đề kiểm tra mẫu',
  subtitle: 'Môn Toán · 4 câu mẫu · 15 phút',
  tag: 'Tự tạo',
  durationMinutes: 15,
  questions: [
    {
      number: 1,
      type: 'tf',
      stem: 'Cho hàm số $f(x) = x^2 - 4x + 3$. Xét tính đúng, sai của các mệnh đề sau:',
      items: [
        { label: 'a)', text: 'Đỉnh của parabol có tọa độ $(2; -1)$.' },
        { label: 'b)', text: 'Hàm số đồng biến trên khoảng $(-\\infty; 2)$.' },
        { label: 'c)', text: 'Phương trình $f(x) = 0$ có hai nghiệm phân biệt.' },
        { label: 'd)', text: 'Giá trị nhỏ nhất của hàm số trên $\\mathbb{R}$ bằng $-1$.' },
      ],
      answer: [true, false, true, true],
      explanation:
        'Ta có $f(x) = (x - 2)^2 - 1 \\ge -1$, đỉnh $I(2; -1)$, đồng biến trên $(2; +\\infty)$.',
    },
    {
      number: 2,
      type: 'mcq',
      stem: 'Giá trị của tích phân $I = \\int_0^1 (2x + 1)\\,dx$ bằng:',
      options: [
        { key: 'A', text: '$1$' },
        { key: 'B', text: '$2$' },
        { key: 'C', text: '$3$' },
        { key: 'D', text: '$4$' },
      ],
      answer: 'B',
      explanation: '$I = [x^2 + x]_0^1 = 1 + 1 = 2$.',
    },
    {
      number: 3,
      type: 'match',
      stem: 'Ghép mỗi biểu thức ở Cột I với giá trị tương ứng ở Cột II:',
      col1: [
        { id: '1', text: '$\\log_2 8$' },
        { id: '2', text: '$\\sin \\frac{\\pi}{2}$' },
        { id: '3', text: '$\\lim_{x \\to 0} \\frac{\\sin x}{x}$' },
        { id: '4', text: '$2^4$' },
      ],
      col2: [
        { key: 'A', text: '$1$' },
        { key: 'B', text: '$3$' },
        { key: 'C', text: '$16$' },
        { key: 'D', text: '$1$ (dạng giới hạn)' },
      ],
      answer: { '1': 'B', '2': 'A', '3': 'D', '4': 'C' },
    },
    {
      number: 4,
      type: 'short',
      stem: 'Tìm nghiệm dương của phương trình $x^2 - 5x + 6 = 0$ sao cho $x > 2$.',
      answer: '3',
      explanation: 'Phương trình có hai nghiệm $x = 2$ và $x = 3$. Chọn $x = 3$.',
    },
  ],
};

/**
 * Returns sorted list of distinct math topics present across visible exams.
 */
export function getAvailableTopics(exams: VsatExam[]): { topic: string; count: number }[] {
  const counts = new Map<string, number>();
  exams
    .filter((e) => !e.hidden)
    .forEach((e) =>
      (e.questions || []).forEach((q) => {
        if (q.topic) counts.set(q.topic, (counts.get(q.topic) || 0) + 1);
      })
    );
  return Array.from(counts.entries())
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Generates a topic-focused practice exam (default 10 questions).
 */
export function buildTopicPracticeExam(exams: VsatExam[], topic: string, count = 10): VsatExam {
  const pool = exams
    .filter((e) => !e.hidden)
    .flatMap((e) => e.questions || [])
    .filter((q) => q.topic === topic);
  const picked = pickRandom(pool, count).map((q, idx) => ({
    ...q,
    number: idx + 1,
    context: undefined,
  }));
  const dur = Math.max(15, picked.length * 3);
  return {
    id: `virtual-topic-${Date.now()}`,
    num: 'CĐ',
    isCustom: false,
    isVirtual: true,
    title: `Luyện chuyên đề: ${topic}`,
    subtitle: `Môn Toán · ${picked.length} câu · ${dur} phút`,
    tag: 'Chuyên đề',
    durationMinutes: dur,
    questionCount: picked.length,
    maxScore: picked.length * 6,
    questions: picked,
  };
}

/**
 * Generates a quick 15-minute mini mock exam (8 questions: 2 TF + 3 MCQ + 1 Match + 2 Short).
 */
export function buildMiniExam(exams: VsatExam[]): VsatExam {
  const pool = exams.filter((e) => !e.hidden).flatMap((e) => e.questions || []);
  const combined = [
    ...pickRandom(pool.filter((q) => q.type === 'tf'), 2),
    ...pickRandom(pool.filter((q) => q.type === 'mcq'), 3),
    ...pickRandom(pool.filter((q) => q.type === 'match'), 1),
    ...pickRandom(pool.filter((q) => q.type === 'short'), 2),
  ].map((q, idx) => ({
    ...q,
    number: idx + 1,
    context: undefined,
  }));
  return {
    id: `virtual-mini-${Date.now()}`,
    num: '15P',
    isCustom: false,
    isVirtual: true,
    title: 'Đề mini V-SAT 15 phút',
    subtitle: `Môn Toán · ${combined.length} câu nhanh · 15 phút`,
    tag: 'Mini 15p',
    durationMinutes: 15,
    questionCount: combined.length,
    maxScore: combined.length * 6,
    questions: combined,
  };
}

/**
 * Quick Word/Text parser: converts structured Vietnamese exam text ("Câu 1: ... A. ... B. ... Đáp án: A")
 * into a RawVsatExam ready to import in ExamEditorModal.
 */
export function parsePlainTextExam(rawText: string, title = 'Đề nhập nhanh từ văn bản'): RawVsatExam {
  const blocks = rawText
    .replace(/\r\n/g, '\n')
    .split(/(?=^\s*Câu\s+\d+\s*[:.])/im)
    .map((b) => b.trim())
    .filter(Boolean);

  const questions: VsatQuestion[] = [];
  blocks.forEach((blk, idx) => {
    const cleanBlk = blk.replace(/^Câu\s+\d+\s*[:.]\s*/i, '').trim();
    const expMatch = cleanBlk.match(/(?:^|\n)\s*Lời\s*giải\s*:\s*([\s\S]*)$/i);
    const explanation = expMatch ? expMatch[1].trim() : undefined;
    const withoutExp = expMatch ? cleanBlk.slice(0, expMatch.index).trim() : cleanBlk;

    const ansMatch = withoutExp.match(/(?:^|\n)\s*Đáp\s*án\s*:\s*([^\n]+)/i);
    const ansRaw = ansMatch ? ansMatch[1].trim() : '';
    const body = ansMatch ? withoutExp.slice(0, ansMatch.index).trim() : withoutExp;

    // Detect MCQ (A. B. C. D.)
    const optMatches = [...body.matchAll(/(?:^|\n)\s*([A-D])[.)]\s*([^\n]+)/g)];
    if (optMatches.length >= 2) {
      const stem = body.slice(0, optMatches[0].index).trim();
      questions.push({
        number: idx + 1,
        type: 'mcq',
        stem: stem || 'Chọn phương án đúng:',
        options: optMatches.map((m) => ({ key: m[1].toUpperCase(), text: m[2].trim() })),
        answer: (ansRaw.match(/[A-D]/i)?.[0] || 'A').toUpperCase(),
        explanation,
      });
      return;
    }

    // Detect TF (a) b) c) d))
    const tfMatches = [...body.matchAll(/(?:^|\n)\s*([a-d])\)\s*([^\n]+)/gi)];
    if (tfMatches.length >= 2) {
      const stem = body.slice(0, tfMatches[0].index).trim();
      const flags = (ansRaw.match(/[ĐSđsTFtf]/g) || []).map((ch) =>
        ch.toUpperCase() === 'Đ' || ch.toUpperCase() === 'T'
      );
      questions.push({
        number: idx + 1,
        type: 'tf',
        stem: stem || 'Xét tính đúng, sai của các mệnh đề sau:',
        items: tfMatches.map((m) => ({ label: `${m[1].toLowerCase()})`, text: m[2].trim() })),
        answer: tfMatches.map((_, i) => Boolean(flags[i])),
        explanation,
      });
      return;
    }

    // Fallback: Short answer
    questions.push({
      number: idx + 1,
      type: 'short',
      stem: body,
      answer: ansRaw || '0',
      explanation,
    });
  });

  if (questions.length === 0) {
    throw new Error('Không nhận diện được câu hỏi nào (hãy bắt đầu mỗi câu bằng "Câu 1: ...").');
  }
  return {
    title,
    subtitle: `Môn Toán · ${questions.length} câu · ${Math.max(15, questions.length * 3)} phút`,
    tag: 'Nhập nhanh',
    durationMinutes: Math.max(15, questions.length * 3),
    questions,
  };
}
