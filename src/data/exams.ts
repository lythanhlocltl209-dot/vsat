import builtinRaw from './builtinVsatData.json';
import type { RawVsatExam, VsatExam } from '../types/vsat';

export const VSAT_DRIVE = {
  folderUrl: 'https://drive.google.com/drive/folders/176RajzDBxOVn0XkCLeY560wJkR81SIZO',
  deId: '1z3nqCsp3taByx7db_40JxmCJgJfttqpj',
  loiGiaiId: '1I9MTCS3bcam4b-ha2ulS_l3uVFDWe3U5',
} as const;

const DE_PAGES: Record<string, number> = {
  '01': 1, '02': 12, '03': 23, '04': 35, '05': 47,
  '06': 59, '07': 71, '08': 82, '09': 94, '10': 106,
};
const LG_PAGES: Record<string, number> = {
  '01': 1, '02': 23, '03': 45, '04': 68, '05': 90,
  '06': 114, '07': 139, '08': 161, '09': 184, '10': 207,
};

const rawMap = builtinRaw as unknown as Record<string, RawVsatExam>;

export const BUILTIN_EXAMS: VsatExam[] = Object.keys(rawMap).sort().map((id, i) => {
  const num = String(i + 1).padStart(2, '0');
  const raw = rawMap[id];
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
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
    dePage: DE_PAGES[num],
    lgPage: LG_PAGES[num],
  };
});

export function normalizeExamJson(input: unknown, fallbackName?: string): VsatExam {
  const raw = input as Partial<RawVsatExam> | null;
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.questions) || raw.questions.length === 0) {
    throw new Error('File JSON phải là đối tượng có mảng "questions" không rỗng.');
  }

  raw.questions.forEach((q, i) => {
    if (!q || !['tf', 'mcq', 'match', 'short'].includes(q.type) || q.answer == null) {
      throw new Error(`Câu ${i + 1}: thiếu/sai "type" hoặc "answer".`);
    }
    if (q.type === 'tf' && (!Array.isArray(q.items) || !Array.isArray(q.answer))) {
      throw new Error(`Câu ${i + 1}: Đúng/Sai cần mảng "items" và "answer".`);
    }
    if (q.type === 'mcq' && !Array.isArray(q.options)) {
      throw new Error(`Câu ${i + 1}: Trắc nghiệm cần mảng "options".`);
    }
    if (q.type === 'match' && (!Array.isArray(q.col1) || !Array.isArray(q.col2) || typeof q.answer !== 'object')) {
      throw new Error(`Câu ${i + 1}: Ghép cột cần "col1", "col2" và "answer".`);
    }
  });

  const dur = Number(raw.durationMinutes) || 90;
  const n = raw.questions.length;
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
    questions: raw.questions,
  };
}
