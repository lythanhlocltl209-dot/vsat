import { useRef } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Eye,
  EyeOff,
  FolderOpen,
  KeyRound,
  List,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { WM_EMBLEM_URL } from '../data/watermarks';
import { usePointerSpotlight } from '../hooks/useUiMotion';
import type {
  AppSettings,
  AttemptRecord,
  SourceFilter,
  StatusFilter,
  VsatExam,
} from '../types/vsat';
import { formatPercent, getMasteryTier } from '../utils/grader';
import { safeHttpUrl } from '../utils/storage';
import { MiniScoreBars, ScoreRing } from './ScoreCharts';

interface ExamsPageProps {
  exams: VsatExam[];
  attempts: AttemptRecord[];
  settings: AppSettings;
  isAdmin: boolean;
  searchQuery: string;
  sourceFilter: SourceFilter;
  statusFilter: StatusFilter;
  onSearchChange: (val: string) => void;
  onSourceFilterChange: (filter: SourceFilter) => void;
  onStatusFilterChange: (filter: StatusFilter) => void;
  onResetFilter: () => void;
  onStartExam: (examId: string) => void;
  onDeleteCustom: (examId: string) => void;
  onImportFiles: (files: File[]) => void;
  onNavigate: (route: string) => void;
  onInspectExam: (exam: VsatExam) => void;
  onEditExam: (exam: VsatExam) => void;
  onToggleHideExam: (examId: string) => void;
}

interface ExamCardProps {
  exam: VsatExam;
  st?: { count: number; bestScore: number; bestMax: number; lastAttempt: AttemptRecord };
  isAdmin: boolean;
  onStartExam: (examId: string) => void;
  onInspectExam: (exam: VsatExam) => void;
  onEditExam: (exam: VsatExam) => void;
  onToggleHideExam: (examId: string) => void;
  onDeleteCustom: (examId: string) => void;
}

