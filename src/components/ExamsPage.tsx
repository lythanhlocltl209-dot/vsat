import { useRef } from 'react';
import { ArrowRight, Clock, FolderOpen, List, Search, Trash2, Upload } from 'lucide-react';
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

const GUIDE = [
  ['Phần I · Đúng / Sai (Câu 1–9)', 'Đúng 1/4: 1đ · 2/4: 2đ · 3/4: 3đ · 4/4: 6đ'],
  ['Phần II · Trắc nghiệm (Câu 10–15)', '4 chọn 1 · Mỗi câu đúng đạt 6 điểm'],
  ['Phần III · Ghép cột (Câu 16–20)', '4 tiểu mục · Mỗi ý ghép đúng đạt 1,5 điểm'],
  ['Phần IV · Trả lời ngắn (Câu 21–25)', 'Đúng 6đ · Hỗ trợ dấu phẩy (,) và chấm (.)'],
];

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
  const fileRef = useRef<HTMLInputElement | null>(null);
  const all = [...customExams, ...builtinExams];
  const q = searchQuery.trim().toLowerCase();

  const filtered = all.filter((e) => {
    const matchSrc =
      sourceFilter === 'all' ||
      (sourceFilter === 'builtin' && !e.isCustom) ||
      (sourceFilter === 'custom' && e.isCustom);
    const matchQ =
      !q ||
      e.title.toLowerCase().includes(q) ||
      e.subtitle.toLowerCase().includes(q) ||
      e.num.toLowerCase().includes(q);
    return matchSrc && matchQ;
  });

  const avg = attempts.length
    ? (attempts.reduce((s, a) => s + a.score, 0) / attempts.length).toFixed(1)
    : '—';
  const best = attempts.length ? Math.max(...attempts.map((a) => a.score)) : '—';

  const stats = [
    [builtinExams.length, 'Đề sẵn'],
    [customExams.length, 'Đề JSON'],
    [avg, 'Điểm TB'],
    [best, 'Cao nhất'],
  ];

  return (
    <main className="container">
      <section className="hero mb-5 grid gap-6 md:grid-cols-[1.35fr_0.85fr] items-center">
        <div className="relative z-10">
          <div className="inline-flex px-3 py-1 rounded-full bg-white/15 border border-sky-200/40 text-sky-100 text-[12px] font-bold mb-2.5">
            Cấu trúc 2027 · Thang điểm 150
          </div>
          <h1 className="m-0 mb-2 text-[clamp(22px,3vw,31px)] font-extrabold leading-tight">
            Phòng Luyện Đề V-SAT Toán
          </h1>
          <p className="m-0 mb-4 text-[14.5px] text-white/90 max-w-[540px]">
            Chào mừng bạn đến với không gian ôn luyện môn Toán V-SAT 2027. Làm bài, xem lời giải và theo dõi tiến độ mỗi ngày.
          </p>
          <div className="flex flex-wrap gap-2.5">
            {builtinExams[0] && (
              <button type="button" className="btn btn-white" onClick={() => onStartExam(builtinExams[0].id)}>
                Bắt đầu Đề 01 <ArrowRight size={15} aria-hidden="true" />
              </button>
            )}
            <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
              <Upload size={15} aria-hidden="true" /> Nhập file JSON
            </button>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-2.5">
          {stats.map(([val, lbl]) => (
            <div key={lbl} className="rounded-xl bg-white/12 border border-white/20 p-3.5 backdrop-blur-sm">
              <div className="text-[22px] font-extrabold leading-tight tabular-nums">{val}</div>
              <div className="text-[12px] text-sky-100 mt-0.5">{lbl}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 flex-1 min-w-[230px] max-w-[420px] h-[42px] px-3 rounded-[10px] border border-[var(--bd-strong)] bg-white focus-within:border-[var(--brand)]">
          <Search size={16} className="text-[var(--mu)] shrink-0" aria-hidden="true" />
          <input
            type="search"
            className="w-full h-full border-0 bg-transparent outline-none text-[14px]"
            placeholder="Tìm đề theo số hoặc tên..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Tìm đề thi"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-slate-200 p-0.5 rounded-[10px]" role="tablist" aria-label="Lọc nguồn đề">
            {(
              [
                ['all', `Tất cả (${all.length})`],
                ['builtin', `Bộ sẵn (${builtinExams.length})`],
                ['custom', `JSON (${customExams.length})`],
              ] as [SourceFilter, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={sourceFilter === k}
                className={`min-h-[34px] px-3 rounded-lg text-[12.5px] font-semibold border-0 cursor-pointer transition ${
                  sourceFilter === k ? 'bg-white text-[var(--pri)] shadow-sm' : 'bg-transparent text-[var(--tx-2)]'
                }`}
                onClick={() => onSourceFilterChange(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
          <a className="btn btn-sec btn-sm min-h-[38px]" href={VSAT_DRIVE.folderUrl} target="_blank" rel="noopener noreferrer">
            <FolderOpen size={15} aria-hidden="true" /> PDF gốc
          </a>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            multiple
            hidden
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              if (files.length) onImportFiles(files);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-[var(--mu)] border-dashed">
          <p className="m-0 mb-3 font-semibold text-slate-700">Không tìm thấy đề thi phù hợp.</p>
          <button type="button" className="btn btn-sec" onClick={onResetFilter}>Hiện tất cả đề</button>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Danh sách đề thi V-SAT">
          {filtered.map((exam) => {
            const last = attempts.find((a) => a.examId === exam.id);
            return (
              <article key={exam.id} className="card p-4.5 flex flex-col gap-3 transition hover:-translate-y-0.5 hover:border-[var(--ltl-bd)]">
                <div className="flex items-center justify-between gap-2">
                  <span className={`chip ${exam.isCustom ? 'chip-cyan' : 'chip-blue'}`}>
                    {exam.isCustom ? 'JSON nhập thêm' : exam.tag}
                  </span>
                  <span className="text-[12.5px] font-bold text-[var(--mu)]">
                    {exam.isCustom ? 'Tùy chỉnh' : `Đề ${exam.num}`}
                  </span>
                </div>

                <h2 className="m-0 text-[16.5px] font-bold text-[var(--pri)] leading-snug">{exam.title}</h2>

                <div className="flex flex-wrap items-center gap-3 text-[13px] text-[var(--mu)] tabular-nums">
                  <span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden="true" /> {exam.durationMinutes} phút</span>
                  <span className="inline-flex items-center gap-1"><List size={14} aria-hidden="true" /> {exam.questionCount} câu · {exam.maxScore}đ</span>
                  {last && <span className="chip chip-ok">{last.score}/{last.maxScore}đ</span>}
                </div>

                <div className="flex gap-2 mt-auto pt-1">
                  <button type="button" className="btn btn-pri flex-1 min-h-[42px]" onClick={() => onStartExam(exam.id)}>
                    Làm bài ngay <ArrowRight size={15} aria-hidden="true" />
                  </button>
                  {exam.isCustom && (
                    <button type="button" className="btn btn-danger !px-3 min-h-[42px]" onClick={() => onDeleteCustom(exam.id)} aria-label={`Xóa ${exam.title}`}>
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      <section className="card mt-6 p-4.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Cách tính điểm V-SAT">
        {GUIDE.map(([title, desc]) => (
          <div key={title} className="border-l-[3px] border-[var(--brand)] pl-3">
            <div className="text-[13px] font-bold text-[var(--pri)]">{title}</div>
            <div className="text-[12.5px] text-[var(--mu)] mt-0.5">{desc}</div>
          </div>
        ))}
      </section>
    </main>
  );
}
