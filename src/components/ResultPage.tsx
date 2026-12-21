import { useMemo, useState } from 'react';
import { ArrowLeft, FileDown, FileText, Printer, RotateCcw, X } from 'lucide-react';
import { VSAT_DRIVE } from '../data/exams';
import { formatTime, gradeVsat } from '../utils/grader';
import { loadStudentMeta, saveJson, STORAGE_STUDENT_META } from '../utils/storage';
import type { AttemptRecord, PdfExportOptions, ReviewFilter, VsatExam } from '../types/vsat';
import { PiscesIcon } from './PiscesIcon';
import { QuestionCard } from './QuestionCard';

interface ResultPageProps {
  attempt: AttemptRecord | undefined;
  exam: VsatExam | undefined;
  onStartExam: (examId: string) => void;
  onNavigate: (route: string) => void;
  onNotify: (msg: string) => void;
}

export function ResultPage({ attempt, exam, onStartExam, onNavigate, onNotify }: ResultPageProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [showPdf, setShowPdf] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [pdfOpts, setPdfOpts] = useState<PdfExportOptions>(() => ({
    ...loadStudentMeta(),
    scope: 'all',
  }));

  const graded = useMemo(() => (exam && attempt ? gradeVsat(exam, attempt.answers) : null), [exam, attempt]);

  if (!attempt || !exam || !graded) {
    return (
      <main className="container">
        <div className="card p-10 text-center text-[var(--mu)] border-dashed">
          <p className="m-0 mb-3 font-semibold text-slate-700">
            {!attempt ? 'Không tìm thấy kết quả bài làm.' : 'Đề thi này đã bị xóa khỏi danh sách JSON.'}
          </p>
          <button type="button" className="btn btn-pri" onClick={() => onNavigate(!attempt ? '/exams' : '/history')}>
            {!attempt ? 'Về kho đề' : 'Về lịch sử'}
          </button>
        </div>
      </main>
    );
  }

  const qs = exam.questions;
  const incorrectCount = graded.details.filter((d) => d.status !== 'correct').length;
  const activeFilter: ReviewFilter = isPrinting ? (pdfOpts.scope === 'incorrect' ? 'incorrect' : 'all') : filter;
  const visible = qs
    .map((q, idx) => ({ q, idx, detail: graded.details[idx] }))
    .filter((x) => activeFilter === 'all' || (activeFilter === 'correct' ? x.detail.status === 'correct' : x.detail.status !== 'correct'));

  const parts = [
    ['Phần I (Đ/S)', graded.p1Pts],
    ['Phần II (TN)', graded.p2Pts],
    ['Phần III (Ghép)', graded.p3Pts],
    ['Phần IV (TLN)', graded.p4Pts],
  ] as const;

  const exportPdf = () => {
    saveJson(STORAGE_STUDENT_META, { studentName: pdfOpts.studentName.trim(), studentClass: pdfOpts.studentClass.trim() });
    setShowPdf(false);
    setIsPrinting(true);
    const prev = document.title;
    document.title = `KetQua_VSAT2027_${exam.isCustom ? 'JSON' : `De${exam.num}`}_${graded.totalPts}-${graded.maxScore}d`;
    onNotify('Đang mở hộp thoại xuất PDF…');
    setTimeout(() => {
      window.print();
      setTimeout(() => { document.title = prev; setIsPrinting(false); }, 800);
    }, 100);
  };

  return (
    <main className="container">
      <section className="print-only border border-[var(--pri)] rounded-lg p-3.5 mb-3 bg-white" aria-hidden="true">
        <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[var(--ltl-bd)]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[var(--pri)] text-white inline-flex items-center justify-center"><PiscesIcon size={17} /></span>
            <div>
              <div className="font-bold text-[14.5px] text-[var(--pri)]">PHIẾU KẾT QUẢ BÀI LÀM V-SAT 2027 TOÁN</div>
              <div className="text-[11px] font-semibold text-[var(--brand)]">Lý Vân Phong – LTL</div>
            </div>
          </div>
          <div className="text-right bg-[var(--pri-soft)] border border-blue-200 rounded-lg px-3 py-1">
            <div className="text-[10px] font-bold text-slate-600">TỔNG ĐIỂM</div>
            <div className="text-[19px] font-extrabold text-[var(--pri)]">{graded.totalPts}/{graded.maxScore}đ</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1 text-[12px] text-slate-700 mb-2">
          <div><strong>Đề thi:</strong> {exam.title}</div>
          <div><strong>Nộp lúc:</strong> {attempt.submittedAt}</div>
          {pdfOpts.studentName.trim() && <div><strong>Họ tên:</strong> {pdfOpts.studentName.trim()}</div>}
          {pdfOpts.studentClass.trim() && <div><strong>Lớp:</strong> {pdfOpts.studentClass.trim()}</div>}
          <div><strong>Thời gian:</strong> {formatTime(attempt.elapsedSec)}</div>
          <div><strong>Tối đa:</strong> {graded.fullCorrectQs}/{qs.length} câu</div>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          {parts.map(([l, v]) => (
            <div key={l} className="border border-slate-300 rounded-md py-1 bg-slate-50">
              <div className="text-[10.5px] text-slate-500 font-semibold">{l}</div>
              <div className="text-[13.5px] font-extrabold text-[var(--pri)]">{v}đ</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5 mb-4 grid gap-5 md:grid-cols-[auto_1fr_auto] items-center no-print">
        <div className="w-28 h-28 mx-auto rounded-full bg-gradient-to-br from-[var(--pri)] to-[var(--brand)] text-white flex flex-col items-center justify-center shadow-md">
          <div className="text-[30px] font-extrabold leading-none tabular-nums">{graded.totalPts}</div>
          <div className="text-[12px] text-blue-100 font-semibold mt-1">/ {graded.maxScore} đ</div>
        </div>

        <div className="min-w-0 text-center md:text-left">
          <h1 className="m-0 mb-1 text-[20px] font-bold text-[var(--pri)]">{exam.title}</h1>
          <div className="text-[13px] text-[var(--mu)] mb-3">
            Hoàn thành {graded.fullCorrectQs}/{qs.length} câu tối đa · {formatTime(attempt.elapsedSec)} · {attempt.submittedAt}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {parts.map(([l, v]) => (
              <div key={l} className="rounded-lg bg-[var(--surface-2)] border border-[var(--bd)] px-2.5 py-2">
                <div className="text-[11px] font-semibold text-[var(--mu)]">{l}</div>
                <div className="text-[16px] font-extrabold text-[var(--pri)] tabular-nums">{v}đ</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 md:grid-cols-1 gap-2 min-w-[180px]">
          <button type="button" className="btn btn-brand" onClick={() => setShowPdf(true)}><FileDown size={15} /> Xuất PDF</button>
          <button type="button" className="btn btn-pri" onClick={() => onStartExam(exam.id)}><RotateCcw size={15} /> Làm lại</button>
          {exam.lgPage && (
            <a className="btn btn-sec" href={`https://drive.google.com/file/d/${VSAT_DRIVE.loiGiaiId}/view`} target="_blank" rel="noopener noreferrer">
              <FileText size={15} /> PDF Lời giải
            </a>
          )}
          <button type="button" className="btn btn-sec" onClick={() => onNavigate('/exams')}><ArrowLeft size={15} /> Về kho đề</button>
        </div>
      </section>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar mb-3.5 no-print" role="tablist">
        {(
          [
            ['all', `Tất cả (${qs.length})`],
            ['incorrect', `Sai / Một phần / Trống (${incorrectCount})`],
            ['correct', `Đúng hoàn toàn (${graded.fullCorrectQs})`],
          ] as [ReviewFilter, string][]
        ).map(([k, lbl]) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} className={`pill ${filter === k ? 'active' : ''}`} onClick={() => setFilter(k)}>
            {lbl}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="card p-10 text-center text-[var(--mu)] border-dashed">Không có câu hỏi nào thuộc mục lọc này.</div>
      ) : (
        visible.map((item, i) => (
          <QuestionCard
            key={`${attempt.id}-${item.q.number || item.idx + 1}`}
            question={item.q}
            index={item.idx}
            userAnswer={attempt.answers[String(item.q.number || item.idx + 1)]}
            gradeDetail={item.detail}
            prevContext={i > 0 ? visible[i - 1].q.context ?? null : null}
          />
        ))
      )}

      {showPdf && (
        <div className="backdrop no-print" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setShowPdf(false)}>
          <div className="modal space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="m-0 text-[18px] font-bold text-[var(--pri)]">Xuất kết quả ra PDF</h2>
              <button type="button" className="btn btn-sec btn-sm !p-1.5" onClick={() => setShowPdf(false)} aria-label="Đóng"><X size={16} /></button>
            </div>
            <div>
              <label htmlFor="pdf-name" className="block text-[12.5px] font-bold text-[var(--pri)] mb-1">Họ và tên (tùy chọn)</label>
              <input id="pdf-name" className="input" placeholder="VD: Nguyễn Minh Anh" value={pdfOpts.studentName} onChange={(e) => setPdfOpts((p) => ({ ...p, studentName: e.target.value }))} />
            </div>
            <div>
              <label htmlFor="pdf-class" className="block text-[12.5px] font-bold text-[var(--pri)] mb-1">Lớp / Trường (tùy chọn)</label>
              <input id="pdf-class" className="input" placeholder="VD: 12A1" value={pdfOpts.studentClass} onChange={(e) => setPdfOpts((p) => ({ ...p, studentClass: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`btn ${pdfOpts.scope === 'all' ? 'btn-pri' : 'btn-sec'}`} onClick={() => setPdfOpts((p) => ({ ...p, scope: 'all' }))}>Toàn bộ ({qs.length})</button>
              <button type="button" disabled={incorrectCount === 0} className={`btn ${pdfOpts.scope === 'incorrect' ? 'btn-pri' : 'btn-sec'}`} onClick={() => setPdfOpts((p) => ({ ...p, scope: 'incorrect' }))}>Sai/trống ({incorrectCount})</button>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" className="btn btn-sec" onClick={() => setShowPdf(false)}>Đóng</button>
              <button type="button" className="btn btn-pri" onClick={exportPdf}><Printer size={15} /> In / Lưu PDF</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
