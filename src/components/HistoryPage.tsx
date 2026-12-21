import { useState } from 'react';
import { ArrowRight, Clock, Trash2 } from 'lucide-react';
import { formatTime } from '../utils/grader';
import type { AttemptRecord } from '../types/vsat';

interface HistoryPageProps {
  attempts: AttemptRecord[];
  onNavigate: (route: string) => void;
  onClearHistory: () => void;
}

export function HistoryPage({ attempts, onNavigate, onClearHistory }: HistoryPageProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <main className="container">
      <div className="card px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="m-0 text-[18px] font-bold text-[var(--pri)]">Lịch sử làm bài</h1>
          <div className="text-[12.5px] text-[var(--mu)]">Lưu cục bộ trên trình duyệt · Xem lại &amp; xuất PDF bất cứ lúc nào</div>
        </div>
        {attempts.length > 0 && (
          <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmClear(true)}>
            <Trash2 size={14} /> Xóa lịch sử
          </button>
        )}
      </div>

      {attempts.length === 0 ? (
        <div className="card p-10 text-center text-[var(--mu)] border-dashed">
          <p className="m-0 mb-3 font-semibold text-slate-700">Chưa có lượt làm bài nào.</p>
          <button type="button" className="btn btn-pri" onClick={() => onNavigate('/exams')}>
            Chọn đề để bắt đầu <ArrowRight size={15} />
          </button>
        </div>
      ) : (
        <>
          <div className="hidden md:block card overflow-x-auto">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr className="bg-[var(--surface-2)] text-[var(--pri)] text-[12.5px] text-left">
                  <th className="px-4 py-3 border-b border-[var(--bd)]">Đề thi</th>
                  <th className="px-4 py-3 border-b border-[var(--bd)]">Điểm</th>
                  <th className="px-4 py-3 border-b border-[var(--bd)]">Tối đa</th>
                  <th className="px-4 py-3 border-b border-[var(--bd)]">Thời gian</th>
                  <th className="px-4 py-3 border-b border-[var(--bd)]">Ngày nộp</th>
                  <th className="px-4 py-3 border-b border-[var(--bd)] text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id} className="border-b last:border-b-0 border-slate-100">
                    <td className="px-4 py-3 font-bold text-[var(--pri)]">{a.examTitle}</td>
                    <td className="px-4 py-3 font-extrabold text-[var(--ok)] tabular-nums">{a.score}/{a.maxScore}</td>
                    <td className="px-4 py-3 tabular-nums">{a.fullCorrectQs}/{a.totalQ} câu</td>
                    <td className="px-4 py-3 tabular-nums">{formatTime(a.elapsedSec)}</td>
                    <td className="px-4 py-3 text-[13px] text-[var(--mu)]">{a.submittedAt}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" className="btn btn-sec btn-sm" onClick={() => onNavigate(`/result/${a.id}`)}>Xem &amp; PDF</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 md:hidden">
            {attempts.map((a) => (
              <article key={a.id} className="card p-4 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="m-0 text-[15px] font-bold text-[var(--pri)]">{a.examTitle}</h2>
                  <span className="chip chip-ok shrink-0">{a.score}/{a.maxScore}đ</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[var(--mu)]">
                  <span>Tối đa: <strong>{a.fullCorrectQs}/{a.totalQ}</strong></span>
                  <span className="inline-flex items-center gap-1 tabular-nums"><Clock size={13} /> {formatTime(a.elapsedSec)}</span>
                  <span>{a.submittedAt}</span>
                </div>
                <button type="button" className="btn btn-sec w-full" onClick={() => onNavigate(`/result/${a.id}`)}>Xem chi tiết &amp; PDF</button>
              </article>
            ))}
          </div>
        </>
      )}

      {confirmClear && (
        <div className="backdrop no-print" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setConfirmClear(false)}>
          <div className="modal">
            <h2 className="m-0 mb-2 text-[19px] font-bold text-[var(--pri)]">Xóa toàn bộ lịch sử?</h2>
            <p className="m-0 mb-5 text-[14px] text-[var(--tx-2)]">
              Tất cả <strong>{attempts.length}</strong> lượt nộp bài đã lưu sẽ bị xóa vĩnh viễn.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-sec" onClick={() => setConfirmClear(false)}>Hủy</button>
              <button type="button" className="btn btn-danger" onClick={() => { setConfirmClear(false); onClearHistory(); }}>Xóa lịch sử</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
