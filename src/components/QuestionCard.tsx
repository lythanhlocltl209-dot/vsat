import { memo, useState } from 'react';
import { AlertTriangle, Check, Eye, Flag, RotateCcw, StickyNote, Volume2, X, ZoomIn } from 'lucide-react';
import { MathText } from './MathText';
import type {
  MatchGradeDetail,
  McqGradeDetail,
  QuestionGradeDetail,
  QuestionUserAnswer,
  ShortGradeDetail,
  TfGradeDetail,
  VsatQuestion,
} from '../types/vsat';

interface QuestionCardProps {
  question: VsatQuestion;
  index: number;
  userAnswer: QuestionUserAnswer;
  gradeDetail?: QuestionGradeDetail | null;
  prevContext?: string | null;
  revealAnswer?: boolean;
  showSolutionLines?: boolean;
  hideExplanation?: boolean;
  isFlagged?: boolean;
  practiceMode?: boolean;
  eliminatedKeys?: string[];
  onToggleEliminate?: (qNum: string, key: string) => void;
  onToggleFlag?: (qNum: string) => void;
  onClearAnswer?: (qNum: string) => void;
  onReportIssue?: (qNum: string) => void;
  onOpenLightbox?: (src: string, alt: string) => void;
  onSetTf?: (qNum: string, subIndex: string, val: boolean) => void;
  onSetMcq?: (qNum: string, val: string) => void;
  onSetMatch?: (qNum: string, col1Id: string, val: string) => void;
  onSetShort?: (qNum: string, val: string) => void;
}

