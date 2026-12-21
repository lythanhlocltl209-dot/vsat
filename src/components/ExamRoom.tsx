import { useCallback, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  FileText,
  LayoutGrid,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { VSAT_DRIVE } from '../data/exams';
import { countAnswered, formatTime, isQuestionAnswered } from '../utils/grader';
import type { ActiveExamState, VsatExam, VsatPartFilter } from '../types/vsat';
import { QuestionCard } from './QuestionCard';

interface ExamRoomProps {
  exam: VsatExam;
  activeExam: ActiveExamState;
  onNavigateExams: () => void;
  onSetTf: (qNum: string, subIndex: string, val: boolean) => void;
  onSetMcq: (qNum: string, val: string) => void;
  onSetMatch: (qNum: string, col1Id: string, val: string) => void;
  onSetShort: (qNum: string, val: string) => void;
  onTogglePause: () => void;
  onSubmitExam: () => void;
}

const PART_TABS: { key: VsatPartFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'tf', label: 'Phần I · Đ/S' },
  { key: 'mcq', label: 'Phần II · TN' },
  { key: 'match', label: 'Phần III · Ghép' },
  { key: 'short', label: 'Phần IV · TLN' },
];

export function ExamRoom({
  exam,
  activeExam,
  onNavigateExams,
  onSetTf,
  onSetMcq,
  onSetMatch,
  onSetShort,
  onTogglePause,
  onSubmitExam,
}: ExamRoomProps) {
  const [vsatPart, setVsatPart] = useState<VsatPartFilter>('all');
  const [showPdfDrawer, setShowPdfDrawer] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showPaletteSheet, setShowPaletteSheet] = useState(false);

  const ua = activeExam.answers;
  const qs = exam.questions || [];
  const done = countAnswered(exam, ua);
  const pct = qs.length ? Math.round((done / qs.length) * 100) : 0;
  const urgent = activeExam.remainingSec <= 300;

  const visible = qs
    .map((q, idx) => ({
      q,
      idx,
      prevContext: idx > 0 ? qs[idx - 1].context ?? null : null,
    }))
    .filter((x) => vsatPart === 'all' || x.q.type === vsatPart);

  const pdfPreviewUrl = exam.dePage
    ? `https://drive.google.com/file/d/${VSAT_DRIVE.deId}/preview#page=${exam.dePage}`
    : '';
  const pdfExternalUrl = exam.dePage
    ? `https://drive.google.com/file/d/${VSAT_DRIVE.deId}/view`
    : '';

  const handleJumpQuestion = useCallback(
    (numStr: string) => {
      setShowPaletteSheet(false);
      if (vsatPart !== 'all') {
        setVsatPart('all');
        requestAnimationFrame(() => {
          setTimeout(() => {
            const card = document.getElementById(`qcard-${numStr}`);
            if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 40);
        });
      } else {
        const card = document.getElementById(`qcard-${numStr}`);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [vsatPart]
  );

  return (
    <>
      <main className="container container-exam">
        <div className="room-topbar">
          <div className="min-w-0">
            <h1 className="room-title">{exam.title}</h1>
            <div className="text-[12.5px] mt-0.5" style={{ color: 'var(--mu)' }}>
              {exam.subtitle} · Lý Vân Phong – LTL
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {pdfPreviewUrl && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowPdfDrawer((prev) => !prev)}
              >
                <FileText size={14} aria-hidden="true" />
                {showPdfDrawer ? 'Ẩn PDF gốc' : 'Xem PDF gốc'}
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onNavigateExams}
            >
              <ArrowLeft size={14} aria-hidden="true" /> Kho đề
            </button>
          </div>
        </div>

        <div className="room-grid">
          <div className="min-w-0">
            <div className="part-bar">
              <div className="part-pills no-scrollbar" role="tablist" aria-label="Lọc theo phần">
                {PART_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={vsatPart === tab.key}
                    className={`pill ${vsatPart === tab.key ? 'active' : ''}`}
                    onClick={() => setVsatPart(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {pdfPreviewUrl && showPdfDrawer && (
              <div className="pdf-drawer">
                <div className="pdf-drawer-bar">
                  <span>Đề PDF gốc (trang {exam.dePage})</span>
                  <a
                    href={pdfExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline"
                    style={{ color: 'var(--pri)' }}
                  >
                    Mở tab mới <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </div>
                <iframe
                  className="pdf-frame"
                  src={pdfPreviewUrl}
                  title={`PDF gốc ${exam.title}`}
                  allow="autoplay"
                />
              </div>
            )}

            {visible.map((x) => {
              const qNum = String(x.q.number || x.idx + 1);
              return (
                <QuestionCard
                  key={`${exam.id}-${qNum}`}
                  question={x.q}
                  index={x.idx}
                  userAnswer={ua[qNum]}
                  gradeDetail={null}
                  prevContext={x.prevContext}
                  onSetTf={onSetTf}
                  onSetMcq={onSetMcq}
                  onSetMatch={onSetMatch}
                  onSetShort={onSetShort}
                />
              );
            })}
          </div>

          {/* Desktop sticky sidebar (>= 1024px) */}
          <aside className="side-panel side-panel-desktop" aria-label="Bảng điều khiển bài thi">
            <div className={`timer-box ${urgent ? 'urgent' : ''}`}>
              <div>
                <div className="timer-lbl">
                  {activeExam.paused ? 'Đang tạm dừng' : 'Thời gian còn lại'}
                </div>
                <div className="timer-val">{formatTime(activeExam.remainingSec)}</div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onTogglePause}
              >
                {activeExam.paused ? 'Tiếp tục' : 'Tạm dừng'}
              </button>
            </div>

            <div className="progress-wrap">
              <div className="progress-row">
                <span>Tiến độ làm bài</span>
                <strong>
                  {done}/{qs.length}
                </strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>

            <div className="pal-grid" aria-label="Bảng chọn câu hỏi">
              {qs.map((q, idx) => {
                const num = String(q.number || idx + 1);
                const answered = isQuestionAnswered(q, ua[num]);
                return (
                  <button
                    key={num}
                    type="button"
                    className={`pal-btn ${answered ? 'done' : ''}`}
                    onClick={() => handleJumpQuestion(num)}
                    aria-label={`Đi tới câu ${num}${answered ? ' (đã trả lời)' : ''}`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            <div className="side-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowSubmitModal(true)}
              >
                <Check size={16} aria-hidden="true" /> Nộp bài ({done}/{qs.length})
              </button>
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile & Tablet compact sticky bottom bar (< 1024px) */}
      <div className="mobile-exam-bar no-print" role="region" aria-label="Thanh thao tác làm bài">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border shrink-0"
            style={{
              borderColor: urgent ? 'var(--bad-bd)' : 'var(--ltl-bd)',
              background: urgent ? 'var(--bad-bg)' : 'var(--pri-soft)',
              color: urgent ? 'var(--bad)' : 'var(--pri)',
            }}
            aria-label={activeExam.paused ? 'Tiếp tục tính giờ' : 'Tạm dừng tính giờ'}
            title={activeExam.paused ? 'Tiếp tục' : 'Tạm dừng'}
          >
            {activeExam.paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <div className="leading-tight">
            <div
              className="text-[17px] font-extrabold tabular-nums"
              style={{ color: urgent ? 'var(--bad)' : 'var(--pri)' }}
            >
              {formatTime(activeExam.remainingSec)}
            </div>
            <div className="text-[11px] font-semibold" style={{ color: 'var(--mu)' }}>
              {activeExam.paused ? 'Tạm dừng' : `${done}/${qs.length} câu`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            className="btn btn-secondary min-h-[42px] !px-3"
            onClick={() => setShowPaletteSheet(true)}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            <span>Bảng câu</span>
          </button>
          <button
            type="button"
            className="btn btn-primary min-h-[42px] !px-3.5"
            onClick={() => setShowSubmitModal(true)}
          >
            <Check size={15} aria-hidden="true" />
            <span>Nộp bài</span>
          </button>
        </div>
      </div>

      {/* Mobile Question Palette Bottom Sheet */}
      {showPaletteSheet && (
        <div
          className="sheet-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Bảng chọn câu hỏi"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPaletteSheet(false);
          }}
        >
          <div className="sheet-panel">
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200">
              <div>
                <h2
                  className="m-0 text-[16px] font-bold"
                  style={{ fontFamily: 'var(--font-serif)', color: 'var(--pri)' }}
                >
                  Bảng câu hỏi ({done}/{qs.length})
                </h2>
                <div className="text-[12px]" style={{ color: 'var(--mu)' }}>
                  Chạm số câu để chuyển nhanh · Màu xanh là đã làm
                </div>
              </div>
              <button
                type="button"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600"
                onClick={() => setShowPaletteSheet(false)}
                aria-label="Đóng bảng câu hỏi"
              >
                <X size={18} />
              </button>
            </div>

            <div className="progress-track mb-3">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>

            <div className="pal-grid !px-0 !py-2">
              {qs.map((q, idx) => {
                const num = String(q.number || idx + 1);
                const answered = isQuestionAnswered(q, ua[num]);
                return (
                  <button
                    key={num}
                    type="button"
                    className={`pal-btn ${answered ? 'done' : ''}`}
                    onClick={() => handleJumpQuestion(num)}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                className="btn btn-secondary min-h-[44px]"
                onClick={onTogglePause}
              >
                {activeExam.paused ? (
                  <>
                    <Play size={15} /> Tiếp tục giờ
                  </>
                ) : (
                  <>
                    <Pause size={15} /> Tạm dừng giờ
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn btn-primary min-h-[44px]"
                onClick={() => {
                  setShowPaletteSheet(false);
                  setShowSubmitModal(true);
                }}
              >
                <Check size={15} /> Nộp bài ({done}/{qs.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSubmitModal(false);
          }}
        >
          <div className="modal-card">
            <h3 id="submit-modal-title" className="modal-title">
              Xác nhận nộp bài?
            </h3>
            <p className="m-0 mb-5 text-[14.5px]" style={{ color: 'var(--tx-2)' }}>
              Bạn đã trả lời <strong>{done}/{qs.length}</strong> câu hỏi. Hệ thống sẽ chấm điểm tự động thang 150 ngay sau khi nộp và cho phép xuất kết quả ra file PDF.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowSubmitModal(false)}
              >
                Tiếp tục làm
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setShowSubmitModal(false);
                  onSubmitExam();
                }}
              >
                Nộp &amp; Chấm điểm
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
