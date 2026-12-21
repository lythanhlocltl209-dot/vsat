import { useState } from 'react';
import { Copy, KeyRound, X } from 'lucide-react';
import type { VsatExam, VsatPartFilter, VsatQuestion } from '../types/vsat';
import { MathText } from './MathText';
import { ModalDialog } from './ModalDialog';

interface AnswerKeyModalProps {
  exam: VsatExam | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

function formatShortAnswerKey(q: VsatQuestion): string {
  if (q.type === 'tf') {
    return (q.items || [])
      .map((it, si) => `${it.label || `${si + 1})`} ${q.answer[si] ? 'Đ' : 'S'}`)
      .join(' · ');
  }
  if (q.type === 'mcq') return String(q.answer).toUpperCase();
  if (q.type === 'match') {
    return (q.col1 || [])
      .map((c) => `${c.id}-${q.answer[String(c.id)] || '—'}`)
      .join(' · ');
  }
  return String(q.answer);
}

export function AnswerKeyModal({ exam, onClose, onNotify }: AnswerKeyModalProps) {
  const [part, setPart] = useState<VsatPartFilter>('all');

  const qs = exam?.questions || [];
  const filtered = qs
    .map((q, idx) => ({ q, num: Number(q.number || idx + 1) }))
    .filter((item) => part === 'all' || item.q.type === part);

  const handleCopySummary = async () => {
    if (!exam) return;
    const lines = [
      `ĐÁP ÁN: ${exam.title} (${exam.questionCount} câu)`,
      ...qs.map((q, idx) => `Câu ${q.number || idx + 1}: ${formatShortAnswerKey(q)}`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onNotify('Đã sao chép bảng đáp án vào bộ nhớ tạm.');
    } catch {
      onNotify('Không thể tự động sao chép trên trình duyệt này.');
    }
  };

  return (
    <ModalDialog
      open={Boolean(exam)}
      onClose={onClose}
      ariaLabelledBy="answer-key-title"
      variant="lg"
    >
      {exam && (
        <div>
          <div className="flex items-start justify-between gap-3 pb-3 mb-4" style={{ borderBottom: '1px solid var(--bd)' }}>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="chip chip-warn">
                  <KeyRound size={11} aria-hidden="true" /> Đáp án Admin
                </span>
                <span className="chip chip-neutral">{exam.questionCount} câu</span>
              </div>
              <h1 id="answer-key-title" className="dialog-title !mb-0">
                {exam.title}
              </h1>
            </div>
            <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Đóng">
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="part-pills !w-auto no-scrollbar" role="tablist" aria-label="Lọc đáp án theo phần">
              {(
                [
                  { k: 'all', l: 'Tất cả' },
                  { k: 'tf', l: 'Đ/S' },
                  { k: 'mcq', l: 'Trắc nghiệm' },
                  { k: 'match', l: 'Ghép cột' },
                  { k: 'short', l: 'TLN' },
                ] as { k: VsatPartFilter; l: string }[]
              ).map((t) => (
                <button
                  key={t.k}
                  type="button"
                  role="tab"
                  aria-selected={part === t.k}
                  className={`pill ${part === t.k ? 'active' : ''}`}
                  onClick={() => setPart(t.k)}
                >
                  {t.l}
                </button>
              ))}
            </div>

            <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopySummary}>
              <Copy size={14} aria-hidden="true" /> Sao chép bảng đáp án
            </button>
          </div>

          <div className="space-y-3 max-h-[58dvh] overflow-y-auto pr-1">
            {filtered.map(({ q, num }) => (
              <div
                key={num}
                className="rounded-xl p-3.5"
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--bd)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span
                    className="font-bold text-[0.92rem]"
                    style={{ fontFamily: 'var(--font-serif)', color: 'var(--pri)' }}
                  >
                    Câu {num}:[LTL]
                  </span>
                  <span className="chip chip-ok">{formatShortAnswerKey(q)}</span>
                </div>
                <div className="text-[13.5px] leading-relaxed" style={{ color: 'var(--tx)' }}>
                  <MathText text={q.stem || ''} as="div" />
                </div>
                {q.explanation && (
                  <div
                    className="mt-2 pt-2 text-[13px]"
                    style={{
                      borderTop: '1px dashed var(--bd-strong)',
                      color: 'var(--tx-2)',
                    }}
                  >
                    <strong style={{ color: 'var(--brand)' }}>Lời giải: </strong>
                    <MathText text={q.explanation} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end mt-4 pt-3" style={{ borderTop: '1px solid var(--bd)' }}>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Đóng
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
