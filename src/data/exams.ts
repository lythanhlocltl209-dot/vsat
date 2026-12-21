import builtinRaw from './builtinVsatData.json';
import type { RawVsatExam, VsatExam, VsatQuestion } from '../types/vsat';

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

export function normalizeExamJson(rawInput: unknown, fallbackName?: string): VsatExam {
  if (!rawInput || typeof rawInput !== 'object') {
    throw new Error('File JSON không hợp lệ.');
  }
  const raw = rawInput as Partial<RawVsatExam>;
  if (!Array.isArray(raw.questions) || raw.questions.length === 0) {
    throw new Error('File JSON phải có mảng "questions" không rỗng.');
  }

  const validTypes = new Set(['tf', 'mcq', 'match', 'short']);
  raw.questions.forEach((q: VsatQuestion, i: number) => {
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
    if (q.type === 'match' && (!Array.isArray(q.col1) || !Array.isArray(q.col2) || typeof q.answer !== 'object')) {
      throw new Error(`Câu ${i + 1}: dạng Ghép cột phải có "col1", "col2" và đối tượng "answer".`);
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
      explanation: 'Ta có $f(x) = (x - 2)^2 - 1 \\ge -1$, đỉnh $I(2; -1)$, đồng biến trên $(2; +\\infty)$.',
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

