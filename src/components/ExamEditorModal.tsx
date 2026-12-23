import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Save, X } from 'lucide-react';
import { normalizeExamJson, parsePlainTextExam, SAMPLE_EXAM_TEMPLATE } from '../data/exams';
import { MathText } from './MathText';
import type { ExamOverride, VsatExam } from '../types/vsat';
import { ModalDialog } from './ModalDialog';

interface ExamEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  exam: VsatExam | null;
  defaultDuration: number;
  onClose: () => void;
  onCreateExam: (exam: VsatExam) => void;
  onSaveEdit: (examId: string, isCustom: boolean, patch: ExamOverride) => void;
}

export function ExamEditorModal({
  open,
  mode,
  exam,
  defaultDuration,
  onClose,
  onCreateExam,
  onSaveEdit,
}: ExamEditorModalProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [tag, setTag] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [hidden, setHidden] = useState(false);
  const [questionsJson, setQuestionsJson] = useState('');
  const [error, setError] = useState('');
  const [quickText, setQuickText] = useState('');
  const [showQuickImport, setShowQuickImport] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (mode === 'create' || !exam) {
      setTitle(SAMPLE_EXAM_TEMPLATE.title || 'Đề V-SAT mới');
      setSubtitle(SAMPLE_EXAM_TEMPLATE.subtitle || `Môn Toán · ${defaultDuration} phút`);
      setTag(SAMPLE_EXAM_TEMPLATE.tag || 'Tự tạo');
      setDurationMinutes(defaultDuration);
      setHidden(false);
      setQuestionsJson(JSON.stringify(SAMPLE_EXAM_TEMPLATE.questions, null, 2));
    } else {
      setTitle(exam.title);
      setSubtitle(exam.subtitle);
      setTag(exam.tag);
      setDurationMinutes(exam.durationMinutes);
      setHidden(Boolean(exam.hidden));
      setQuestionsJson(JSON.stringify(exam.questions, null, 2));
    }
  }, [open, mode, exam, defaultDuration]);

  const handleSave = () => {
    setError('');
    let parsedQuestions: unknown;
    try {
      parsedQuestions = JSON.parse(questionsJson);
    } catch {
      setError('Cú pháp JSON câu hỏi chưa hợp lệ. Hãy kiểm tra dấu phẩy, ngoặc kép và dấu \\\\ trong công thức LaTeX.');
      return;
    }

    const dur = Math.max(5, Math.min(300, Number(durationMinutes) || defaultDuration));
    let validated: VsatExam;
    try {
      validated = normalizeExamJson({
        title: title.trim() || 'Đề V-SAT Toán',
        subtitle: subtitle.trim(),
        tag: tag.trim() || 'JSON',
        durationMinutes: dur,
        questions: Array.isArray(parsedQuestions) ? parsedQuestions : [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cấu trúc đề thi chưa hợp lệ.');
      return;
    }

    if (mode === 'create' || !exam) {
      onCreateExam({
        ...validated,
        hidden,
      });
    } else {
      onSaveEdit(exam.id, exam.isCustom, {
        title: title.trim() || exam.title,
        subtitle: subtitle.trim() || `Môn Toán · ${validated.questionCount} câu · ${dur} phút`,
        tag: tag.trim() || exam.tag,
        durationMinutes: dur,
        questions: validated.questions,
        hidden,
      });
    }
    onClose();
  };

  let liveCount = 0;
  let jsonValid = false;
  try {
    const p = JSON.parse(questionsJson);
    if (Array.isArray(p) && p.length > 0) {
      liveCount = p.length;
      jsonValid = true;
    }
  } catch {
    jsonValid = false;
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      ariaLabelledBy="exam-editor-title"
      variant="lg"
      lightDismiss={false}
    >
      <div className="flex items-start justify-between gap-2 pb-3 mb-4" style={{ borderBottom: '1px solid var(--bd)' }}>
        <div>
          <h1 id="exam-editor-title" className="dialog-title !mb-0">
            {mode === 'create' ? 'Tạo đề thi JSON mới' : `Chỉnh sửa: ${exam?.title || ''}`}
          </h1>
          <p className="m-0 mt-1 text-[12.5px]" style={{ color: 'var(--mu)' }}>
            {mode === 'create'
              ? 'Đã nạp sẵn 4 câu mẫu đủ 4 dạng (Đ/S, Trắc nghiệm, Ghép cột, TLN) để bạn chỉnh sửa nhanh.'
              : exam?.isCustom
                ? 'Thay đổi lưu trực tiếp vào đề JSON này.'
                : 'Thay đổi lưu dưới dạng bản ghi đè (override), có thể khôi phục đề gốc bất kỳ lúc nào.'}
          </p>
        </div>
        <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Đóng">
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="ed-title" className="field-label">
              Tiêu đề đề thi
            </label>
            <input
              id="ed-title"
              type="text"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="ed-sub" className="field-label">
              Phụ đề / Mô tả ngắn
            </label>
            <input
              id="ed-sub"
              type="text"
              className="input"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label htmlFor="ed-tag" className="field-label">
              Nhãn (Tag)
            </label>
            <input
              id="ed-tag"
              type="text"
              className="input"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="ed-dur" className="field-label">
              Thời gian (phút)
            </label>
            <input
              id="ed-dur"
              type="number"
              min={5}
              max={300}
              className="input"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
            />
          </div>
          <label
            className="flex items-center gap-2 min-h-[42px] px-3 rounded-xl border text-[13px] font-semibold cursor-pointer"
            style={{
              borderColor: 'var(--bd-strong)',
              background: 'var(--surface-2)',
              color: 'var(--tx-2)',
            }}
          >
            <input
              type="checkbox"
              className="w-4 h-4"
              checked={hidden}
              onChange={(e) => setHidden(e.target.checked)}
            />
            Ẩn khỏi học sinh
          </label>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label htmlFor="ed-json" className="field-label !mb-0">
              Mảng câu hỏi JSON (<code>questions</code>)
            </label>
            {jsonValid ? (
              <span className="inline-flex items-center gap-1 text-[12px] font-bold" style={{ color: 'var(--ok)' }}>
                <CheckCircle2 size={13} aria-hidden="true" /> {liveCount} câu · Tối đa {liveCount * 6}đ
              </span>
            ) : (
              <span className="text-[12px] font-bold" style={{ color: 'var(--bad)' }}>
                Chưa đúng định dạng mảng JSON
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowQuickImport((v) => !v)}
            >
              {showQuickImport ? 'Ẩn nhập nhanh Word/Text' : 'Nhập nhanh từ văn bản Word/Text'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowPreview((v) => !v)}
            >
              {showPreview ? 'Ẩn xem trước KaTeX' : 'Xem trước KaTeX trực tiếp'}
            </button>
          </div>
          {showQuickImport && (
            <div className="mb-3 p-3 rounded-xl space-y-2" style={{ background: 'var(--bg-2)', border: '1px solid var(--bd)' }}>
              <div className="text-[12px]" style={{ color: 'var(--mu)' }}>
                Dán văn bản mẫu dạng: <code>Câu 1: ... A. ... B. ... Đáp án: A</code> rồi bấm Chuyển sang JSON.
              </div>
              <textarea
                className="input min-h-[90px] text-[12.5px]"
                placeholder="Câu 1: Giá trị của $\\log_2 8$ là:
A. 2
B. 3
C. 4
D. 8
Đáp án: B"
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  try {
                    const parsed = parsePlainTextExam(quickText, title || 'Đề nhập nhanh');
                    setQuestionsJson(JSON.stringify(parsed.questions, null, 2));
                    setShowQuickImport(false);
                    setError('');
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Không thể phân tích văn bản.');
                  }
                }}
              >
                Chuyển văn bản sang JSON
              </button>
            </div>
          )}
          {showPreview && (() => {
            try {
              const arr = JSON.parse(questionsJson);
              const first = Array.isArray(arr) ? arr[0] : null;
              if (!first) return null;
              return (
                <div className="mb-3 p-3 rounded-xl text-[13px]" style={{ background: 'var(--bg-2)', border: '1px solid var(--bd)' }}>
                  <div className="text-[11px] font-bold mb-1" style={{ color: 'var(--brand)' }}>
                    Xem trước Câu 1 ({arr.length} câu hợp lệ):
                  </div>
                  <MathText text={String(first.stem || '')} as="div" />
                </div>
              );
            } catch {
              return (
                <div className="mb-3 p-2.5 rounded-xl text-[12px]" style={{ background: 'var(--bg-2)', color: 'var(--bad)' }}>
                  JSON đang lỗi cú pháp — chưa thể xem trước KaTeX.
                </div>
              );
            }
          })()}
          <textarea
            id="ed-json"
            className="textarea"
            rows={13}
            spellCheck={false}
            value={questionsJson}
            onChange={(e) => {
              setQuestionsJson(e.target.value);
              if (error) setError('');
            }}
          />
        </div>

        {error && (
          <div className="alert-box error" role="alert">
            <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 mt-5 pt-3" style={{ borderTop: '1px solid var(--bd)' }}>
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Hủy
        </button>
        <button type="button" className="btn btn-primary" onClick={handleSave}>
          <Save size={15} aria-hidden="true" />
          {mode === 'create' ? 'Thêm vào kho đề' : 'Lưu thay đổi'}
        </button>
      </div>
    </ModalDialog>
  );
}
