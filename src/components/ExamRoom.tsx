import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Pause,
  PenTool,
  Play,
  SlidersHorizontal,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import {
  countAnswered,
  formatTime,
  getIncompleteQuestions,
  isQuestionAnswered,
} from '../utils/grader';
import { FormulaDrawer } from './FormulaDrawer';
import { ScratchpadModal } from './ScratchpadModal';
import type { ChallengeInfo } from '../utils/exportUtils';
import { safeDriveId } from '../utils/storage';
import type {
  ActiveExamState,
  AppSettings,
  FontScale,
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
  zenMode: boolean;
  onToggleZenMode: () => void;
  onTogglePause: () => void;
  challenge?: ChallengeInfo | null;
  onToggleFlag: (qNum: string) => void;
  onToggleEliminate: (qNum: string, key: string) => void;
  onClearAnswer: (qNum: string) => void;
  onTogglePracticeMode: () => void;
  onToggleUntimed: () => void;
  fontScale?: FontScale;
  onCycleFontScale?: () => void;
  onNotify: (msg: string) => void;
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
  zenMode,
  onToggleZenMode,
  onTogglePause,
  challenge,
  onToggleFlag,
  onToggleEliminate,
  onClearAnswer,
  onTogglePracticeMode,
  onToggleUntimed,
  fontScale,
  onCycleFontScale,
  onNotify,
  onSubmitExam,
}: ExamRoomProps) {
  const [vsatPart, setVsatPart] = useState<VsatPartFilter>('all');
  const [singleMode, setSingleMode] = useState(false);
  const [singleIdx, setSingleIdx] = useState(0);
  const [hideTimer, setHideTimer] = useState(false);
  const [showMobileTools, setShowMobileTools] = useState(false);
  const [showPdfDrawer, setShowPdfDrawer] = useState(false);
  const [showFormulaDrawer, setShowFormulaDrawer] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showPaletteSheet, setShowPaletteSheet] = useState(false);
  const [adminRevealAnswers, setAdminRevealAnswers] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const flaggedSet = useMemo(() => new Set(activeExam.flagged || []), [activeExam.flagged]);
  const incompleteList = useMemo(() => getIncompleteQuestions(exam, activeExam.answers), [exam, activeExam.answers]);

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
      setShowSubmitModal(false);
      if (singleMode) {
        const targetIdx = qs.findIndex((q, i) => String(q.number || i + 1) === numStr);
        if (targetIdx >= 0) {
          setVsatPart('all');
          setSingleIdx(targetIdx);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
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
    [vsatPart, singleMode, qs]
  );

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Preload next question image in single-question mode
  useEffect(() => {
    if (!singleMode) return;
    const nextQ = visible[singleIdx + 1]?.q;
    if (nextQ?.image) {
      const img = new Image();
      img.src = nextQ.image;
    }
  }, [singleMode, singleIdx, visible]);

  // Keyboard shortcuts inside ExamRoom
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        setShowSubmitModal(true);
        return;
      }
      if (isInput) return;
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        onTogglePause();
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        onToggleZenMode();
      } else if (singleMode && e.key === 'ArrowRight') {
        e.preventDefault();
        setSingleIdx((i) => Math.min(visible.length - 1, i + 1));
      } else if (singleMode && e.key === 'ArrowLeft') {
        e.preventDefault();
        setSingleIdx((i) => Math.max(0, i - 1));
      } else if (singleMode && (e.key === 'f' || e.key === 'F')) {
        const cur = visible[singleIdx];
        if (cur) onToggleFlag(String(cur.q.number || cur.idx + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [singleMode, singleIdx, visible, onTogglePause, onToggleZenMode, onToggleFlag]);

  const handleReportIssue = useCallback(
    (qNum: string) => {
      const text = `[Báo lỗi V-SAT LTL] Đề: ${exam.title} (${exam.id}) - Câu ${qNum}`;
      navigator.clipboard?.writeText(text).catch(() => {});
      onNotify(`Đã sao chép mẫu báo lỗi Câu ${qNum}. Hãy gửi cho giáo viên/Admin để chỉnh sửa!`);
    },
    [exam.id, exam.title, onNotify]
  );

  const renderedItems = useMemo(() => {
    if (!singleMode) return visible;
    const safeIdx = Math.min(Math.max(0, singleIdx), Math.max(0, visible.length - 1));
    return visible[safeIdx] ? [visible[safeIdx]] : [];
  }, [singleMode, singleIdx, visible]);

  return (
    <>
      <div className="exam-top-progress no-print" aria-hidden="true">
        <div className="exam-top-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <main id="main-content" className="container container-exam">
        <div className="room-topbar exam-room-topbar">
          <div className="flex items-start justify-between gap-2 w-full md:w-auto md:flex-1 min-w-0">
            <div className="min-w-0 flex-1">
              <h1 className="room-title">{exam.title}</h1>
              <div className="text-[12.5px] mt-0.5 truncate" style={{ color: 'var(--mu)' }}>
                {exam.subtitle} · {settings.brandSub}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 md:hidden">
              <button
                type="button"
                className={`btn btn-sm min-h-[38px] !px-2.5 ${showMobileTools ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setShowMobileTools((v) => !v)}
                aria-expanded={showMobileTools}
                aria-controls="exam-tools-bar"
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>Công cụ</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm min-h-[38px] !px-2.5"
                onClick={onNavigateExams}
                aria-label="Về Phúc Địa"
                title="Phúc Địa"
              >
                <ArrowLeft size={14} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            id="exam-tools-bar"
            className={`${showMobileTools ? 'flex' : 'hidden'} md:flex items-center gap-2 flex-wrap w-full md:w-auto exam-tools-bar`}
          >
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

            <button
              type="button"
              className={`btn btn-sm ${singleMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setSingleMode((m) => !m);
                setSingleIdx(0);
              }}
              title="Độc Nhất Khiếu — xem 1 câu/trang"
            >
              {singleMode ? 'Toàn Cảnh Phúc Địa' : 'Độc Nhất Khiếu'}
            </button>

            <button
              type="button"
              className={`btn btn-sm ${activeExam.practiceMode ? 'btn-warn-soft' : 'btn-secondary'}`}
              onClick={onTogglePracticeMode}
              title="Bật chế độ Tham Ngộ để Thử Pháp từng câu ngay lập tức"
            >
              <Sparkles size={14} aria-hidden="true" />
              {activeExam.practiceMode ? 'Tham Ngộ: Bật' : 'Tham Ngộ'}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowFormulaDrawer(true)}
              title="Mở Bí Tịch Toán Đạo"
            >
              <BookOpen size={14} aria-hidden="true" /> Bí Tịch Toán Đạo
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowScratchpad(true)}
              title="Mở Huyền Quang Nháp"
            >
              <PenTool size={14} aria-hidden="true" /> Huyền Quang Nháp
            </button>

            {onCycleFontScale && (
              <button
                type="button"
                className="btn btn-secondary btn-sm md:hidden"
                onClick={onCycleFontScale}
                title="Đổi cỡ chữ đề bài"
              >
                <Type size={14} aria-hidden="true" /> Cỡ chữ ({fontScale === 'sm' ? 'Nhỏ' : fontScale === 'lg' ? 'Lớn' : fontScale === 'xl' ? 'Rất lớn' : 'Vừa'})
              </button>
            )}

            <button
              type="button"
              className={`btn btn-sm ${activeExam.untimed ? 'btn-warn-soft' : 'btn-secondary'}`}
              onClick={onToggleUntimed}
              title="Bật chế độ làm bài không giới hạn thời gian"
            >
              {activeExam.untimed ? 'Không giới hạn giờ' : 'Đếm ngược'}
            </button>

            <button
              type="button"
              className={`btn btn-sm ${zenMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={onToggleZenMode}
              title="Tĩnh Tâm Quyết — ẩn Header/Footer (phím Z)"
            >
              {zenMode ? 'Thoát Tĩnh Tâm' : 'Tĩnh Tâm Quyết'}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleToggleFullscreen}
              title="Chế độ toàn màn hình"
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            >
              {isFullscreen ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
            </button>

            <button type="button" className="hidden md:inline-flex btn btn-secondary btn-sm" onClick={onNavigateExams}>
              <ArrowLeft size={14} aria-hidden="true" /> Phúc Địa
            </button>
          </div>
        </div>

        {challenge && challenge.examId === exam.id && (
          <div className="mb-3 p-3 rounded-xl text-[13.5px] font-semibold no-print" style={{ background: 'var(--butter)', border: '1.5px solid var(--ltl-bd)', color: 'var(--tx)' }}>
            Thách đấu từ <strong>{challenge.from}</strong>: Đạt <strong>{challenge.score}/{challenge.maxScore} điểm</strong> ở đề này — bạn có vượt qua được không?
          </div>
        )}
        <div
          className="room-grid"
          onTouchStart={(e) => singleMode && setTouchStartX(e.changedTouches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            if (!singleMode || touchStartX === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
            setTouchStartX(null);
            if (dx < -55) setSingleIdx((i) => Math.min(visible.length - 1, i + 1));
            else if (dx > 55) setSingleIdx((i) => Math.max(0, i - 1));
          }}
        >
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

            {activeExam.paused ? (
              <section className="settings-card text-center !py-12 my-4">
                <h2 className="m-0 mb-2 text-[20px] font-extrabold" style={{ color: 'var(--tx)' }}>
                  Đang đóng bế quan
                </h2>
                <p className="m-0 mb-5 text-[14px]" style={{ color: 'var(--mu)' }}>
                  Nội dung câu hỏi được che tạm để giữ tĩnh tâm và công bằng thời gian độ kiếp.
                </p>
                <button type="button" className="btn btn-primary" onClick={onTogglePause}>
                  <Play size={15} aria-hidden="true" /> Mở Bế Quan (phím P)
                </button>
              </section>
            ) : (
              <>
                {renderedItems.map((x) => {
                  const qNum = String(x.q.number || x.idx + 1);
                  return (
                    <QuestionCard
                      key={`${exam.id}-${qNum}`}
                      question={x.q}
                      index={x.idx}
                      userAnswer={ua[qNum]}
                      gradeDetail={null}
                      prevContext={singleMode ? null : x.prevContext}
                      revealAnswer={isAdmin && adminRevealAnswers}
                      isFlagged={flaggedSet.has(qNum)}
                      practiceMode={Boolean(activeExam.practiceMode)}
                      eliminatedKeys={activeExam.eliminated?.[qNum]}
                      onToggleEliminate={onToggleEliminate}
                      onToggleFlag={onToggleFlag}
                      onClearAnswer={onClearAnswer}
                      onReportIssue={handleReportIssue}
                      onOpenLightbox={(s, a) => setLightbox({ src: s, alt: a })}
                      onSetTf={onSetTf}
                      onSetMcq={onSetMcq}
                      onSetMatch={onSetMatch}
                      onSetShort={onSetShort}
                    />
                  );
                })}

                {singleMode && visible.length > 0 && (
                  <div className="flex items-center justify-between gap-2 my-4 p-3 rounded-xl no-print" style={{ background: 'var(--bg-2)', border: '1px solid var(--bd)' }}>
                    <button
                      type="button"
                      className="btn btn-secondary min-h-[42px]"
                      disabled={singleIdx <= 0}
                      onClick={() => {
                        setSingleIdx((i) => Math.max(0, i - 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <ArrowLeft size={15} aria-hidden="true" /> Câu trước (←)
                    </button>
                    <span className="text-[13px] font-bold" style={{ color: 'var(--tx-2)' }}>
                      Câu {singleIdx + 1} / {visible.length}
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary min-h-[42px]"
                      disabled={singleIdx >= visible.length - 1}
                      onClick={() => {
                        setSingleIdx((i) => Math.min(visible.length - 1, i + 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      Câu sau (→) <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Desktop sticky sidebar (>= 1024px) */}
          <aside className="side-panel side-panel-desktop" aria-label="Bảng điều khiển bài thi">
            <div className={`timer-box ${timerStateCls}`}>
              <div>
                <div className="timer-lbl">
                  {activeExam.paused ? 'Đang tạm dừng' : 'Thời gian còn lại'}
                </div>
                <div className="timer-val inline-flex items-center gap-2">
                  <span>{hideTimer && !urgent ? '••:••' : formatTime(activeExam.remainingSec)}</span>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm border-0 bg-transparent"
                    onClick={() => setHideTimer((v) => !v)}
                    aria-label={hideTimer ? 'Hiện đồng hồ' : 'Ẩn đồng hồ'}
                    title={hideTimer ? 'Hiện đồng hồ' : 'Ẩn đồng hồ cho đỡ áp lực'}
                  >
                    <Clock size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onTogglePause}>
                {activeExam.paused ? (
                  <>
                    <Play size={13} aria-hidden="true" /> Mở Bế Quan
                  </>
                ) : (
                  <>
                    <Pause size={13} aria-hidden="true" /> Đóng Bế Quan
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
                          className={`pal-btn ${it.answered ? 'done' : ''} ${flaggedSet.has(it.num) ? 'is-flagged' : ''}`}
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
                <Check size={16} aria-hidden="true" /> Hoàn Tất Luyện Cổ ({done}/{qs.length})
              </button>
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile & Tablet sticky bottom bar (< 1024px) */}
      <div className="mobile-exam-bar no-print" role="region" aria-label="Thanh thao tác làm bài">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border shrink-0 cursor-pointer"
            style={{
              borderColor: urgent ? 'var(--bad-bd)' : warning ? 'var(--warn-bd)' : 'var(--ltl-bd)',
              background: urgent ? 'var(--bad-bg)' : warning ? 'var(--warn-bg)' : 'var(--pri-soft)',
              color: urgent ? 'var(--bad)' : warning ? 'var(--warn)' : 'var(--pri)',
            }}
            aria-label={activeExam.paused ? 'Mở Bế Quan' : 'Đóng Bế Quan'}
          >
            {activeExam.paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
          <div className="leading-tight min-w-0">
            <div
              className="text-[15.5px] font-extrabold tabular-nums truncate"
              style={{ color: urgent ? 'var(--bad)' : warning ? 'var(--warn)' : 'var(--pri)' }}
            >
              {formatTime(activeExam.remainingSec)}
            </div>
            <div className="text-[10.5px] font-semibold truncate" style={{ color: 'var(--mu)' }}>
              {activeExam.paused ? 'Đóng bế quan' : `${done}/${qs.length} (${pct}%)`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            className="btn btn-secondary min-h-[40px] !px-2.5 !text-[0.8rem]"
            onClick={() => setShowPaletteSheet(true)}
            aria-label="Mở bảng chọn câu hỏi"
          >
            <LayoutGrid size={15} aria-hidden="true" />
            <span>Bảng câu</span>
          </button>
          <button
            type="button"
            className="btn btn-primary min-h-[40px] !px-3 !text-[0.8rem]"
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
              Chạm số câu để chuyển nhanh · Xanh: đã làm · Viền vàng: gắn cờ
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
                    className={`pal-btn ${it.answered ? 'done' : ''} ${flaggedSet.has(it.num) ? 'is-flagged' : ''}`}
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
                <Play size={15} /> Mở Bế Quan
              </>
            ) : (
              <>
                <Pause size={15} /> Đóng Bế Quan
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
            <Check size={15} /> Hoàn Tất Luyện Cổ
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
          Kết Thúc Độ Kiếp?
        </h1>
        <p className="m-0 mb-3 text-[14.5px]" style={{ color: 'var(--tx-2)' }}>
          Đạo hữu đã trả lời <strong>{done}/{qs.length}</strong> câu hỏi ({pct}%).{' '}
          {incompleteList.length > 0
            ? `Còn ${incompleteList.length} câu chưa làm hoặc chưa đủ ý. `
            : 'Đã hoàn thành đủ tất cả các ý! '}
          {flaggedSet.size > 0 && `Có ${flaggedSet.size} câu đang Đánh Ấn xem lại. `}
          Thiên đạo sẽ chấm điểm và ngưng tụ Chân/Tiên Nguyên ngay sau khi kết thúc.
        </p>
        {incompleteList.length > 0 && (
          <div className="mb-4 p-3 rounded-xl max-h-[150px] overflow-y-auto" style={{ background: 'var(--surface-2)', border: '1px solid var(--bd)' }}>
            <div className="text-[12px] font-bold mb-2" style={{ color: 'var(--warn)' }}>
              Bấm vào câu để nhảy nhanh tới bổ sung:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {incompleteList.map((inc) => (
                <button
                  key={inc.num}
                  type="button"
                  className="btn btn-secondary btn-sm !text-[11.5px] !py-1 !px-2"
                  onClick={() => handleJumpQuestion(inc.num)}
                >
                  Câu {inc.num} ({inc.reason})
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2">
          <button
            type="button"
            className="btn btn-secondary min-h-[44px]"
            autoFocus
            onClick={() => setShowSubmitModal(false)}
          >
            Tiếp tục
          </button>
          <button
            type="button"
            className="btn btn-primary min-h-[44px]"
            onClick={() => {
              setShowSubmitModal(false);
              onSubmitExam();
            }}
          >
            Hoàn Tất
          </button>
        </div>
      </ModalDialog>

      <FormulaDrawer open={showFormulaDrawer} onClose={() => setShowFormulaDrawer(false)} />
      <ScratchpadModal open={showScratchpad} onClose={() => setShowScratchpad(false)} />

      <ModalDialog
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        variant="lg"
        ariaLabel={lightbox?.alt || 'Xem ảnh phóng to'}
      >
        {lightbox && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <strong className="text-[14px]" style={{ color: 'var(--tx)' }}>{lightbox.alt}</strong>
              <button type="button" className="icon-btn icon-btn-sm" onClick={() => setLightbox(null)} aria-label="Đóng ảnh">
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="flex justify-center overflow-auto max-h-[72vh]">
              <img src={lightbox.src} alt={lightbox.alt} className="q-exam-img max-w-full h-auto rounded-lg" />
            </div>
          </div>
        )}
      </ModalDialog>
    </>
  );
}
