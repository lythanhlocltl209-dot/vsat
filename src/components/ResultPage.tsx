import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  FileDown,
  FileText,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import { VSAT_DRIVE } from '../data/exams';
import { formatTime, gradeVsat } from '../utils/grader';
import {
  loadStudentMeta,
  saveJson,
  STORAGE_STUDENT_META,
} from '../utils/storage';
import type {
  AttemptRecord,
  PdfExportOptions,
  ReviewFilter,
  VsatExam,
} from '../types/vsat';
import { PiscesIcon } from './PiscesIcon';
import { QuestionCard } from './QuestionCard';

interface ResultPageProps {
  attempt: AttemptRecord | undefined;
  exam: VsatExam | undefined;
  onStartExam: (examId: string) => void;
  onNavigate: (route: string) => void;
  onNotify: (msg: string) => void;
}

export function ResultPage({
  attempt,
  exam,
  onStartExam,
  onNavigate,
  onNotify,
}: ResultPageProps) {
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfOptions, setPdfOptions] = useState<PdfExportOptions>(() => {
    const saved = loadStudentMeta();
    return {
      studentName: saved.studentName,
      studentClass: saved.studentClass,
      scope: 'all',
    };
  });
  const [isPrinting, setIsPrinting] = useState(false);

  const graded = useMemo(() => {
    if (!exam || !attempt) return null;
    return gradeVsat(exam, attempt.answers);
  }, [exam, attempt]);

  useEffect(() => {
    const handleAfterPrint = () => {
      setIsPrinting(false);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  if (!attempt) {
    return (
      <main className="container">
        <div className="empty-state">
          <p className="mb-3 font-semibold text-slate-700">
            Không tìm thấy kết quả bài làm.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('/exams')}
          >
            Về kho đề
          </button>
        </div>
      </main>
    );
  }

  if (!exam || !graded) {
    return (
      <main className="container">
        <div className="empty-state">
          <p className="mb-3 font-semibold text-slate-700">
            Đề thi này đã bị xóa khỏi danh sách JSON.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('/history')}
          >
            Về lịch sử
          </button>
        </div>
      </main>
    );
  }

  const qs = exam.questions || [];
  const lgUrl = exam.lgPage
    ? `https://drive.google.com/file/d/${VSAT_DRIVE.loiGiaiId}/view`
    : '';

  const incorrectCount = graded.details.filter((d) => d.status !== 'correct').length;

  const activeFilter: ReviewFilter = isPrinting
    ? pdfOptions.scope === 'incorrect'
      ? 'incorrect'
      : 'all'
    : reviewFilter;

  const visibleItems = qs
    .map((q, idx) => ({
      q,
      idx,
      detail: graded.details[idx],
      prevContext: idx > 0 ? qs[idx - 1].context ?? null : null,
    }))
    .filter((item) => {
      if (activeFilter === 'correct') return item.detail.status === 'correct';
      if (activeFilter === 'incorrect') return item.detail.status !== 'correct';
      return true;
    });

  const handleConfirmExportPdf = () => {
    saveJson(STORAGE_STUDENT_META, {
      studentName: pdfOptions.studentName.trim(),
      studentClass: pdfOptions.studentClass.trim(),
    });
    setShowPdfModal(false);
    setIsPrinting(true);

    const prevTitle = document.title;
    const safeExamCode = exam.isCustom ? 'JSON' : `De${exam.num}`;
    const safeName = pdfOptions.studentName.trim()
      ? `_${pdfOptions.studentName
          .trim()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}`
      : '';
    document.title = `KetQua_VSAT2027_${safeExamCode}${safeName}_${graded.totalPts}-${graded.maxScore}d`;

    const restoreTitle = () => {
      document.title = prevTitle;
      setIsPrinting(false);
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);

    onNotify('Đang mở hộp thoại xuất PDF…');
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
        // Safety fallback in case browser does not fire afterprint (e.g. certain mobile browsers)
        setTimeout(() => {
          document.title = prevTitle;
          setIsPrinting(false);
        }, 1200);
      }, 120);
    });
  };

  return (
    <main className="container">
      {/* Formal A4 Print-Only Report Header (Lý Vân Phong – LTL) */}
      <section className="print-only print-header" aria-hidden="true">
        <div className="print-header-top">
          <div className="print-brand">
            <span className="print-brand-mark">
              <PiscesIcon size={18} />
            </span>
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontWeight: 700,
                  fontSize: '15px',
                  color: '#003D8E',
                }}
              >
                PHIẾU KẾT QUẢ &amp; CHI TIẾT BÀI LÀM V-SAT 2027 TOÁN
              </div>
              <div style={{ fontSize: '11.5px', color: '#0079BC', fontWeight: 600 }}>
                Hệ thống luyện đề trực tuyến · Lý Vân Phong – LTL
              </div>
            </div>
          </div>

          <div className="print-score-box">
            <div style={{ fontSize: '10.5px', color: '#475569', fontWeight: 700 }}>
              TỔNG ĐIỂM
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#003D8E', lineHeight: 1.1 }}>
              {graded.totalPts}{' '}
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                / {graded.maxScore}đ
              </span>
            </div>
          </div>
        </div>

        <div className="print-meta-grid">
          <div>
            <strong>Đề thi:</strong> {exam.title}
          </div>
          <div>
            <strong>Ngày giờ nộp:</strong> {attempt.submittedAt}
          </div>
          {pdfOptions.studentName.trim() && (
            <div>
              <strong>Họ và tên:</strong> {pdfOptions.studentName.trim()}
            </div>
          )}
          {pdfOptions.studentClass.trim() && (
            <div>
              <strong>Lớp / Trường:</strong> {pdfOptions.studentClass.trim()}
            </div>
          )}
          <div>
            <strong>Thời gian làm bài:</strong> {formatTime(attempt.elapsedSec)}
          </div>
          <div>
            <strong>Số câu đạt điểm tối đa:</strong> {graded.fullCorrectQs}/{qs.length} câu
            {pdfOptions.scope === 'incorrect' ? ' (Đang in: Câu sai & bỏ trống)' : ''}
          </div>
        </div>

        <div className="print-breakdown">
          <div className="print-bd-item">
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
              Phần I (Đúng/Sai)
            </div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#003D8E' }}>
              {graded.p1Pts}đ
            </div>
          </div>
          <div className="print-bd-item">
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
              Phần II (Trắc nghiệm)
            </div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#003D8E' }}>
              {graded.p2Pts}đ
            </div>
          </div>
          <div className="print-bd-item">
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
              Phần III (Ghép cột)
            </div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#003D8E' }}>
              {graded.p3Pts}đ
            </div>
          </div>
          <div className="print-bd-item">
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
              Phần IV (Trả lời ngắn)
            </div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#003D8E' }}>
              {graded.p4Pts}đ
            </div>
          </div>
        </div>
      </section>

      {/* Screen Result Hero (exact original layout + Xuất file PDF CTA) */}
      <section className="result-hero no-print">
        <div className="score-ring">
          <div className="score-num">{graded.totalPts}</div>
          <div className="score-den">/ {graded.maxScore} đ</div>
        </div>

        <div className="w-full min-w-0">
          <h1
            className="m-0 mb-1 text-[20px] sm:text-[21px] font-bold"
            style={{ fontFamily: 'var(--font-serif)', color: 'var(--pri)' }}
          >
            {exam.title}
          </h1>
          <div className="text-[13px]" style={{ color: 'var(--mu)' }}>
            Hoàn thành {graded.fullCorrectQs}/{qs.length} câu tối đa · Thời gian:{' '}
            {formatTime(attempt.elapsedSec)} · {attempt.submittedAt}
          </div>
          <div className="breakdown-grid">
            <div className="bd-tile">
              <div className="bd-lbl">Phần I (Đ/S)</div>
              <div className="bd-val">{graded.p1Pts}đ</div>
            </div>
            <div className="bd-tile">
              <div className="bd-lbl">Phần II (TN)</div>
              <div className="bd-val">{graded.p2Pts}đ</div>
            </div>
            <div className="bd-tile">
              <div className="bd-lbl">Phần III (Ghép)</div>
              <div className="bd-val">{graded.p3Pts}đ</div>
            </div>
            <div className="bd-tile">
              <div className="bd-lbl">Phần IV (TLN)</div>
              <div className="bd-val">{graded.p4Pts}đ</div>
            </div>
          </div>
        </div>

        <div className="result-actions">
          <button
            type="button"
            className="btn btn-brand"
            onClick={() => setShowPdfModal(true)}
          >
            <FileDown size={16} aria-hidden="true" /> Xuất kết quả PDF
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onStartExam(exam.id)}
          >
            <RotateCcw size={15} aria-hidden="true" /> Làm lại đề này
          </button>
          {lgUrl && (
            <a
              className="btn btn-secondary"
              href={lgUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FileText size={15} aria-hidden="true" /> PDF Lời giải
            </a>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate('/exams')}
          >
            <ArrowLeft size={15} aria-hidden="true" /> Về kho đề
          </button>
        </div>
      </section>

      {/* Review Filter Strip (screen only) */}
      <div className="part-bar no-print">
        <div className="part-pills no-scrollbar" role="tablist" aria-label="Lọc câu hỏi đã chấm">
          <button
            type="button"
            role="tab"
            aria-selected={reviewFilter === 'all'}
            className={`pill ${reviewFilter === 'all' ? 'active' : ''}`}
            onClick={() => setReviewFilter('all')}
          >
            Tất cả ({qs.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={reviewFilter === 'incorrect'}
            className={`pill ${reviewFilter === 'incorrect' ? 'active' : ''}`}
            onClick={() => setReviewFilter('incorrect')}
          >
            Sai / Một phần / Trống ({incorrectCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={reviewFilter === 'correct'}
            className={`pill ${reviewFilter === 'correct' ? 'active' : ''}`}
            onClick={() => setReviewFilter('correct')}
          >
            Đúng hoàn toàn ({graded.fullCorrectQs})
          </button>
        </div>
      </div>

      {/* Detailed Graded Questions */}
      <div>
        {visibleItems.length === 0 ? (
          <div className="empty-state">
            <p className="m-0 font-semibold text-slate-700">
              Không có câu hỏi nào thuộc mục lọc này.
            </p>
          </div>
        ) : (
          visibleItems.map((item) => {
            const qNum = String(item.q.number || item.idx + 1);
            // In filtered view, show full context if previous visible card didn't have the same context
            const visibleIdx = visibleItems.indexOf(item);
            const effectivePrevContext =
              visibleIdx > 0 ? visibleItems[visibleIdx - 1].q.context ?? null : null;

            return (
              <QuestionCard
                key={`${attempt.id}-${qNum}`}
                question={item.q}
                index={item.idx}
                userAnswer={attempt.answers[qNum]}
                gradeDetail={item.detail}
                prevContext={effectivePrevContext}
              />
            );
          })
        )}
      </div>

      <div className="print-only print-footer-note" aria-hidden="true">
        <span>Lý Vân Phong – LTL · Luyện đề V-SAT 2027 Toán</span>
        <span>Xuất từ kết quả chấm tự động thang điểm 150</span>
      </div>

      {/* Lightweight PDF Export Options Modal */}
      {showPdfModal && (
        <div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdf-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPdfModal(false);
          }}
        >
          <div className="modal-card">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <h3 id="pdf-modal-title" className="modal-title">
                  Xuất kết quả &amp; bài làm ra PDF
                </h3>
                <p className="m-0 text-[13px]" style={{ color: 'var(--mu)' }}>
                  Tạo bản in A4 có đầy đủ điểm 4 phần, đáp án chuẩn và công thức KaTeX sắc nét.
                </p>
              </div>
              <button
                type="button"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-500 shrink-0"
                onClick={() => setShowPdfModal(false)}
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 my-4">
              <div>
                <label
                  htmlFor="pdf-student-name"
                  className="block text-[12.5px] font-bold mb-1"
                  style={{ color: 'var(--pri)' }}
                >
                  Họ và tên thí sinh (tùy chọn)
                </label>
                <input
                  id="pdf-student-name"
                  type="text"
                  className="input"
                  placeholder="VD: Nguyễn Minh Anh"
                  value={pdfOptions.studentName}
                  onChange={(e) =>
                    setPdfOptions((prev) => ({ ...prev, studentName: e.target.value }))
                  }
                />
              </div>

              <div>
                <label
                  htmlFor="pdf-student-class"
                  className="block text-[12.5px] font-bold mb-1"
                  style={{ color: 'var(--pri)' }}
                >
                  Lớp / Trường (tùy chọn)
                </label>
                <input
                  id="pdf-student-class"
                  type="text"
                  className="input"
                  placeholder="VD: 12A1 · THPT Chuyên..."
                  value={pdfOptions.studentClass}
                  onChange={(e) =>
                    setPdfOptions((prev) => ({ ...prev, studentClass: e.target.value }))
                  }
                />
              </div>

              <div>
                <div
                  className="text-[12.5px] font-bold mb-1.5"
                  style={{ color: 'var(--pri)' }}
                >
                  Nội dung chi tiết bài làm trong PDF
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    className={`p-2.5 rounded-lg border text-left text-[13px] font-semibold transition ${
                      pdfOptions.scope === 'all'
                        ? 'border-[#003D8E] bg-[#eff6ff] text-[#003D8E]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                    onClick={() => setPdfOptions((prev) => ({ ...prev, scope: 'all' }))}
                  >
                    Toàn bộ đề ({qs.length} câu)
                  </button>
                  <button
                    type="button"
                    disabled={incorrectCount === 0}
                    className={`p-2.5 rounded-lg border text-left text-[13px] font-semibold transition disabled:opacity-50 ${
                      pdfOptions.scope === 'incorrect'
                        ? 'border-[#003D8E] bg-[#eff6ff] text-[#003D8E]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                    onClick={() =>
                      setPdfOptions((prev) => ({ ...prev, scope: 'incorrect' }))
                    }
                  >
                    Chỉ câu sai &amp; trống ({incorrectCount})
                  </button>
                </div>
              </div>

              <div
                className="rounded-lg p-3 text-[12.5px] leading-relaxed"
                style={{
                  background: '#f0f9ff',
                  border: '1px solid var(--ltl-bd)',
                  color: 'var(--tx-2)',
                }}
              >
                Trong cửa sổ in hiện ra, hãy chọn mục đích là{' '}
                <strong>Lưu dưới dạng PDF (Save as PDF)</strong> và bật{' '}
                <strong>Đồ họa nền (Background graphics)</strong> để giữ nguyên màu đánh dấu đúng/sai.
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowPdfModal(false)}
              >
                Đóng
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmExportPdf}
              >
                <Printer size={15} aria-hidden="true" /> In / Lưu file PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
