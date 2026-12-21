import { useRef } from 'react';
import {
  ArrowRight,
  Clock,
  FolderOpen,
  List,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { VSAT_DRIVE } from '../data/exams';
import type { AttemptRecord, SourceFilter, VsatExam } from '../types/vsat';

interface ExamsPageProps {
  builtinExams: VsatExam[];
  customExams: VsatExam[];
  attempts: AttemptRecord[];
  searchQuery: string;
  sourceFilter: SourceFilter;
  onSearchChange: (val: string) => void;
  onSourceFilterChange: (filter: SourceFilter) => void;
  onResetFilter: () => void;
  onStartExam: (examId: string) => void;
  onDeleteCustom: (examId: string) => void;
  onImportFiles: (files: File[]) => void;
}

export function ExamsPage({
  builtinExams,
  customExams,
  attempts,
  searchQuery,
  sourceFilter,
  onSearchChange,
  onSourceFilterChange,
  onResetFilter,
  onStartExam,
  onDeleteCustom,
  onImportFiles,
}: ExamsPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const all = [...customExams, ...builtinExams];
  const q = searchQuery.trim().toLowerCase();

  const filtered = all.filter((exam) => {
    const matchSrc =
      sourceFilter === 'all' ||
      (sourceFilter === 'builtin' && !exam.isCustom) ||
      (sourceFilter === 'custom' && exam.isCustom);
    const matchQ =
      !q ||
      exam.title.toLowerCase().includes(q) ||
      exam.subtitle.toLowerCase().includes(q) ||
      String(exam.num).toLowerCase().includes(q);
    return matchSrc && matchQ;
  });

  const avg = attempts.length
    ? (attempts.reduce((s, a) => s + a.score, 0) / attempts.length).toFixed(1)
    : '—';
  const best = attempts.length ? Math.max(...attempts.map((a) => a.score)) : '—';

  return (
    <main className="container">
      <section className="hero-panel">
        <div>
          <div className="hero-kicker">Cấu trúc mới 2027 · Thang điểm 150</div>
          <h1 className="hero-title">Phòng Luyện Đề V-SAT Toán</h1>
          <p className="hero-desc">
            Vào làm bài ngay, không cần đăng nhập. Hiển thị công thức chuẩn KaTeX, bấm giờ tự động, chấm điểm chính xác 4 phần, xuất kết quả PDF sau khi nộp bài và hỗ trợ nhập thêm đề từ file JSON.
          </p>
          <div className="hero-actions">
            {builtinExams[0] && (
              <button
                type="button"
                className="btn btn-white"
                onClick={() => onStartExam(builtinExams[0].id)}
              >
                Bắt đầu Đề 01 <ArrowRight size={15} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost-light"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={15} aria-hidden="true" /> Nhập file JSON
            </button>
          </div>
        </div>

        <div className="hero-stats">
          <div className="stat-tile">
            <div className="stat-val">{builtinExams.length}</div>
            <div className="stat-lbl">Đề tự luyện sẵn</div>
          </div>
          <div className="stat-tile">
            <div className="stat-val">{customExams.length}</div>
            <div className="stat-lbl">Đề JSON đã nhập</div>
          </div>
          <div className="stat-tile">
            <div className="stat-val">{avg}</div>
            <div className="stat-lbl">Điểm trung bình</div>
          </div>
          <div className="stat-tile">
            <div className="stat-val">{best}</div>
            <div className="stat-lbl">Điểm cao nhất</div>
          </div>
        </div>
      </section>

      <div className="toolbar">
        <div className="search-wrap">
          <Search size={16} className="search-icon" aria-hidden="true" />
          <input
            id="exam-search-input"
            className="search-input"
            type="search"
            placeholder="Tìm đề theo số hoặc tên..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Tìm đề thi"
          />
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
              Tất cả ({all.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceFilter === 'builtin'}
              className={`seg-btn ${sourceFilter === 'builtin' ? 'active' : ''}`}
              onClick={() => onSourceFilterChange('builtin')}
            >
              Bộ sẵn ({builtinExams.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceFilter === 'custom'}
              className={`seg-btn ${sourceFilter === 'custom' ? 'active' : ''}`}
              onClick={() => onSourceFilterChange('custom')}
            >
              JSON ({customExams.length})
            </button>
          </div>

          <a
            className="btn btn-secondary"
            href={VSAT_DRIVE.folderUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <FolderOpen size={15} aria-hidden="true" /> PDF gốc
          </a>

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
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p className="mb-3 font-semibold text-slate-700">
            Không tìm thấy đề thi phù hợp.
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onResetFilter}
          >
            Hiện tất cả đề
          </button>
        </div>
      ) : (
        <section className="exam-grid" aria-label="Danh sách đề thi V-SAT">
          {filtered.map((exam) => {
            const lastAtt = attempts.find((a) => a.examId === exam.id);
            return (
              <article key={exam.id} className="exam-card">
                <div className="card-top">
                  <span
                    className={`chip ${exam.isCustom ? 'chip-cyan' : 'chip-blue'}`}
                  >
                    {exam.isCustom ? 'JSON nhập thêm' : exam.tag}
                  </span>
                  <span className="exam-num">
                    {exam.isCustom ? 'Tùy chỉnh' : `Đề ${exam.num}`}
                  </span>
                </div>

                <h2 className="exam-title">{exam.title}</h2>

                <div className="exam-meta">
                  <span className="meta-item">
                    <Clock size={14} aria-hidden="true" /> {exam.durationMinutes} phút
                  </span>
                  <span className="meta-item">
                    <List size={14} aria-hidden="true" /> {exam.questionCount} câu ·{' '}
                    {exam.maxScore}đ
                  </span>
                  {lastAtt && (
                    <span className="chip chip-ok !py-0.5 !px-2">
                      {lastAtt.score}/{lastAtt.maxScore}đ
                    </span>
                  )}
                </div>

                <div className="card-actions">
                  <button
                    type="button"
                    className="btn btn-primary flex-1 min-h-[44px]"
                    onClick={() => onStartExam(exam.id)}
                  >
                    Làm bài ngay <ArrowRight size={15} aria-hidden="true" />
                  </button>
                  {exam.isCustom && (
                    <button
                      type="button"
                      className="btn btn-danger-soft !px-3 min-h-[44px]"
                      onClick={() => onDeleteCustom(exam.id)}
                      aria-label={`Xóa ${exam.title}`}
                      title="Xóa đề JSON"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      <section className="score-guide" aria-label="Cách tính điểm V-SAT">
        <div className="sg-item">
          <div className="sg-title">Phần I · Đúng / Sai (Câu 1–9)</div>
          <div className="sg-desc">Đúng 1/4: 1đ · 2/4: 2đ · 3/4: 3đ · 4/4: 6đ</div>
        </div>
        <div className="sg-item">
          <div className="sg-title">Phần II · Trắc nghiệm (Câu 10–15)</div>
          <div className="sg-desc">4 chọn 1 · Mỗi câu đúng đạt 6 điểm</div>
        </div>
        <div className="sg-item">
          <div className="sg-title">Phần III · Ghép cột (Câu 16–20)</div>
          <div className="sg-desc">4 tiểu mục · Mỗi ý ghép đúng đạt 1,5 điểm</div>
        </div>
        <div className="sg-item">
          <div className="sg-title">Phần IV · Trả lời ngắn (Câu 21–25)</div>
          <div className="sg-desc">Đúng 6đ · Hỗ trợ cả dấu phẩy (,) và chấm (.)</div>
        </div>
      </section>
    </main>
  );
}
