import { useCallback, useState } from 'react';
import { ArrowLeft, Check, ExternalLink, FileText, LayoutGrid, Pause, Play, X } from 'lucide-react';
import { VSAT_DRIVE } from '../data/exams';
import { countAnswered, formatTime, isAnswered } from '../utils/grader';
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

const TABS: [VsatPartFilter, string][] = [
  ['all', 'Tất cả'],
  ['tf', 'Phần I · Đ/S'],
  ['mcq', 'Phần II · TN'],
  ['match', 'Phần III · Ghép'],
  ['short', 'Phần IV · TLN'],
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
  const [part, setPart] = useState<VsatPartFilter>('all');
  const [showPdf, setShowPdf] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const [showSheet, setShowSheet] = useState(false);

  const qs = exam.questions;
  const ua = activeExam.answers;
  const done = countAnswered(exam, ua);
  const pct = qs.length ? Math.round((done / qs.length) * 100) : 0;
  const urgent = activeExam.remainingSec <= 300;
  const pdfUrl = exam.dePage ? `https://drive.google.com/file/d/${VSAT_DRIVE.deId}/preview#page=${exam.dePage}` : '';

  const visible = qs
    .map((q, idx) => ({ q, idx, prevContext: idx > 0 ? qs[idx - 1].context ?? null : null }))
    .filter((x) => part === 'all' || x.q.type === part);

  const jumpTo = useCallback((numStr: string) => {
    setShowSheet(false);
    setPart('all');
    setTimeout(() => document.getElementById(`qcard-${numStr}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  }, []);

  const palette = (
    <div className="grid grid-cols-5 gap-1.5">
      {qs.map((q, i) => {
        const n = String(q.number || i + 1);
        return (
          <button key={n} type="button" className={`pal-btn ${isAnswered(q, ua[n]) ? 'done' : ''}`} onClick={() => jumpTo(n)}>
            {n}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <main className="container container-exam">
        <div className="card px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="m-0 text-[18px] font-bold text-[var(--pri)] leading-snug">{exam.title}</h1>
            <div className="text-[12.5px] text-[var(--mu)]">{exam.subtitle} · Lý Vân Phong – LTL</div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {pdfUrl && (
              <button type="button" className="btn btn-sec btn-sm" onClick={() => setShowPdf((v) => !v)}>
                <FileText size={14} aria-hidden="true" /> {showPdf ? 'Ẩn PDF gốc' : 'Xem PDF gốc'}
              </button>
            )}
            <button type="button" className="btn btn-sec btn-sm" onClick={onNavigateExams}>
              <ArrowLeft size={14} aria-hidden="true" /> Kho đề
            </button>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_285px] items-start">
          <div className="min-w-0">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 mb-3.5" role="tablist">
              {TABS.map(([k, lbl]) => (
                <button key={k} type="button" role="tab" aria-selected={part === k} className={`pill ${part === k ? 'active' : ''}`} onClick={() => setPart(k)}>
                  {lbl}
                </button>
              ))}
            </div>

            {pdfUrl && showPdf && (
              <div className="card overflow-hidden mb-3.5 border-[var(--ltl-bd)]">
                <div className="flex items-center justify-between px-3 py-2 bg-sky-50 border-b border-[var(--ltl-bd)] text-[12.5px] font-semibold text-[var(--pri)]">
                  <span>Đề PDF gốc (trang {exam.dePage})</span>
                  <a href={`https://drive.google.com/file/d/${VSAT_DRIVE.deId}/view`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                    Mở tab mới <ExternalLink size={13} />
                  </a>
                </div>
                <iframe src={pdfUrl} title={`PDF gốc ${exam.title}`} className="w-full h-[460px] border-0 block" allow="autoplay" />
              </div>
            )}

            {visible.map((x) => {
              const n = String(x.q.number || x.idx + 1);
              return (
                <QuestionCard
                  key={`${exam.id}-${n}`}
                  question={x.q}
                  index={x.idx}
                  userAnswer={ua[n]}
                  prevContext={x.prevContext}
                  onSetTf={onSetTf}
                  onSetMcq={onSetMcq}
                  onSetMatch={onSetMatch}
                  onSetShort={onSetShort}
                />
              );
            })}
          </div>

          <aside className="hidden lg:block sticky top-[72px] card overflow-hidden" aria-label="Bảng điều khiển">
            <div className={`p-3.5 flex items-center justify-between gap-2 border-b ${urgent ? 'bg-red-50 border-red-200' : 'bg-sky-50 border-[var(--ltl-bd)]'}`}>
              <div>
                <div className="text-[11px] font-bold uppercase text-[var(--mu)]">{activeExam.paused ? 'Đang tạm dừng' : 'Thời gian còn lại'}</div>
                <div className={`text-[26px] font-extrabold tabular-nums leading-tight ${urgent ? 'text-[var(--bad)]' : 'text-[var(--pri)]'}`}>
                  {formatTime(activeExam.remainingSec)}
                </div>
              </div>
              <button type="button" className="btn btn-sec btn-sm" onClick={onTogglePause}>
                {activeExam.paused ? 'Tiếp tục' : 'Tạm dừng'}
              </button>
            </div>
            <div className="px-4 pt-3">
              <div className="flex justify-between text-[12.5px] font-semibold mb-1.5">
                <span>Tiến độ</span><span>{done}/{qs.length}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[var(--brand)] to-[var(--pri)] transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
            <div className="p-4">{palette}</div>
            <div className="px-4 pb-4">
              <button type="button" className="btn btn-pri w-full" onClick={() => setShowSubmit(true)}>
                <Check size={16} /> Nộp bài ({done}/{qs.length})
              </button>
            </div>
          </aside>
        </div>
      </main>

      <div className="lg:hidden fixed inset-x-0 bottom-0 z-50 bg-white/95 backdrop-blur border-t border-[var(--bd)] px-3 py-2 flex items-center justify-between gap-2 shadow-lg no-print">
        <div className="flex items-center gap-2">
          <button type="button" className="w-10 h-10 rounded-lg border border-[var(--ltl-bd)] bg-[var(--pri-soft)] text-[var(--pri)] inline-flex items-center justify-center" onClick={onTogglePause} aria-label="Tạm dừng / tiếp tục">
            {activeExam.paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <div className="leading-tight">
            <div className={`text-[17px] font-extrabold tabular-nums ${urgent ? 'text-[var(--bad)]' : 'text-[var(--pri)]'}`}>{formatTime(activeExam.remainingSec)}</div>
            <div className="text-[11px] font-semibold text-[var(--mu)]">{done}/{qs.length} câu</div>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-sec btn-sm min-h-[40px]" onClick={() => setShowSheet(true)}><LayoutGrid size={15} /> Bảng câu</button>
          <button type="button" className="btn btn-pri btn-sm min-h-[40px]" onClick={() => setShowSubmit(true)}><Check size={15} /> Nộp bài</button>
        </div>
      </div>

      {showSheet && (
        <div className="backdrop items-end p-0 no-print" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setShowSheet(false)}>
          <div className="w-full max-w-[540px] bg-white rounded-t-2xl p-4 max-h-[80dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--bd)]">
              <strong className="text-[16px] text-[var(--pri)]">Bảng câu hỏi ({done}/{qs.length})</strong>
              <button type="button" className="btn btn-sec btn-sm !p-1.5" onClick={() => setShowSheet(false)} aria-label="Đóng"><X size={16} /></button>
            </div>
            {palette}
          </div>
        </div>
      )}

      {showSubmit && (
        <div className="backdrop no-print" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setShowSubmit(false)}>
          <div className="modal">
            <h2 className="m-0 mb-2 text-[19px] font-bold text-[var(--pri)]">Xác nhận nộp bài?</h2>
            <p className="m-0 mb-5 text-[14.5px] text-[var(--tx-2)]">
              Bạn đã trả lời <strong>{done}/{qs.length}</strong> câu hỏi. Hệ thống sẽ chấm điểm tự động ngay sau khi nộp.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-sec" onClick={() => setShowSubmit(false)}>Tiếp tục làm</button>
              <button type="button" className="btn btn-pri" onClick={() => { setShowSubmit(false); onSubmitExam(); }}>Nộp &amp; Chấm điểm</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
