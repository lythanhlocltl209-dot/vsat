import { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  LayoutGrid,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { countAnswered, formatTime, isQuestionAnswered } from '../utils/grader';
import { safeDriveId } from '../utils/storage';
import type {
  ActiveExamState,
  AppSettings,
  VsatExam,
  VsatPartFilter,
} from '../types/vsat';
import { ModalDialog } from './ModalDialog';
import { QuestionCard } from './QuestionCard';

interface ExamRoomProps {
  exam: VsatExam;
  activeExam: ActiveExamState;
  settings: AppSettings;
  isAdmin: boolean;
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
  settings,
  isAdmin,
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
  const [adminRevealAnswers, setAdminRevealAnswers] = useState(false);

  const ua = activeExam.answers;
  const qs = exam.questions || [];
  const done = countAnswered(exam, ua);
  const pct = qs.length ? Math.round((done / qs.length) * 100) : 0;
  const urgent = activeExam.remainingSec <= 300;
  const warning = !urgent && activeExam.remainingSec <= 600;
  const timerStateCls = urgent ? 'urgent' : warning ? 'warn' : '';

  const visible = useMemo(
    () =>
      qs
        .map((q, idx) => ({
          q,
          idx,
          prevContext: idx > 0 ? qs[idx - 1].context ?? null : null,
        }))
        .filter((x) => vsatPart === 'all' || x.q.type === vsatPart),
    [qs, vsatPart]
  );

  // Group questions for desktop navigator palette
  const paletteGroups = useMemo(() => {
    const groups: { key: string; title: string; items: { num: string; answered: boolean }[] }[] = [
      { key: 'tf', title: 'Phần I · Đúng / Sai', items: [] },
      { key: 'mcq', title: 'Phần II · Trắc nghiệm', items: [] },
      { key: 'match', title: 'Phần III · Ghép cột', items: [] },
      { key: 'short', title: 'Phần IV · Trả lời ngắn', items: [] },
    ];
    qs.forEach((q, idx) => {
      const num = String(q.number || idx + 1);
      const answered = isQuestionAnswered(q, ua[num]);
      const g = groups.find((gr) => gr.key === q.type);
      if (g) g.items.push({ num, answered });
    });
    return groups.filter((g) => g.items.length > 0);
  }, [qs, ua]);

  const canShowPdf = isAdmin || settings.allowStudentPdfLinks;
  const deId = safeDriveId(settings.driveDeId);
  const pdfPreviewUrl =
    canShowPdf && exam.dePage && deId
      ? `https://drive.google.com/file/d/${deId}/preview#page=${exam.dePage}`
      : '';
  const pdfExternalUrl =
    canShowPdf && exam.dePage && deId
      ? `https://drive.google.com/file/d/${deId}/view`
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
          <div className="min-w-0 flex-1">
            <h1 className="room-title">{exam.title}</h1>
            <div className="text-[12.5px] mt-1" style={{ color: 'var(--mu)' }}>
              {exam.subtitle} · {settings.brandSub}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isAdmin && (
              <button
                type="button"
                className={`btn btn-sm ${adminRevealAnswers ? 'btn-warn-soft' : 'btn-secondary'}`}
                onClick={() => setAdminRevealAnswers((prev) => !prev)}
                aria-pressed={adminRevealAnswers}
              >
                {adminRevealAnswers ? (
                  <>
                    <EyeOff size={14} aria-hidden="true" /> Ẩn đáp án
                  </>
                ) : (
                  <>
                    <Eye size={14} aria-hidden="true" /> Hiện đáp án (Admin)
                  </>
                )}
              </button>
            )}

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

            <button type="button" className="btn btn-secondary btn-sm" onClick={onNavigateExams}>
              <ArrowLeft size={14} aria-hidden="true" /> Kho đề
            </button>
          </div>
        </div>

        <div className="room-grid">
          <div className="min-w-0">
            <div className="part-bar">
              <div className="part-pills no-scrollbar" role="tablist" aria-label="Lọc theo phần">
                {PART_TABS.map((tab) => {
                  const count =
                    tab.key === 'all'
                      ? qs.length
                      : qs.filter((q) => q.type === tab.key).length;
                  if (tab.key !== 'all' && count === 0) return null;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={vsatPart === tab.key}
                      className={`pill ${vsatPart === tab.key ? 'active' : ''}`}
                      onClick={() => setVsatPart(tab.key)}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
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
                  revealAnswer={isAdmin && adminRevealAnswers}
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
            <div className={`timer-box ${timerStateCls}`}>
              <div>
                <div className="timer-lbl">
                  {activeExam.paused ? 'Đang tạm dừng' : 'Thời gian còn lại'}
                </div>
                <div className="timer-val">{formatTime(activeExam.remainingSec)}</div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onTogglePause}>
                {activeExam.paused ? (
                  <>
                    <Play size={13} aria-hidden="true" /> Tiếp tục
                  </>
                ) : (
                  <>
                    <Pause size={13} aria-hidden="true" /> Tạm dừng
                  </>
                )}
              </button>
            </div>

            <div className="progress-wrap">
              <div className="progress-row">
                <span>Tiến độ làm bài</span>
                <strong>
                  {done}/{qs.length} ({pct}%)
                </strong>
              </div>
              <div className="progress-track">
                <div
                  className={`progress-fill ${pct === 100 ? 'is-ok' : ''}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="pal-groups" aria-label="Bảng chọn câu hỏi">
              {paletteGroups.map((g) => {
                const gDone = g.items.filter((i) => i.answered).length;
                return (
                  <div key={g.key}>
                    <div className="flex items-center justify-between pal-group-label">
                      <span>{g.title}</span>
                      <span>
                        {gDone}/{g.items.length}
                      </span>
                    </div>
                    <div className="pal-grid">
                      {g.items.map((it) => (
                        <button
                          key={it.num}
                          type="button"
                          className={`pal-btn ${it.answered ? 'done' : ''}`}
                          onClick={() => handleJumpQuestion(it.num)}
                          aria-label={`Đi tới câu ${it.num}${it.answered ? ' (đã trả lời)' : ''}`}
                        >
                          {it.num}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="side-actions">
              <button
                type="button"
                className="btn btn-primary min-h-[44px]"
                onClick={() => setShowSubmitModal(true)}
              >
                <Check size={16} aria-hidden="true" /> Nộp bài ({done}/{qs.length})
              </button>
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile & Tablet sticky bottom bar (< 1024px) */}
      <div className="mobile-exam-bar no-print" role="region" aria-label="Thanh thao tác làm bài">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border shrink-0 cursor-pointer"
            style={{
              borderColor: urgent ? 'var(--bad-bd)' : warning ? 'var(--warn-bd)' : 'var(--ltl-bd)',
              background: urgent ? 'var(--bad-bg)' : warning ? 'var(--warn-bg)' : 'var(--pri-soft)',
              color: urgent ? 'var(--bad)' : warning ? 'var(--warn)' : 'var(--pri)',
            }}
            aria-label={activeExam.paused ? 'Tiếp tục tính giờ' : 'Tạm dừng tính giờ'}
          >
            {activeExam.paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <div className="leading-tight">
            <div
              className="text-[17px] font-extrabold tabular-nums"
              style={{ color: urgent ? 'var(--bad)' : warning ? 'var(--warn)' : 'var(--pri)' }}
            >
              {formatTime(activeExam.remainingSec)}
            </div>
            <div className="text-[11px] font-semibold" style={{ color: 'var(--mu)' }}>
              {activeExam.paused ? 'Tạm dừng' : `${done}/${qs.length} câu (${pct}%)`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            className="btn btn-secondary min-h-[42px] px-3"
            onClick={() => setShowPaletteSheet(true)}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            <span>Bảng câu</span>
          </button>
          <button
            type="button"
            className="btn btn-primary min-h-[42px] px-3.5"
            onClick={() => setShowSubmitModal(true)}
          >
            <Check size={15} aria-hidden="true" />
            <span>Nộp bài</span>
          </button>
        </div>
      </div>

      {/* Mobile Question Palette Native Sheet */}
      <ModalDialog
        open={showPaletteSheet}
        onClose={() => setShowPaletteSheet(false)}
        ariaLabel="Bảng chọn câu hỏi"
        variant="sheet"
      >
        <div className="flex items-center justify-between gap-2 pb-3 mb-3" style={{ borderBottom: '1px solid var(--bd)' }}>
          <div>
            <h1 className="m-0 text-[16px] font-extrabold" style={{ color: 'var(--tx)' }}>
              Bảng câu hỏi ({done}/{qs.length})
            </h1>
            <div className="text-[12px]" style={{ color: 'var(--mu)' }}>
              Chạm số câu để chuyển nhanh · Nền xanh là đã trả lời
            </div>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => setShowPaletteSheet(false)}
            aria-label="Đóng bảng câu hỏi"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="progress-track mb-4">
          <div
            className={`progress-fill ${pct === 100 ? 'is-ok' : ''}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="space-y-3">
          {paletteGroups.map((g) => (
            <div key={g.key}>
              <div className="pal-group-label">{g.title}</div>
              <div className="pal-grid">
                {g.items.map((it) => (
                  <button
                    key={it.num}
                    type="button"
                    className={`pal-btn ${it.answered ? 'done' : ''}`}
                    onClick={() => handleJumpQuestion(it.num)}
                  >
                    {it.num}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 mt-4 pt-3" style={{ borderTop: '1px solid var(--bd)' }}>
          <button type="button" className="btn btn-secondary min-h-[44px]" onClick={onTogglePause}>
            {activeExam.paused ? (
              <>
                <Play size={15} /> Tiếp tục giờ
              </>
            ) : (
              <>
                <Pause size={15} /> Tạm dừng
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
            <Check size={15} /> Nộp bài
          </button>
        </div>
      </ModalDialog>

      {/* Submit Confirmation Native Dialog */}
      <ModalDialog
        open={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        ariaLabelledBy="submit-modal-title"
      >
        <h1 id="submit-modal-title" className="dialog-title">
          Xác nhận nộp bài?
        </h1>
        <p className="m-0 mb-5 text-[14.5px]" style={{ color: 'var(--tx-2)' }}>
          Bạn đã trả lời <strong>{done}/{qs.length}</strong> câu hỏi ({pct}%).{' '}
          {done < qs.length
            ? `Còn ${qs.length - done} câu chưa trả lời. `
            : 'Bạn đã hoàn thành toàn bộ câu hỏi! '}
          Hệ thống sẽ chấm điểm tự động ngay sau khi nộp và cho phép xuất phiếu kết quả PDF.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="btn btn-secondary"
            autoFocus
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
      </ModalDialog>
    </>
  );
}