export const QuestionCard = memo(function QuestionCard({
  question: q,
  index,
  userAnswer,
  gradeDetail,
  prevContext,
  revealAnswer = false,
  showSolutionLines = false,
  hideExplanation = false,
  isFlagged = false,
  practiceMode = false,
  eliminatedKeys,
  onToggleEliminate,
  onToggleFlag,
  onClearAnswer,
  onReportIssue,
  onOpenLightbox,
  onSetTf,
  onSetMcq,
  onSetMatch,
  onSetShort,
}: QuestionCardProps) {
  const [practicePeek, setPracticePeek] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [localNote, setLocalNote] = useState('');

  const handleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const plain = `Câu ${num}. ${(q.stem || '').replace(/\$[^$]*\$/g, ' biểu thức toán học ')}`;
    const utter = new SpeechSynthesisUtterance(plain);
    utter.lang = 'vi-VN';
    window.speechSynthesis.speak(utter);
  };
  const effectiveReveal = revealAnswer || (practiceMode && practicePeek);
  const num = Number(q.number || index + 1);
  const numStr = String(num);
  const isReview = Boolean(gradeDetail);

  const typeLabel =
    q.type === 'tf'
      ? 'Đúng / Sai'
      : q.type === 'mcq'
        ? 'Trắc nghiệm 4 chọn 1'
        : q.type === 'match'
          ? 'Ghép cột'
          : 'Trả lời ngắn';

  const typeChipClass =
    q.type === 'tf'
      ? 'chip-blue'
      : q.type === 'mcq'
        ? 'chip-cyan'
        : q.type === 'match'
          ? 'chip-teal'
          : 'chip-butter';

  let cardCls = `qcard type-${q.type}`;
  let chipCls = 'chip chip-neutral';
  let chipText = '6,0 điểm';

  if (isReview && gradeDetail) {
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

  const tfCur =
    q.type === 'tf' && userAnswer && typeof userAnswer === 'object'
      ? (userAnswer as Record<string, boolean>)
      : {};
  const tfDetail = isReview && gradeDetail?.type === 'tf' ? (gradeDetail as TfGradeDetail) : null;

  const mcqCur = q.type === 'mcq' && typeof userAnswer === 'string' ? userAnswer.toUpperCase() : '';
  const mcqDetail = isReview && gradeDetail?.type === 'mcq' ? (gradeDetail as McqGradeDetail) : null;

  const matchCur =
    q.type === 'match' && userAnswer && typeof userAnswer === 'object'
      ? (userAnswer as Record<string, string>)
      : {};
  const matchDetail =
    isReview && gradeDetail?.type === 'match' ? (gradeDetail as MatchGradeDetail) : null;

  const shortCur =
    q.type === 'short' && userAnswer !== undefined && userAnswer !== null ? String(userAnswer) : '';
  const shortDetail =
    isReview && gradeDetail?.type === 'short' ? (gradeDetail as ShortGradeDetail) : null;

  const scoreTag = isReview && gradeDetail
    ? `(${String(gradeDetail.earned).replace('.', ',')}/${gradeDetail.maxPts},0 điểm)`
    : '(6,0 điểm)';

  return (
    <article id={`qcard-${num}`} className={cardCls}>
      <div className="qhead">
        <div className="qhead-left">
          <span className="qprefix">Câu {num}:[LTL]</span>
          <span className="qscore-ltl">{scoreTag}</span>
          {q.topic && <span className="chip chip-neutral !text-[10.5px] no-print">{q.topic}</span>}
          {q.difficulty && <span className="chip chip-butter !text-[10.5px] no-print">{q.difficulty}</span>}
          {isReview && (
            <span className={chipCls}>
              {gradeDetail?.status === 'correct' && <Check size={12} aria-hidden="true" />}
              {(gradeDetail?.status === 'wrong' || gradeDetail?.status === 'blank') && (
                <X size={12} aria-hidden="true" />
              )}
              {chipText}
            </span>
          )}
          {effectiveReveal && !isReview && (
            <span className="chip chip-warn">
              <Eye size={11} aria-hidden="true" /> Đáp án Admin
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap qhead-actions">
          {!isReview && onToggleFlag && (
            <button
              type="button"
              className={`btn btn-sm no-print min-h-[34px] sm:min-h-0 !px-2.5 sm:!px-2 !py-1 !text-[11.5px] ${isFlagged ? 'btn-warn-soft' : 'btn-secondary'}`}
              onClick={() => onToggleFlag(numStr)}
              aria-pressed={isFlagged}
              title={isFlagged ? 'Bỏ Đánh Ấn xem lại' : 'Đánh Ấn xem lại (phím F)'}
            >
              <Flag size={13} aria-hidden="true" />
              <span>{isFlagged ? 'Đã Đánh Ấn' : 'Đánh Ấn'}</span>
            </button>
          )}
          {!isReview && practiceMode && (
            <button
              type="button"
              className={`btn btn-sm no-print min-h-[34px] sm:min-h-0 !px-2.5 sm:!px-2 !py-1 !text-[11.5px] ${practicePeek ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPracticePeek((v) => !v)}
            >
              <Eye size={13} aria-hidden="true" />
              <span>{practicePeek ? 'Ẩn đáp án' : 'Thử Pháp'}</span>
            </button>
          )}
          {!isReview && onClearAnswer && userAnswer !== undefined && (
            <button
              type="button"
              className="btn btn-secondary btn-sm no-print min-h-[34px] min-w-[34px] sm:min-h-0 sm:min-w-0 !px-2 !py-1 !text-[11.5px]"
              onClick={() => onClearAnswer(numStr)}
              title="Xóa lựa chọn của câu này"
              aria-label={`Xóa lựa chọn câu ${num}`}
            >
              <RotateCcw size={13} aria-hidden="true" />
            </button>
          )}
          {!isReview && (
            <button
              type="button"
              className={`btn btn-sm no-print min-h-[34px] min-w-[34px] sm:min-h-0 sm:min-w-0 !px-2 !py-1 !text-[11.5px] ${showNote || localNote ? 'btn-warn-soft' : 'btn-secondary'}`}
              onClick={() => setShowNote((v) => !v)}
              title="Ghi chú nhanh nháp cho câu này"
              aria-label={`Ghi chú câu ${num}`}
            >
              <StickyNote size={13} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm no-print min-h-[34px] min-w-[34px] sm:min-h-0 sm:min-w-0 !px-2 !py-1 !text-[11.5px]"
            onClick={handleReadAloud}
            title="Đọc đề bằng giọng nói"
            aria-label={`Đọc đề câu ${num}`}
          >
            <Volume2 size={13} aria-hidden="true" />
          </button>
          {onReportIssue && (
            <button
              type="button"
              className="btn btn-secondary btn-sm no-print min-h-[34px] min-w-[34px] sm:min-h-0 sm:min-w-0 !px-2 !py-1 !text-[11.5px]"
              onClick={() => onReportIssue(numStr)}
              title="Báo lỗi đề hoặc đáp án câu này"
              aria-label={`Báo lỗi câu ${num}`}
            >
              <AlertTriangle size={13} aria-hidden="true" />
            </button>
          )}
          <span className={`chip ${typeChipClass}`}>{typeLabel}</span>
        </div>
      </div>

      {q.context &&
        (q.context !== prevContext ? (
          <div className="qcontext">
            <div className="qcontext-lbl">Dữ kiện chung</div>
            <MathText text={q.context} as="div" />
          </div>
        ) : (
          <div className="qcontext-ref">↑ Dựa vào dữ kiện chung phía trên</div>
        ))}

      <MathText text={q.stem || ''} as="div" className="qstem" />
      {showNote && (
        <div className="no-print my-2">
          <input
            type="text"
            className="input !py-2 !text-base sm:!text-[12.5px]"
            placeholder="Ghi chú nhanh ý tưởng giải câu này..."
            value={localNote}
            onChange={(e) => setLocalNote(e.target.value)}
          />
        </div>
      )}

      {q.image && (
        <div className="my-3 flex justify-center">
          <button
            type="button"
            className="relative group bg-transparent border-0 p-0 cursor-zoom-in max-w-full"
            onClick={() => onOpenLightbox?.(q.image!, `Hình minh họa Câu ${num}`)}
            aria-label={`Phóng to hình minh họa Câu ${num}`}
          >
            <img
              src={q.image}
              alt={`Hình minh họa Câu ${num} (${typeLabel})`}
              width={q.imageWidth}
              height={q.imageHeight}
              className="q-exam-img max-w-full h-auto rounded-lg border"
              style={{ borderColor: 'var(--bd)' }}
              loading="lazy"
              decoding="async"
            />
            <span className="no-print absolute bottom-2 right-2 px-2 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 opacity-80 group-hover:opacity-100" style={{ background: 'rgba(0,0,0,0.65)', color: '#fff' }}>
              <ZoomIn size={12} aria-hidden="true" /> Phóng to
            </span>
          </button>
        </div>
      )}

      {/* PART I: TRUE / FALSE */}
      {q.type === 'tf' && (
        <>
          <table className="tf-table tf-table-desktop">
            <thead>
              <tr>
                <th>Mệnh đề</th>
                {isReview ? (
                  <>
                    <th>Đáp án</th>
                    <th>Bạn chọn</th>
                  </>
                ) : (
                  <>
                    <th>Đúng</th>
                    <th>Sai</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {(q.items || []).map((it, si) => {
                const labelText = it.label ? `${it.label} ` : `${si + 1}. `;
                if (isReview && tfDetail) {
                  const sr = tfDetail.subRes[si];
                  return (
                    <tr key={si}>
                      <td>
                        <strong>{labelText}</strong>
                        <MathText text={it.text || ''} />
                      </td>
                      <td className="tf-col">
                        <strong style={{ color: sr.correct ? 'var(--ok)' : 'var(--bad)' }}>
                          {sr.correct ? 'Đúng' : 'Sai'}
                        </strong>
                      </td>
                      <td className="tf-col">
                        {sr.user === null ? (
                          <span style={{ color: 'var(--mu)' }}>—</span>
                        ) : (
                          <strong style={{ color: sr.ok ? 'var(--ok)' : 'var(--bad)' }}>
                            {sr.user ? 'Đúng' : 'Sai'} {sr.ok ? '✓' : '✗'}
                          </strong>
                        )}
                      </td>
                    </tr>
                  );
                }

                const val = tfCur[String(si)];
                return (
                  <tr key={si}>
                    <td>
                      <strong>{labelText}</strong>
                      <MathText text={it.text || ''} />
                    </td>
                    <td className="tf-col">
                      <button
                        type="button"
                        className={`tf-btn ${val === true ? 'active-t' : ''}`}
                        onClick={() => onSetTf?.(numStr, String(si), true)}
                        aria-label={`Câu ${num} ý ${labelText} Đúng`}
                        aria-pressed={val === true}
                      >
                        Đ
                      </button>
                    </td>
                    <td className="tf-col">
                      <button
                        type="button"
                        className={`tf-btn ${val === false ? 'active-f' : ''}`}
                        onClick={() => onSetTf?.(numStr, String(si), false)}
                        aria-label={`Câu ${num} ý ${labelText} Sai`}
                        aria-pressed={val === false}
                      >
                        S
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="tf-mobile-list">
            {(q.items || []).map((it, si) => {
              const labelText = it.label ? `${it.label} ` : `${si + 1}. `;
              if (isReview && tfDetail) {
                const sr = tfDetail.subRes[si];
                return (
                  <div key={si} className="tf-mobile-item">
                    <div className="tf-mobile-text">
                      <strong>{labelText}</strong>
                      <MathText text={it.text || ''} />
                    </div>
                    <div className="tf-mobile-review">
                      <span>
                        Đáp án:{' '}
                        <strong style={{ color: sr.correct ? 'var(--ok)' : 'var(--bad)' }}>
                          {sr.correct ? 'Đúng' : 'Sai'}
                        </strong>
                      </span>
                      <span>
                        Bạn chọn:{' '}
                        {sr.user === null ? (
                          <span style={{ color: 'var(--mu)' }}>—</span>
                        ) : (
                          <strong style={{ color: sr.ok ? 'var(--ok)' : 'var(--bad)' }}>
                            {sr.user ? 'Đúng' : 'Sai'} {sr.ok ? '✓' : '✗'}
                          </strong>
                        )}
                      </span>
                    </div>
                  </div>
                );
              }

              const val = tfCur[String(si)];
              return (
                <div key={si} className="tf-mobile-item">
                  <div className="tf-mobile-text">
                    <strong>{labelText}</strong>
                    <MathText text={it.text || ''} />
                  </div>
                  <div className="tf-mobile-actions">
                    <button
                      type="button"
                      className={`tf-btn ${val === true ? 'active-t' : ''}`}
                      onClick={() => onSetTf?.(numStr, String(si), true)}
                      aria-pressed={val === true}
                    >
                      Đúng
                    </button>
                    <button
                      type="button"
                      className={`tf-btn ${val === false ? 'active-f' : ''}`}
                      onClick={() => onSetTf?.(numStr, String(si), false)}
                      aria-pressed={val === false}
                    >
                      Sai
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* PART II: MULTIPLE CHOICE */}
      {q.type === 'mcq' && (
        <div className="mcq-grid">
          {(q.options || []).map((opt) => {
            const k = String(opt.key).toUpperCase();
            let cls = 'mcq-opt';
            if (isReview && mcqDetail) {
              if (k === mcqDetail.correct) cls += ' res-ok';
              else if (k === mcqDetail.user && k !== mcqDetail.correct) cls += ' res-bad';
            } else if (mcqCur === k) {
              cls += ' selected';
            }
            const isElim = !isReview && Boolean(eliminatedKeys?.includes(k));
            if (isElim) cls += ' is-eliminated';
            return (
              <button
                key={k}
                type="button"
                className={cls}
                disabled={isReview}
                onClick={() => !isReview && onSetMcq?.(numStr, k)}
                onContextMenu={(e) => {
                  if (!isReview && onToggleEliminate) {
                    e.preventDefault();
                    onToggleEliminate(numStr, k);
                  }
                }}
                title={!isReview ? 'Nhấp chuột phải để gạch loại phương án nhiễu' : undefined}
                aria-pressed={!isReview ? mcqCur === k : undefined}
              >
                <span className="mcq-key">{k}</span>
                <MathText text={opt.text || ''} className="mcq-text" />
              </button>
            );
          })}
        </div>
      )}

      {/* PART III: MATCHING */}
      {q.type === 'match' && (
        <>
          <table className="match-table match-table-desktop">
            <thead>
              <tr>
                <th>Cột I</th>
                <th>Cột II</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  {(q.col1 || []).map((c) => (
                    <div key={c.id} className="match-item">
                      <strong>{c.id}.</strong> <MathText text={c.text || ''} />
                    </div>
                  ))}
                </td>
                <td>
                  {(q.col2 || []).map((c) => (
                    <div key={c.key} className="match-item">
                      <strong>{c.key}.</strong> <MathText text={c.text || ''} />
                    </div>
                  ))}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="match-mobile">
            <div className="match-mobile-col">
              <div className="match-mobile-hdr">Cột I</div>
              <div className="match-mobile-body">
                {(q.col1 || []).map((c) => (
                  <div key={c.id} className="match-item">
                    <strong>{c.id}.</strong> <MathText text={c.text || ''} />
                  </div>
                ))}
              </div>
            </div>
            <div className="match-mobile-col">
              <div className="match-mobile-hdr">Cột II</div>
              <div className="match-mobile-body">
                {(q.col2 || []).map((c) => (
                  <div key={c.key} className="match-item">
                    <strong>{c.key}.</strong> <MathText text={c.text || ''} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {isReview && matchDetail ? (
            <div className="match-picks">
              {(q.col1 || []).map((c) => {
                const id = String(c.id);
                const sr = matchDetail.subRes[id];
                const col = sr.ok ? 'var(--ok)' : sr.user ? 'var(--bad)' : 'var(--mu)';
                return (
                  <div key={id} className="text-center text-[13px]">
                    <div className="font-bold" style={{ color: 'var(--pri)' }}>
                      Ý {id}
                    </div>
                    <div className="font-extrabold" style={{ color: col }}>
                      Bạn: {sr.user || '—'} {sr.ok ? '✓' : '✗'}
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--pri)' }}>
                      Đáp án: <strong>{sr.correct}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="match-picks">
              {(q.col1 || []).map((c) => {
                const id = String(c.id);
                const keys = (q.col2 || []).map((col2Item) => String(col2Item.key).toUpperCase());
                const picked = matchCur[id] || '';
                return (
                  <div key={id}>
                    <label htmlFor={`m-${num}-${id}`}>Ý {id} →</label>
                    <select
                      id={`m-${num}-${id}`}
                      className={`match-select ${picked ? 'filled' : ''}`}
                      value={picked}
                      onChange={(e) => onSetMatch?.(numStr, id, e.target.value)}
                    >
                      <option value="">—</option>
                      {keys.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* PART IV: SHORT ANSWER */}
      {q.type === 'short' &&
        (isReview && shortDetail ? (
          <div className="short-box">
            <div className="flex flex-wrap items-center gap-2">
              <span className="short-lbl">BẠN NHẬP:</span>
              <strong
                className="text-[15.5px]"
                style={{
                  color:
                    shortDetail.status === 'correct'
                      ? 'var(--ok)'
                      : shortDetail.status === 'wrong'
                        ? 'var(--bad)'
                        : 'var(--mu)',
                }}
              >
                {shortDetail.user || '(Bỏ trống)'}
              </strong>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:ml-4">
              <span className="short-lbl">ĐÁP ÁN:</span>
              <strong className="text-[15.5px]" style={{ color: 'var(--ok)' }}>
                {shortDetail.correct}
              </strong>
            </div>
          </div>
        ) : (
          <div className="short-box flex-col !items-stretch gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="short-lbl">KẾT QUẢ:</span>
              <input
                type="text"
                inputMode="decimal"
                className="input flex-1 min-w-[160px]"
                placeholder="VD: -2,5 hoặc 3/2 hoặc 18"
                value={shortCur}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => onSetShort?.(numStr, e.target.value)}
                aria-label={`Đáp án câu ${num}`}
              />
              <div className="flex items-center gap-1 no-print" aria-label="Phím ký tự toán nhanh">
                {['-', ',', '.', '/'].map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    className="btn btn-secondary btn-sm !min-w-[34px] !min-h-[34px] !px-2 font-mono font-bold"
                    onClick={() => onSetShort?.(numStr, `${shortCur}${sym}`)}
                    aria-label={`Chèn ký tự ${sym}`}
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>
            {shortCur.trim() !== '' && /[^0-9.,/+\-\s]/.test(shortCur) ? (
              <span className="text-[12px] font-semibold" style={{ color: 'var(--warn)' }} role="alert">
                Lưu ý: Đáp án V-SAT thường chỉ gồm số, dấu trừ (-), dấu phẩy/chấm hoặc phân số (/).
              </span>
            ) : (
              <span className="text-[12px]" style={{ color: 'var(--mu)' }}>
                Chấp nhận dấu phẩy (,), dấu chấm (.) và phân số (VD: 3/2 = 1,5).
              </span>
            )}
          </div>
        ))}

      {/* Admin live answer peek while inside ExamRoom */}
      {effectiveReveal && !isReview && (
        <div className="q-answer-peek">
          <strong>Đáp án chuẩn:</strong>{' '}
          {q.type === 'tf' &&
            (q.items || [])
              .map((it, si) => `${it.label || `${si + 1})`} ${q.answer[si] ? 'Đúng' : 'Sai'}`)
              .join(' · ')}
          {q.type === 'mcq' && String(q.answer).toUpperCase()}
          {q.type === 'match' &&
            (q.col1 || [])
              .map((c) => `${c.id} → ${q.answer[String(c.id)] || '—'}`)
              .join(' · ')}
          {q.type === 'short' && String(q.answer)}
        </div>
      )}

      {/* Explanation shown in review mode or Admin answer peek */}
      {(isReview || effectiveReveal) && !hideExplanation && q.explanation && (() => {
        // Strip duplicated "[EMPIRE TEAM] ... <quick answer>" header if present
        let raw = q.explanation.trim();
        const hdrMatch = raw.match(/(?:^|\n)\s*(?:[ĐS]{4}|(?:Đúng|Sai)(?:\s+(?:Đúng|Sai)){3}|Chọn\s+[A-D]\b[^\n]*|Đáp\s*án\s*:[^\n]*)\s*(?:\n|$)/i);
        if (raw.includes('[EMPIRE TEAM]') && hdrMatch && hdrMatch.index !== undefined) {
          raw = raw.slice(hdrMatch.index + hdrMatch[0].length).trim();
        } else {
          raw = raw.replace(/^\s*\[EMPIRE TEAM\][\s\S]*?(?=(?:^|\n)\s*(?:a\)|1\.))/i, '').trim();
        }

        const tfParts =
          q.type === 'tf'
            ? raw.split(/(?=(?:^|\n)\s*[a-d]\)\s)/i).map((s) => s.trim()).filter(Boolean)
            : [];
        const matchParts =
          q.type === 'match'
            ? raw.split(/(?=(?:^|\n)\s*[1-4]\.\s)/).map((s) => s.trim()).filter(Boolean)
            : [];
        const genericLines =
          q.type !== 'tf' && q.type !== 'match'
            ? raw
                .replace(/\s*(⇒|⇔|(?<![^\s.;:])Vậy\b)/g, '\n$1')
                .split(/\n+/)
                .map((s) => s.trim())
                .filter(Boolean)
            : [];

        return (
          <div className="qexplanation">
            <div
              className="text-[0.72rem] font-bold uppercase tracking-wider mb-1.5"
              style={{ fontFamily: 'var(--font-ui)', color: 'var(--pri)' }}
            >
              Lời giải / Gợi ý
            </div>
            {q.type === 'tf' && Array.isArray(q.answer) && (
              <div className="qexp-badges">
                {q.answer.map((val, idx) => (
                  <span key={idx} className={`chip ${val ? 'chip-ok' : 'chip-bad'}`}>
                    {String.fromCharCode(97 + idx)}) {val ? 'Đúng' : 'Sai'}
                  </span>
                ))}
              </div>
            )}
            {q.type === 'tf' && tfParts.length > 0 ? (
              tfParts.map((part, idx) => {
                const m = part.match(/^([a-d])\)\s*([\s\S]*)$/i);
                const letter = m ? m[1].toLowerCase() : '';
                const ansIdx = letter ? letter.charCodeAt(0) - 97 : -1;
                const isTrue = ansIdx >= 0 && Array.isArray(q.answer) ? Boolean(q.answer[ansIdx]) : null;
                return (
                  <div key={idx} className="qexp-item">
                    {m ? (
                      <>
                        <span className={`qexp-label ${isTrue === true ? 'is-true' : isTrue === false ? 'is-false' : ''}`}>
                          {letter})
                        </span>
                        <MathText text={m[2]} />
                      </>
                    ) : (
                      <MathText text={part} />
                    )}
                  </div>
                );
              })
            ) : q.type === 'match' && matchParts.length > 0 ? (
              matchParts.map((part, idx) => (
                <div key={idx} className="qexp-item">
                  <MathText text={part} />
                </div>
              ))
            ) : (
              genericLines.map((line, idx) => (
                <div key={idx} className="qexp-item">
                  <MathText text={line} />
                </div>
              ))
            )}
          </div>
        );
      })()}

      {/* Optional LTL "PDF cách dòng" ruled writing lines (#90DDF2, 0.75pt, 8.5mm) */}
      {showSolutionLines && (
        <div className="print-only print-solution-lines" aria-hidden="true">
          <div className="print-sol-label">Lời giải:</div>
          {Array.from({ length: q.type === 'tf' || q.type === 'short' ? 8 : q.type === 'match' ? 6 : 5 }).map((_, lineIdx) => (
            <div key={lineIdx} className="print-sol-rule" />
          ))}
        </div>
      )}
    </article>
  );
});