function ExamCard({
  exam,
  st,
  isAdmin,
  onStartExam,
  onInspectExam,
  onEditExam,
  onToggleHideExam,
  onDeleteCustom,
}: ExamCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  usePointerSpotlight(cardRef);

  const bestPct = st ? formatPercent(st.bestScore, st.bestMax) : 0;
  const tier = st ? getMasteryTier(st.bestScore, st.bestMax) : null;
  const progressFillClass =
    bestPct >= 85 ? 'is-ok' : bestPct >= 70 ? '' : bestPct >= 50 ? 'is-warn' : 'is-bad';

  return (
    <article
      ref={cardRef}
      data-reveal
      className={`exam-card ${exam.hidden ? 'is-hidden' : ''} ${
        st && bestPct >= 85 ? 'is-mastered' : ''
      }`}
    >
      <div className="card-top">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`chip ${exam.isCustom ? 'chip-cyan' : 'chip-blue'}`}>
            {exam.isCustom ? exam.tag || 'JSON' : exam.tag}
          </span>
          {exam.hidden && (
            <span className="chip chip-warn">
              <EyeOff size={11} aria-hidden="true" /> Đang ẩn
            </span>
          )}
          {exam.hasOverride && !exam.isCustom && (
            <span className="chip chip-teal">Đã sửa</span>
          )}
        </div>
        <span className="exam-num-badge">
          {exam.isCustom ? 'JSON' : `Đề ${exam.num}`}
        </span>
      </div>

      <div>
        <h2 className="exam-title">{exam.title}</h2>
        <p className="exam-sub">{exam.subtitle}</p>
      </div>

      <div className="exam-meta">
        <span className="meta-item">
          <Clock size={14} aria-hidden="true" /> {exam.durationMinutes} phút
        </span>
        <span className="meta-item">
          <List size={14} aria-hidden="true" /> {exam.questionCount} câu · {exam.maxScore}đ
        </span>
      </div>

      {/* Progress / Score Bar */}
      <div className="exam-progress-box">
        <div className="exam-progress-head">
          <span style={{ color: st ? 'var(--tx-2)' : 'var(--mu)' }}>
            {st ? `Cao nhất · ${st.count} lượt làm` : 'Chưa luyện tập'}
          </span>
          {st && tier ? (
            <span className="tabular-nums" style={{ color: tier.color }}>
              {st.bestScore}/{st.bestMax}đ ({bestPct}%)
            </span>
          ) : (
            <span style={{ color: 'var(--mu)' }}>0%</span>
          )}
        </div>
        <div className="progress-track">
          <div
            className={`progress-fill ${st ? progressFillClass : ''}`}
            style={{ width: `${st ? Math.max(4, bestPct) : 0}%` }}
          />
        </div>
      </div>

      <div className="card-actions">
        <button
          type="button"
          className={`btn flex-1 min-h-[44px] ${st ? 'btn-brand' : 'btn-primary'}`}
          onClick={() => onStartExam(exam.id)}
        >
          {st ? 'Luyện lại đề này' : 'Làm bài ngay'}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>

      {/* Admin quick controls */}
      {isAdmin && (
        <div className="card-admin-bar" aria-label={`Thao tác quản trị ${exam.title}`}>
          <span className="text-[0.68rem] font-bold uppercase tracking-wide" style={{ color: 'var(--warn)' }}>
            Admin
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              onClick={() => onInspectExam(exam)}
              title="Xem đáp án & lời giải"
              aria-label={`Xem đáp án ${exam.title}`}
            >
              <KeyRound size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              onClick={() => onEditExam(exam)}
              title="Chỉnh sửa đề"
              aria-label={`Chỉnh sửa ${exam.title}`}
            >
              <Pencil size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              onClick={() => onToggleHideExam(exam.id)}
              title={exam.hidden ? 'Hiện đề cho học sinh' : 'Ẩn đề khỏi học sinh'}
              aria-label={exam.hidden ? `Hiện ${exam.title}` : `Ẩn ${exam.title}`}
            >
              {exam.hidden ? (
                <Eye size={14} aria-hidden="true" />
              ) : (
                <EyeOff size={14} aria-hidden="true" />
              )}
            </button>
            {exam.isCustom && (
              <button
                type="button"
                className="icon-btn icon-btn-sm danger"
                onClick={() => onDeleteCustom(exam.id)}
                title="Xóa đề JSON"
                aria-label={`Xóa ${exam.title}`}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

export function ExamsPage({
  exams,
  attempts,
  settings,
  isAdmin,
  searchQuery,
  sourceFilter,
  statusFilter,
  onSearchChange,
  onSourceFilterChange,
  onStatusFilterChange,
  onResetFilter,
  onStartExam,
  onDeleteCustom,
  onImportFiles,
  onNavigate,
  onInspectExam,
  onEditExam,
  onToggleHideExam,
}: ExamsPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  usePointerSpotlight(heroRef);

  const canImport = isAdmin || settings.allowStudentJsonImport;
  const canShowPdf = isAdmin || settings.allowStudentPdfLinks;
  const driveUrl = safeHttpUrl(settings.driveFolderUrl);

  const visibleCatalog = isAdmin ? exams : exams.filter((e) => !e.hidden);
  const builtinCount = visibleCatalog.filter((e) => !e.isCustom).length;
  const customCount = visibleCatalog.filter((e) => e.isCustom).length;
  const totalQuestions = visibleCatalog.reduce((s, e) => s + e.questionCount, 0);

  // Per-exam stats lookup
  const examStatsMap = new Map<
    string,
    { count: number; bestScore: number; bestMax: number; lastAttempt: AttemptRecord }
  >();
  for (const att of attempts) {
    const existing = examStatsMap.get(att.examId);
    if (!existing) {
      examStatsMap.set(att.examId, {
        count: 1,
        bestScore: att.score,
        bestMax: att.maxScore,
        lastAttempt: att,
      });
    } else {
      existing.count += 1;
      if (formatPercent(att.score, att.maxScore) > formatPercent(existing.bestScore, existing.bestMax)) {
        existing.bestScore = att.score;
        existing.bestMax = att.maxScore;
      }
    }
  }

  const practicedCount = visibleCatalog.filter((e) => examStatsMap.has(e.id)).length;
  const unattemptedCount = visibleCatalog.length - practicedCount;

  const avgPct = attempts.length
    ? Math.round(
        attempts.reduce((s, a) => s + formatPercent(a.score, a.maxScore), 0) / attempts.length
      )
    : 0;
  const avgScore = attempts.length
    ? (attempts.reduce((s, a) => s + a.score, 0) / attempts.length).toFixed(1)
    : '—';
  const bestScore = attempts.length ? Math.max(...attempts.map((a) => a.score)) : '—';

  const recentBars = [...attempts]
    .slice(0, 8)
    .reverse()
    .map((a) => ({ label: a.examTitle, score: a.score, maxScore: a.maxScore }));

  // Recommend next unattempted exam
  const nextRecommended =
    visibleCatalog.find((e) => !e.hidden && !examStatsMap.has(e.id)) ||
    visibleCatalog.find((e) => !e.hidden);

  const q = searchQuery.trim().toLowerCase();
  const filtered = visibleCatalog.filter((exam) => {
    const matchSrc =
      sourceFilter === 'all' ||
      (sourceFilter === 'builtin' && !exam.isCustom) ||
      (sourceFilter === 'custom' && exam.isCustom);
    const hasAttempt = examStatsMap.has(exam.id);
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'attempted' && hasAttempt) ||
      (statusFilter === 'unattempted' && !hasAttempt);
    const matchQ =
      !q ||
      exam.title.toLowerCase().includes(q) ||
      exam.subtitle.toLowerCase().includes(q) ||
      exam.tag.toLowerCase().includes(q) ||
      String(exam.num).toLowerCase().includes(q);
    return matchSrc && matchStatus && matchQ;
  });

  return (
    <main className="container">
      {/* Astryx Butter Split Hero + Warm-White Progress Hub */}
      <section className="hero-grid" aria-label="Tổng quan phòng luyện đề">
        <div ref={heroRef} className="hero-banner anim-enter">
          {/* Scroll-linked Song Ngư LTL watermark medallion */}
          <div className="hero-medallion hero-medallion-spin" aria-hidden="true">
            <div className="hero-medallion-ring" />
            <img src={WM_EMBLEM_URL} alt="" />
          </div>

          <div className="hero-content">
            <div className="hero-kicker">
              <span className="hero-kicker-rule" aria-hidden="true" />
              <span>Cấu trúc mới 2027 · Thang điểm 150</span>
            </div>
            <h1 className="hero-title">{settings.heroTitle}</h1>
            <p className="hero-desc">{settings.heroDesc}</p>
          </div>

          <div className="space-y-4 relative z-[1]">
            <div className="hero-actions">
              {nextRecommended && (
                <button
                  type="button"
                  className="btn btn-hero-primary"
                  onClick={() => onStartExam(nextRecommended.id)}
                >
                  {examStatsMap.has(nextRecommended.id)
                    ? `Luyện lại ${nextRecommended.isCustom ? 'đề JSON' : `Đề ${nextRecommended.num}`}`
                    : `Bắt đầu ${nextRecommended.isCustom ? 'đề JSON' : `Đề ${nextRecommended.num}`}`}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}

              {canImport ? (
                <button
                  type="button"
                  className="btn btn-hero-ghost"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={15} aria-hidden="true" /> Nhập file JSON
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-hero-ghost"
                  onClick={() => onNavigate('/history')}
                >
                  <Award size={15} aria-hidden="true" /> Xem lịch sử ({attempts.length})
                </button>
              )}
            </div>

            <div className="hero-meta-strip">
              <span className="hero-meta-item">
                <BookOpen size={14} aria-hidden="true" /> {visibleCatalog.length} đề thi
              </span>
              <span className="hero-meta-item">
                <List size={14} aria-hidden="true" /> {totalQuestions} câu hỏi tuyển chọn
              </span>
              <span className="hero-meta-item">
                <Clock size={14} aria-hidden="true" /> {settings.defaultDurationMinutes} phút / đề
              </span>
              <span className="hero-sig">{settings.brandSub}</span>
            </div>
          </div>
        </div>

        <aside className="progress-hub anim-enter anim-delay-1" aria-label="Tiến độ luyện tập của bạn">
          <div className="hub-header">
            <div>
              <h2 className="hub-title">Tiến độ luyện tập</h2>
              <div className="hub-sub">
                {attempts.length > 0
                  ? `Trung bình ${avgPct}% thang điểm tối đa`
                  : 'Bắt đầu đề đầu tiên để theo dõi năng lực'}
              </div>
            </div>
            {attempts.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onNavigate('/history')}
              >
                Chi tiết
              </button>
            )}
          </div>

          <div className="hub-ring-row">
            <ScoreRing
              value={practicedCount}
              max={Math.max(1, visibleCatalog.length)}
              size={108}
              strokeWidth={10}
              primaryText={`${practicedCount}/${visibleCatalog.length}`}
              secondaryText="đề đã làm"
              color={practicedCount > 0 ? 'var(--ok-solid)' : 'var(--pri-solid)'}
              ariaLabel={`Đã luyện ${practicedCount} trên tổng số ${visibleCatalog.length} đề`}
            />

            <div className="hub-kpis">
              <div className="mini-kpi">
                <div className="mini-kpi-val is-ok">{bestScore}</div>
                <div className="mini-kpi-lbl">Điểm cao nhất</div>
              </div>
              <div className="mini-kpi">
                <div className="mini-kpi-val">{avgScore}</div>
                <div className="mini-kpi-lbl">Điểm trung bình</div>
              </div>
              <div className="mini-kpi">
                <div className="mini-kpi-val">{attempts.length}</div>
                <div className="mini-kpi-lbl">Lượt nộp bài</div>
              </div>
              <div className="mini-kpi">
                <div className="mini-kpi-val is-warn">{unattemptedCount}</div>
                <div className="mini-kpi-lbl">Đề chưa làm</div>
              </div>
            </div>
          </div>

          <div className="hub-spark">
            <div className="min-w-0">
              <div className="text-[0.74rem] font-bold" style={{ color: 'var(--tx-2)' }}>
                Xu hướng gần đây
              </div>
              <div className="text-[0.72rem]" style={{ color: 'var(--mu)' }}>
                {attempts.length > 0 ? `${Math.min(8, attempts.length)} lượt nộp mới nhất` : 'Chưa có lượt nộp'}
              </div>
            </div>
            <MiniScoreBars values={recentBars} />
          </div>
        </aside>
      </section>

      {/* Search & Filter Bar */}
      <div className="toolbar-panel anim-enter anim-delay-2">
        <div className="search-wrap">
          <Search size={16} className="search-icon" aria-hidden="true" />
          <input
            id="exam-search-input"
            className="search-input"
            type="search"
            placeholder="Tìm đề theo số, tên hoặc nhãn..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Tìm đề thi"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Xóa từ khóa tìm kiếm"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="toolbar-right">
          <div className="segmented" role="tablist" aria-label="Lọc nguồn đề">
            <button
              type="button"
              role="tab"
              aria-selected={sourceFilter === 'all'}
              className={`seg-btn ${sourceFilter === 'all' ? 'active' : ''}`}
              onClick={() => onSourceFilterChange('all')}
            >
              Tất cả ({visibleCatalog.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceFilter === 'builtin'}
              className={`seg-btn ${sourceFilter === 'builtin' ? 'active' : ''}`}
              onClick={() => onSourceFilterChange('builtin')}
            >
              Bộ sẵn ({builtinCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceFilter === 'custom'}
              className={`seg-btn ${sourceFilter === 'custom' ? 'active' : ''}`}
              onClick={() => onSourceFilterChange('custom')}
            >
              JSON ({customCount})
            </button>
          </div>

          {canShowPdf && driveUrl && (
            <a
              className="btn btn-secondary btn-sm min-h-[42px]"
              href={driveUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FolderOpen size={15} aria-hidden="true" /> PDF gốc
            </a>
          )}

          {canImport && (
            <input
              ref={fileInputRef}
              id="json-import-input"
              type="file"
              accept=".json,application/json"
              multiple
              hidden
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length) {
                  onImportFiles(files);
                }
                e.target.value = '';
              }}
            />
          )}
        </div>
      </div>

      {/* Status Filter Row */}
      <div className="filter-subrow anim-enter anim-delay-3">
        <div className="chip-row" role="group" aria-label="Lọc theo trạng thái làm bài">
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => onStatusFilterChange('all')}
          >
            Mọi trạng thái ({visibleCatalog.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'unattempted' ? 'active' : ''}`}
            onClick={() => onStatusFilterChange('unattempted')}
          >
            Chưa làm ({unattemptedCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'attempted' ? 'active' : ''}`}
            onClick={() => onStatusFilterChange('attempted')}
          >
            Đã làm ({practicedCount})
          </button>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <span className="chip chip-warn">Đang bật chế độ Admin</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('/admin')}
            >
              Mở bảng quản trị
            </button>
          </div>
        )}
      </div>

      {/* Exam Cards Grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <p className="mb-3 font-semibold" style={{ color: 'var(--tx-2)' }}>
            Không tìm thấy đề thi phù hợp với bộ lọc hiện tại.
          </p>
          <button type="button" className="btn btn-secondary" onClick={onResetFilter}>
            Hiện tất cả đề
          </button>
        </div>
      ) : (
        <section className="exam-grid" aria-label="Danh sách đề thi V-SAT">
          {filtered.map((exam) => (
            <ExamCard
              key={exam.id}
              exam={exam}
              st={examStatsMap.get(exam.id)}
              isAdmin={isAdmin}
              onStartExam={onStartExam}
              onInspectExam={onInspectExam}
              onEditExam={onEditExam}
              onToggleHideExam={onToggleHideExam}
              onDeleteCustom={onDeleteCustom}
            />
          ))}
        </section>
      )}

      {/* Visual 150-Point Scoring Structure Guide */}
      <section data-reveal className="score-guide-wrap" aria-label="Cấu trúc tính điểm V-SAT 150 điểm">
        <div className="score-guide-head">
          <h2
            className="m-0 text-[1.06rem] font-bold"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--pri)' }}
          >
            Cấu trúc đề &amp; Thang điểm V-SAT 2027
          </h2>
          <span className="text-[0.8rem] font-bold" style={{ color: 'var(--brand-aa)' }}>
            Tổng 25 câu · 150 điểm · 90 phút
          </span>
        </div>

        <div className="score-dist-bar" aria-hidden="true">
          <div className="score-dist-seg" style={{ flex: 54, background: 'var(--pri-light)' }} title="Phần I: 54đ" />
          <div className="score-dist-seg" style={{ flex: 36, background: 'var(--pri-solid)' }} title="Phần II: 36đ" />
          <div className="score-dist-seg" style={{ flex: 30, background: 'var(--teal)' }} title="Phần III: 30đ" />
          <div className="score-dist-seg" style={{ flex: 30, background: 'var(--butter)' }} title="Phần IV: 30đ" />
        </div>

        <div className="score-guide">
          <div className="sg-item">
            <div className="sg-title">
              <span className="sg-dot" style={{ background: 'var(--pri-light)' }} />
              Phần I · Đúng / Sai
            </div>
            <div className="sg-pts">Câu 1–9 · Tối đa 54 điểm (36%)</div>
            <div className="sg-desc">Đúng 1/4: 1đ · 2/4: 2đ · 3/4: 3đ · 4/4: 6đ</div>
          </div>
          <div className="sg-item">
            <div className="sg-title">
              <span className="sg-dot" style={{ background: 'var(--pri-solid)' }} />
              Phần II · Trắc nghiệm
            </div>
            <div className="sg-pts">Câu 10–15 · Tối đa 36 điểm (24%)</div>
            <div className="sg-desc">4 phương án chọn 1 · Mỗi câu đúng 6 điểm</div>
          </div>
          <div className="sg-item">
            <div className="sg-title">
              <span className="sg-dot" style={{ background: 'var(--teal)' }} />
              Phần III · Ghép cột
            </div>
            <div className="sg-pts">Câu 16–20 · Tối đa 30 điểm (20%)</div>
            <div className="sg-desc">4 tiểu mục · Mỗi ý ghép đúng đạt 1,5 điểm</div>
          </div>
          <div className="sg-item">
            <div className="sg-title">
              <span className="sg-dot" style={{ background: 'var(--butter-rich)' }} />
              Phần IV · Trả lời ngắn
            </div>
            <div className="sg-pts">Câu 21–25 · Tối đa 30 điểm (20%)</div>
            <div className="sg-desc">Đúng 6đ · Chấp nhận cả dấu phẩy (,) và chấm (.)</div>
          </div>
        </div>
      </section>
    </main>
  );
}
