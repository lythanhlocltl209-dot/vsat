import { memo } from 'react';
import { MathText } from './MathText';
import type { QuestionGradeDetail, QuestionUserAnswer, VsatQuestion } from '../types/vsat';

interface QuestionCardProps {
  question: VsatQuestion;
  index: number;
  userAnswer: QuestionUserAnswer;
  gradeDetail?: QuestionGradeDetail | null;
  prevContext?: string | null;
  onSetTf?: (qNum: string, subIndex: string, val: boolean) => void;
  onSetMcq?: (qNum: string, val: string) => void;
  onSetMatch?: (qNum: string, col1Id: string, val: string) => void;
  onSetShort?: (qNum: string, val: string) => void;
}

const TYPE_LABELS = {
  tf: 'Đúng / Sai',
  mcq: 'Trắc nghiệm 4 chọn 1',
  match: 'Ghép cột',
  short: 'Trả lời ngắn',
} as const;

export const QuestionCard = memo(function QuestionCard({
  question: q,
  index,
  userAnswer,
  gradeDetail,
  prevContext,
  onSetTf,
  onSetMcq,
  onSetMatch,
  onSetShort,
}: QuestionCardProps) {
  const num = Number(q.number || index + 1);
  const numStr = String(num);
  const isReview = Boolean(gradeDetail);

  let cardCls = 'card qcard p-4 sm:p-5 mb-3.5';
  let chipCls = 'chip chip-blue';
  let chipText = '6,0 điểm';
  if (gradeDetail) {
    if (gradeDetail.status === 'correct') {
      cardCls += ' is-correct';
      chipCls = 'chip chip-ok';
      chipText = `Đúng · ${gradeDetail.earned}/${gradeDetail.maxPts}đ`;
    } else if (gradeDetail.status === 'partial') {
      cardCls += ' is-partial';
      chipCls = 'chip chip-warn';
      chipText = `Một phần · ${gradeDetail.earned}/${gradeDetail.maxPts}đ`;
    } else {
      cardCls += ' is-wrong';
      chipCls = 'chip chip-bad';
      chipText = `${gradeDetail.status === 'blank' ? 'Bỏ trống' : 'Sai'} · 0/${gradeDetail.maxPts}đ`;
    }
  }

  const tfCur = q.type === 'tf' && userAnswer && typeof userAnswer === 'object' ? (userAnswer as Record<string, boolean>) : {};
  const tfDetail = gradeDetail?.type === 'tf' ? gradeDetail : null;
  const mcqCur = q.type === 'mcq' && typeof userAnswer === 'string' ? userAnswer.toUpperCase() : '';
  const mcqDetail = gradeDetail?.type === 'mcq' ? gradeDetail : null;
  const matchCur = q.type === 'match' && userAnswer && typeof userAnswer === 'object' ? (userAnswer as Record<string, string>) : {};
  const matchDetail = gradeDetail?.type === 'match' ? gradeDetail : null;
  const shortCur = q.type === 'short' && userAnswer != null ? String(userAnswer) : '';
  const shortDetail = gradeDetail?.type === 'short' ? gradeDetail : null;

  return (
    <article id={`qcard-${num}`} className={cardCls}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-[15.5px] text-[var(--pri)]">Câu {num}:</span>
          <span className={chipCls}>{chipText}</span>
        </div>
        <span className="text-[12px] font-semibold text-[var(--mu)]">{TYPE_LABELS[q.type]}</span>
      </div>

      {q.context &&
        (q.context !== prevContext ? (
          <div className="rounded-lg border border-[var(--ltl-bd)] border-l-[3px] border-l-[var(--brand)] bg-sky-50 px-3.5 py-2.5 mb-3 text-[14.5px] leading-relaxed overflow-x-auto">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--brand)] mb-1">Dữ kiện chung</div>
            <MathText text={q.context} as="div" />
          </div>
        ) : (
          <div className="text-[12px] font-semibold text-[var(--brand)] mb-2">↑ Dựa vào dữ kiện chung phía trên</div>
        ))}

      <MathText text={q.stem || ''} as="div" className="text-[15px] leading-[1.82] mb-3.5 overflow-x-auto overflow-y-hidden" />

      {q.type === 'tf' && (
        <>
          <table className="tf-table hidden sm:table tf-table-print">
            <thead>
              <tr>
                <th className="text-left">Mệnh đề</th>
                <th className="w-22 text-center">{isReview ? 'Đáp án' : 'Đúng'}</th>
                <th className="w-22 text-center">{isReview ? 'Bạn chọn' : 'Sai'}</th>
              </tr>
            </thead>
            <tbody>
              {q.items.map((it, si) => {
                const lbl = it.label ? `${it.label} ` : `${si + 1}. `;
                const sr = tfDetail?.subRes[si];
                const val = tfCur[String(si)];
                return (
                  <tr key={si}>
                    <td><strong>{lbl}</strong><MathText text={it.text} /></td>
                    {sr ? (
                      <>
                        <td className="text-center font-bold" style={{ color: sr.correct ? 'var(--ok)' : 'var(--bad)' }}>
                          {sr.correct ? 'Đúng' : 'Sai'}
                        </td>
                        <td className="text-center font-bold" style={{ color: sr.user === null ? 'var(--mu)' : sr.ok ? 'var(--ok)' : 'var(--bad)' }}>
                          {sr.user === null ? '—' : `${sr.user ? 'Đúng' : 'Sai'} ${sr.ok ? '✓' : '✗'}`}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="text-center">
                          <button type="button" className={`tf-btn ${val === true ? 'active-t' : ''}`} onClick={() => onSetTf?.(numStr, String(si), true)} aria-pressed={val === true}>Đ</button>
                        </td>
                        <td className="text-center">
                          <button type="button" className={`tf-btn ${val === false ? 'active-f' : ''}`} onClick={() => onSetTf?.(numStr, String(si), false)} aria-pressed={val === false}>S</button>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="flex flex-col gap-2.5 sm:hidden tf-mobile-hide">
            {q.items.map((it, si) => {
              const lbl = it.label ? `${it.label} ` : `${si + 1}. `;
              const sr = tfDetail?.subRes[si];
              const val = tfCur[String(si)];
              return (
                <div key={si} className="border border-[var(--bd)] rounded-[10px] p-3 bg-white">
                  <div className="text-[14.5px] leading-relaxed mb-2.5 overflow-x-auto overflow-y-hidden">
                    <strong>{lbl}</strong><MathText text={it.text} />
                  </div>
                  {sr ? (
                    <div className="flex justify-between gap-2 pt-2 border-t border-dashed border-[var(--bd)] text-[13px]">
                      <span>Đáp án: <strong style={{ color: sr.correct ? 'var(--ok)' : 'var(--bad)' }}>{sr.correct ? 'Đúng' : 'Sai'}</strong></span>
                      <span>Bạn: <strong style={{ color: sr.user === null ? 'var(--mu)' : sr.ok ? 'var(--ok)' : 'var(--bad)' }}>{sr.user === null ? '—' : `${sr.user ? 'Đúng' : 'Sai'} ${sr.ok ? '✓' : '✗'}`}</strong></span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" className={`tf-btn min-h-[42px] ${val === true ? 'active-t' : ''}`} onClick={() => onSetTf?.(numStr, String(si), true)}>Đúng</button>
                      <button type="button" className={`tf-btn min-h-[42px] ${val === false ? 'active-f' : ''}`} onClick={() => onSetTf?.(numStr, String(si), false)}>Sai</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {q.type === 'mcq' && (
        <div className="grid gap-2.5 sm:grid-cols-2 mcq-grid-print">
          {q.options.map((opt) => {
            const k = opt.key.toUpperCase();
            let cls = 'mcq-opt';
            if (mcqDetail) {
              if (k === mcqDetail.correct) cls += ' res-ok';
              else if (k === mcqDetail.user) cls += ' res-bad';
            } else if (mcqCur === k) cls += ' selected';
            return (
              <button key={k} type="button" className={cls} disabled={isReview} onClick={() => !isReview && onSetMcq?.(numStr, k)}>
                <span className="mcq-key">{k}</span>
                <MathText text={opt.text} className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden" />
              </button>
            );
          })}
        </div>
      )}

      {q.type === 'match' && (
        <>
          <table className="match-table mb-3 hidden sm:table match-table-print">
            <thead><tr><th>Cột I</th><th>Cột II</th></tr></thead>
            <tbody>
              <tr>
                <td className="w-1/2 align-top">{q.col1.map((c) => <div key={c.id} className="mb-1.5 last:mb-0 overflow-x-auto overflow-y-hidden"><strong>{c.id}.</strong> <MathText text={c.text} /></div>)}</td>
                <td className="w-1/2 align-top">{q.col2.map((c) => <div key={c.key} className="mb-1.5 last:mb-0 overflow-x-auto overflow-y-hidden"><strong>{c.key}.</strong> <MathText text={c.text} /></div>)}</td>
              </tr>
            </tbody>
          </table>

          <div className="flex flex-col gap-2.5 mb-3 sm:hidden match-mobile-hide">
            {([['Cột I', q.col1.map((c) => [c.id, c.text])], ['Cột II', q.col2.map((c) => [c.key, c.text])]] as [string, string[][]][]).map(([title, list]) => (
              <div key={title} className="border border-[var(--bd)] rounded-[10px] overflow-hidden bg-white">
                <div className="bg-[var(--surface-2)] text-[var(--pri)] text-[12.5px] font-bold px-3 py-1.5 border-b border-[var(--bd)]">{title}</div>
                <div className="p-3 text-[14px] space-y-1.5">{list.map(([k, t]) => <div key={k} className="overflow-x-auto overflow-y-hidden"><strong>{k}.</strong> <MathText text={t} /></div>)}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[var(--surface-2)] border border-[var(--bd)] rounded-[10px] p-3">
            {q.col1.map((c) => {
              const id = String(c.id);
              const sr = matchDetail?.subRes[id];
              if (sr) {
                return (
                  <div key={id} className="text-center text-[13px]">
                    <div className="font-bold text-[var(--pri)]">Ý {id}</div>
                    <div className="font-extrabold" style={{ color: sr.ok ? 'var(--ok)' : sr.user ? 'var(--bad)' : 'var(--mu)' }}>
                      Bạn: {sr.user || '—'} {sr.ok ? '✓' : '✗'}
                    </div>
                    <div className="text-[12px] text-[var(--pri)]">ĐA: <strong>{sr.correct}</strong></div>
                  </div>
                );
              }
              return (
                <div key={id}>
                  <label htmlFor={`m-${num}-${id}`} className="block text-[12px] font-bold text-[var(--pri)] text-center mb-1">Ý {id} →</label>
                  <select id={`m-${num}-${id}`} className="select text-center font-bold" value={matchCur[id] || ''} onChange={(e) => onSetMatch?.(numStr, id, e.target.value)}>
                    <option value="">—</option>
                    {q.col2.map((o) => <option key={o.key} value={o.key.toUpperCase()}>{o.key.toUpperCase()}</option>)}
                  </select>
                </div>
              );
            })}
          </div>
        </>
      )}

      {q.type === 'short' && (
        <div className="flex flex-wrap items-center gap-3 bg-[var(--surface-2)] border border-[var(--bd)] rounded-[10px] p-3">
          {shortDetail ? (
            <>
              <span className="text-[12px] font-extrabold text-[var(--pri)]">BẠN NHẬP:</span>
              <strong style={{ color: shortDetail.status === 'correct' ? 'var(--ok)' : shortDetail.status === 'wrong' ? 'var(--bad)' : 'var(--mu)' }}>
                {shortDetail.user || '(Bỏ trống)'}
              </strong>
              <span className="text-[12px] font-extrabold text-[var(--pri)] sm:ml-4">ĐÁP ÁN:</span>
              <strong style={{ color: 'var(--ok)' }}>{shortDetail.correct}</strong>
            </>
          ) : (
            <>
              <span className="text-[12px] font-extrabold text-[var(--pri)]">KẾT QUẢ:</span>
              <input
                type="text"
                className="input sm:max-w-[220px] font-bold"
                placeholder="VD: -2,5 hoặc 18"
                value={shortCur}
                autoComplete="off"
                onChange={(e) => onSetShort?.(numStr, e.target.value)}
                aria-label={`Đáp án câu ${num}`}
              />
              <span className="text-[12.5px] text-[var(--mu)]">Chấp nhận dấu (,) và (.)</span>
            </>
          )}
        </div>
      )}

      {isReview && q.explanation && (
        <div className="mt-3 p-3 bg-[var(--surface-2)] border border-[var(--bd)] border-l-[3px] border-l-[var(--brand)] rounded-lg text-[14px] text-[var(--tx-2)] overflow-x-auto overflow-y-hidden">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand)] mb-1">Gợi ý / Lời giải</div>
          <MathText text={q.explanation} as="div" />
        </div>
      )}
    </article>
  );
});
