import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  FileDown,
  FileText,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import { WM_URL } from '../data/watermarks';
import {
  convertVsatTo10,
  formatPercent,
  formatScore10Vi,
  formatTime,
  getMasteryTier,
  gradeVsat,
} from '../utils/grader';
import {
  loadStudentMeta,
  safeDriveId,
  saveJson,
  STORAGE_STUDENT_META,
} from '../utils/storage';
import type {
  AppSettings,
  AttemptRecord,
  PdfExportOptions,
  ReviewFilter,
  VsatExam,
} from '../types/vsat';
import { ModalDialog } from './ModalDialog';
import { QuestionCard } from './QuestionCard';
import { ScoreRing } from './ScoreCharts';

interface ResultPageProps {
  attempt: AttemptRecord | undefined;
  exam: VsatExam | undefined;
  settings: AppSettings;
  isAdmin: boolean;
  onStartExam: (examId: string) => void;
  onNavigate: (route: string) => void;
  onNotify: (msg: string) => void;
}

export function ResultPage({
  attempt,
  exam,
  settings,
  isAdmin,
  onStartExam,
  onNavigate,
  onNotify,
}: ResultPageProps) {
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [ruledLines, setRuledLines] = useState(false);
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
          <p className="mb-3 font-semibold" style={{ color: 'var(--tx-2)' }}>
            Không tìm thấy kết quả bài làm.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('/exams')}>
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
          <p className="mb-3 font-semibold" style={{ color: 'var(--tx-2)' }}>
            Đề thi này đã bị xóa khỏi danh sách JSON.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('/history')}>
            Về lịch sử
          </button>
        </div>
      </main>
    );
  }

  const qs = exam.questions || [];
  const canShowPdf = isAdmin || settings.allowStudentPdfLinks;
  const lgId = safeDriveId(settings.driveLoiGiaiId);
  const lgUrl =
    canShowPdf && exam.lgPage && lgId
      ? `https://drive.google.com/file/d/${lgId}/view`
      : '';

  const incorrectCount = graded.details.filter((d) => d.status !== 'correct').length;
  const pct = formatPercent(graded.totalPts, graded.maxScore);
  const tier = getMasteryTier(graded.totalPts, graded.maxScore);
  const converted10 = attempt.converted10 ?? convertVsatTo10(graded.totalPts);

  const partBreakdown = [
    { label: 'Phần I · Đúng / Sai', pts: graded.p1Pts, max: graded.p1Max, color: 'var(--pri-light)' },
    { label: 'Phần II · Trắc nghiệm', pts: graded.p2Pts, max: graded.p2Max, color: 'var(--pri-solid)' },
    { label: 'Phần III · Ghép cột', pts: graded.p3Pts, max: graded.p3Max, color: 'var(--teal)' },
    { label: 'Phần IV · Trả lời ngắn', pts: graded.p4Pts, max: graded.p4Max, color: 'var(--butter-rich)' },
  ].filter((p) => p.max > 0);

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
    const suffix = ruledLines ? '_CachDong' : '';
    document.title = `KetQua_VSAT2027_${safeExamCode}${safeName}_${graded.totalPts}-${graded.maxScore}d${suffix}`;

    const restoreTitle = () => {
      document.title = prevTitle;
      setIsPrinting(false);
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);

    onNotify('Đang mở hộp thoại xuất PDF chuẩn LTL…');
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
        setTimeout(() => {
          document.title = prevTitle;
          setIsPrinting(false);
        }, 1200);
      }, 120);
    });
  };

  return (
    <main className="container">
      {/* Print-Only Centered Song Ngư LTL Watermark (opacity ~17% in source PNG) */}
      <div className="print-only print-watermark" aria-hidden="true">
        <img src={WM_URL} alt="" />
      </div>

      {/* Print-Only LTL Single-Rule Running Header (LTL SKILL §3) */}
      <header className="print-only print-running-header" aria-hidden="true">
        <span className="print-rh-left">
          ▸ {exam.title} — Toán V-SAT 2027
        </span>
        <span className="print-rh-right">{settings.brandSub}</span>
      </header>

      {/* Formal A4 Print-Only Report Header Block */}
      <section className="print-only print-header" aria-hidden="true">
        <div className="print-header-cols">
          <div>
            <div style={{ fontWeight: 700, textTransform: 'uppercase' }}>
              HỆ THỐNG LUYỆN ĐỀ V-SAT 2027
            </div>
            <div style={{ fontWeight: 700, color: '#0079bc' }}>{settings.brandSub}</div>
            <div style={{ fontWeight: 700 }}>
              {exam.isCustom ? 'ĐỀ TỰ CHỌN JSON' : `ĐỀ LUYỆN TẬP SỐ ${exam.num}`}
            </div>
            <div style={{ fontStyle: 'italic', color: '#334155', fontSize: '9pt' }}>
              (Bài làm gồm {visibleItems.length} câu{ruledLines ? ' · Bản cách dòng' : ''})
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 700, textTransform: 'uppercase' }}>
              PHIẾU KẾT QUẢ &amp; CHI TIẾT BÀI LÀM
            </div>
            <div style={{ color: '#0079bc', fontWeight: 600 }}>Ngày nộp: {attempt.submittedAt}</div>
            <div style={{ fontWeight: 700 }}>Môn : Toán (Thang {graded.maxScore} điểm)</div>
            <div style={{ fontStyle: 'italic', color: '#334155', fontSize: '9pt' }}>
              Thời gian làm bài: {formatTime(attempt.elapsedSec)}
            </div>
          </div>
        </div>

        <div className="print-meta-strip">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 18px' }}>
            {pdfOptions.studentName.trim() && (
              <span>
                <strong>Họ và tên:</strong> {pdfOptions.studentName.trim()}
              </span>
            )}
            {pdfOptions.studentClass.trim() && (
              <span>
                <strong>Lớp / Trường:</strong> {pdfOptions.studentClass.trim()}
              </span>
            )}
            <span>
              <strong>Hoàn hảo:</strong> {graded.fullCorrectQs}/{qs.length} câu
              {pdfOptions.scope === 'incorrect' ? ' (Chỉ in câu sai & trống)' : ''}
            </span>
          </div>
          <div className="print-score-highlight">
            {graded.totalPts}/{graded.maxScore} điểm ({pct}%)
          </div>
        </div>

        <div className="print-breakdown">
          {partBreakdown.map((p) => (
            <div key={p.label} className="print-bd-item">
              <div style={{ fontSize: '8.2pt', color: '#334155', fontWeight: 600 }}>{p.label}</div>
              <div style={{ fontSize: '10.5pt', fontWeight: 700, color: '#003d8e' }}>
                {p.pts}/{p.max}đ
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Screen Result Hero with SVG Ring & 4-Part Breakdown Bars */}
      <section className="result-hero anim-enter no-print">
        <ScoreRing
          value={graded.totalPts}
          max={graded.maxScore}
          size={130}
          strokeWidth={11}
          primaryText={`${graded.totalPts}`}
          secondaryText={`/ ${graded.maxScore}đ · ${pct}%`}
          color={tier.color}
          ariaLabel={`Tổng điểm ${graded.totalPts} trên ${graded.maxScore} điểm (${pct}%)`}
        />

        <div className="w-full min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1.5 justify-center md:justify-start">
            <span className={`chip ${tier.chipClass}`}>{tier.label}</span>
            <span className="chip chip-butter">
              Hoàn hảo {graded.fullCorrectQs}/{qs.length} câu
            </span>
          </div>
          <h1
            className="m-0 mb-1 font-bold"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.28rem, 1.05rem + 0.8vw, 1.62rem)',
              color: 'var(--pri)',
            }}
          >
            {exam.title}
          </h1>
          <div className="text-[0.95rem] font-semibold mt-1" style={{ color: 'var(--tx)' }}>
            Quy đổi thang 10: {formatScore10Vi(converted10)}/10
          </div>
          {attempt.joke && (
            <p
              className="m-0 mt-1 mb-1.5 text-[0.95rem] font-bold leading-snug"
              style={{ color: 'var(--pri)' }}
            >
              {attempt.joke}
            </p>
          )}
          <div className="text-[0.82rem]" style={{ color: 'var(--mu)' }}>
            Thời gian: <strong>{formatTime(attempt.elapsedSec)}</strong> · Nộp lúc {attempt.submittedAt}
          </div>

          <div className="breakdown-bars">
            {partBreakdown.map((p) => {
              const pPct = formatPercent(p.pts, p.max);
              return (
                <div key={p.label} className="bd-bar-item">
                  <div className="bd-bar-top">
                    <span style={{ color: 'var(--tx-2)' }}>{p.label}</span>
                    <span className="bd-bar-val">
                      {p.pts}/{p.max}đ ({pPct}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${pPct}%`, background: p.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="result-actions">
          <button type="button" className="btn btn-brand" onClick={() => setShowPdfModal(true)}>
            <FileDown size={16} aria-hidden="true" /> Xuất kết quả PDF
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onStartExam(exam.id)}>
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
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('/exams')}>
            <ArrowLeft size={15} aria-hidden="true" /> Về kho đề
          </button>
        </div>
      </section>

      {/* Review Filter Strip */}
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
            <p className="m-0 font-semibold" style={{ color: 'var(--tx-2)' }}>
              Không có câu hỏi nào thuộc mục lọc này.
            </p>
          </div>
        ) : (
          visibleItems.map((item, visibleIdx) => {
            const qNum = String(item.q.number || item.idx + 1);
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
                showSolutionLines={ruledLines}
              />
            );
          })
        )}
      </div>

      {/* Print-Only LTL Footer (LTL SKILL §3) */}
      <footer className="print-only print-footer-note" aria-hidden="true">
        <span className="print-ft-left">{settings.brandSub}</span>
        <span className="print-ft-right">
          V-SAT 2027 Toán · Thang {graded.maxScore} điểm
        </span>
      </footer>

      {/* Native PDF Export Options Dialog */}
      <ModalDialog
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        ariaLabelledBy="pdf-modal-title"
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h1 id="pdf-modal-title" className="dialog-title">
              Xuất PDF chuẩn LTL
            </h1>
            <p className="m-0 text-[0.82rem]" style={{ color: 'var(--mu)' }}>
              Bản in A4 có watermark Song Ngư LTL mờ 17%, bảng trong suốt viền <code>#A0E9F8</code>, công thức KaTeX và chữ <code>Noto Serif</code>.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => setShowPdfModal(false)}
            aria-label="Đóng"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 my-4">
          <div>
            <label htmlFor="pdf-student-name" className="field-label">
              Họ và tên thí sinh (tùy chọn)
            </label>
            <input
              id="pdf-student-name"
              type="text"
              className="input"
              placeholder="VD: Nguyễn Minh Anh"
              autoFocus
              value={pdfOptions.studentName}
              onChange={(e) =>
                setPdfOptions((prev) => ({ ...prev, studentName: e.target.value }))
              }
            />
          </div>

          <div>
            <label htmlFor="pdf-student-class" className="field-label">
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
            <div className="field-label">Nội dung chi tiết bài làm trong PDF</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                className={`btn ${pdfOptions.scope === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPdfOptions((prev) => ({ ...prev, scope: 'all' }))}
              >
                Toàn bộ đề ({qs.length} câu)
              </button>
              <button
                type="button"
                disabled={incorrectCount === 0}
                className={`btn ${pdfOptions.scope === 'incorrect' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPdfOptions((prev) => ({ ...prev, scope: 'incorrect' }))}
              >
                Câu sai &amp; trống ({incorrectCount})
              </button>
            </div>
          </div>

          <label
            className="flex items-start gap-2.5 p-3 rounded-xl cursor-pointer text-[0.83rem]"
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--ltl-bd)',
              color: 'var(--tx-2)',
            }}
          >
            <input
              type="checkbox"
              className="switch-input mt-0.5"
              checked={ruledLines}
              onChange={(e) => setRuledLines(e.target.checked)}
            />
            <span>
              <strong style={{ color: 'var(--pri)' }}>Bản PDF cách dòng LTL:</strong> chèn nhãn <em>Lời giải:</em> và 6 dòng kẻ ngang <code>#90DDF2</code> (8,5mm) bên dưới mỗi câu để học sinh tự trình bày.
            </span>
          </label>

          <div className="alert-box info">
            <span>
              Trong cửa sổ in, hãy chọn <strong>Lưu dưới dạng PDF (Save as PDF)</strong> và bật{' '}
              <strong>Đồ họa nền (Background graphics)</strong> để hiện rõ watermark Song Ngư LTL và màu tiêu đề bảng.
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => setShowPdfModal(false)}>
            Đóng
          </button>
          <button type="button" className="btn btn-primary" onClick={handleConfirmExportPdf}>
            <Printer size={15} aria-hidden="true" /> In / Lưu file PDF
          </button>
        </div>
      </ModalDialog>
    </main>
  );
}
