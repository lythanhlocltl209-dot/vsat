import { useState } from 'react';
import { ArrowRight, Clock, Trash2 } from 'lucide-react';
import { formatTime } from '../utils/grader';
import type { AttemptRecord } from '../types/vsat';

interface HistoryPageProps {
  attempts: AttemptRecord[];
  onNavigate: (route: string) => void;
  onClearHistory: () => void;
}

export function HistoryPage({
  attempts,
  onNavigate,
  onClearHistory,
}: HistoryPageProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <main className="container">
      <div className="room-topbar">
        <div>
          <h1 className="room-title">Lịch sử làm bài</h1>
          <div className="text-[12.5px] mt-0.5" style={{ color: 'var(--mu)' }}>
            Lưu cục bộ trên trình duyệt của bạn · Xem lại &amp; xuất PDF bất cứ lúc nào
          </div>
        </div>
        {attempts.length > 0 && (
          <button
            type="button"
            className="btn btn-danger-soft btn-sm"
            onClick={() => setConfirmClear(true)}
          >
            <Trash2 size={14} aria-hidden="true" /> Xóa lịch sử
          </button>
        )}
      </div>

      {attempts.length === 0 ? (
        <div className="empty-state">
          <p className="mb-3.5 font-semibold" style={{ color: 'var(--tx-2)' }}>
            Chưa có lượt làm bài nào.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('/exams')}
          >
            Chọn đề để bắt đầu <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          {/* Desktop / Tablet table (>= 768px) */}
          <div className="table-card table-card-desktop">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Đề thi</th>
                  <th>Điểm số</th>
                  <th>Tối đa</th>
                  <th>Thời gian</th>
                  <th>Ngày nộp</th>
                  <th style={{ textAlign: 'right' }}>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((att) => (
                  <tr key={att.id}>
                    <td
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontWeight: 700,
                        color: 'var(--pri)',
                      }}
                    >
                      {att.examTitle}
                    </td>
                    <td
                      style={{
                        fontWeight: 800,
                        color: 'var(--ok)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {att.score} / {att.maxScore}
                    </td>
                    <td>
                      {att.fullCorrectQs}/{att.totalQ} câu
                    </td>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {formatTime(att.elapsedSec)}
                    </td>
                    <td style={{ color: 'var(--mu)', fontSize: '13px' }}>
                      {att.submittedAt}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onNavigate(`/result/${att.id}`)}
                      >
                        Xem &amp; Xuất PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (< 768px) */}
          <div className="history-mobile-list" aria-label="Danh sách lịch sử làm bài">
            {attempts.map((att) => (
              <article key={att.id} className="history-mobile-card">
                <div className="flex items-start justify-between gap-2">
                  <h2
                    className="m-0 text-[15.5px] font-bold leading-snug"
                    style={{ fontFamily: 'var(--font-serif)', color: 'var(--pri)' }}
                  >
                    {att.examTitle}
                  </h2>
                  <span className="chip chip-ok shrink-0">
                    {att.score}/{att.maxScore}đ
                  </span>
                </div>

                <div
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]"
                  style={{ color: 'var(--mu)' }}
                >
                  <span>
                    Tối đa: <strong style={{ color: 'var(--tx-2)' }}>{att.fullCorrectQs}/{att.totalQ}</strong> câu
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock size={13} aria-hidden="true" /> {formatTime(att.elapsedSec)}
                  </span>
                  <span>{att.submittedAt}</span>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary w-full min-h-[44px]"
                  onClick={() => onNavigate(`/result/${att.id}`)}
                >
                  Xem chi tiết &amp; Xuất PDF
                </button>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Confirm Clear History Modal (never window.confirm) */}
      {confirmClear && (
        <div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmClear(false);
          }}
        >
          <div className="modal-card">
            <h3 id="clear-history-title" className="modal-title">
              Xóa toàn bộ lịch sử làm bài?
            </h3>
            <p className="m-0 mb-5 text-[14px]" style={{ color: 'var(--tx-2)' }}>
              Tất cả <strong>{attempts.length}</strong> lượt nộp bài đã lưu trên trình duyệt này sẽ bị xóa vĩnh viễn.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmClear(false)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-danger-soft"
                onClick={() => {
                  setConfirmClear(false);
                  onClearHistory();
                }}
              >
                Xóa lịch sử
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
