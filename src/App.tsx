import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BUILTIN_EXAMS, normalizeExamJson } from './data/exams';
import { WM_TILE_URL, WM_URL } from './data/watermarks';
import { gradeVsat } from './utils/grader';
import { loadJson, saveJson, STORAGE_ATTEMPTS, STORAGE_CUSTOM } from './utils/storage';
import type { ActiveExamState, AttemptRecord, SourceFilter, VsatExam } from './types/vsat';
import { ExamRoom } from './components/ExamRoom';
import { ExamsPage } from './components/ExamsPage';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HistoryPage } from './components/HistoryPage';
import { ResultPage } from './components/ResultPage';

const readHash = () => (window.location.hash || '').replace(/^#/, '');
const getInitialRoute = () => {
  const h = readHash();
  return h === '/history' || h.startsWith('/result/') ? h : '/exams';
};

export default function App() {
  const [route, setRoute] = useState(getInitialRoute);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [customExams, setCustomExams] = useState<VsatExam[]>(() => loadJson<VsatExam[]>(STORAGE_CUSTOM, []));
  const [attempts, setAttempts] = useState<AttemptRecord[]>(() => loadJson<AttemptRecord[]>(STORAGE_ATTEMPTS, []));
  const [activeExam, setActiveExam] = useState<ActiveExamState | null>(null);
  const [toast, setToast] = useState('');

  const toastTimer = useRef<number | null>(null);
  const activeRef = useRef<ActiveExamState | null>(null);
  activeRef.current = activeExam;

  const allExams = useMemo(() => [...customExams, ...BUILTIN_EXAMS], [customExams]);

  useEffect(() => {
    document.documentElement.style.setProperty('--wm-url', `url('${WM_URL}')`);
    document.documentElement.style.setProperty('--wm-tile-url', `url('${WM_TILE_URL}')`);
  }, []);

  useEffect(() => {
    const onHash = () => {
      const h = readHash();
      setRoute(h === '/history' || h.startsWith('/result/') || (h.startsWith('/exam/') && activeRef.current) ? h : '/exams');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2800);
  }, []);

  const navigate = useCallback((next: string) => {
    setRoute(next);
    window.location.hash = '#' + next;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const submitExam = useCallback((timeout: boolean) => {
    const cur = activeRef.current;
    const exam = cur && allExams.find((e) => e.id === cur.examId);
    if (!cur || !exam) return;
    const graded = gradeVsat(exam, cur.answers);
    const attempt: AttemptRecord = {
      id: `att-${Date.now()}`,
      examId: exam.id,
      examTitle: exam.title,
      score: graded.totalPts,
      maxScore: graded.maxScore,
      fullCorrectQs: graded.fullCorrectQs,
      totalQ: exam.questionCount,
      elapsedSec: Math.max(1, exam.durationMinutes * 60 - cur.remainingSec),
      submittedAt: new Date().toLocaleString('vi-VN'),
      answers: structuredClone(cur.answers),
    };
    setAttempts((prev) => {
      const next = [attempt, ...prev];
      saveJson(STORAGE_ATTEMPTS, next);
      return next;
    });
    setActiveExam(null);
    notify(timeout ? 'Hết giờ! Đã tự động chấm điểm.' : `Đã nộp bài · ${attempt.score}/${attempt.maxScore} điểm`);
    navigate(`/result/${attempt.id}`);
  }, [allExams, navigate, notify]);

  const inRoom = route.startsWith('/exam/') && activeExam !== null;
  const paused = activeExam?.paused ?? true;
  useEffect(() => {
    if (!inRoom || paused) return;
    const id = window.setInterval(() => {
      setActiveExam((prev) => {
        if (!prev || prev.paused) return prev;
        if (prev.remainingSec <= 1) {
          setTimeout(() => submitExam(true), 0);
          return { ...prev, remainingSec: 0 };
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [inRoom, paused, submitExam]);

  const startExam = useCallback((examId: string) => {
    const exam = allExams.find((e) => e.id === examId);
    if (!exam) return;
    setActiveExam({ examId: exam.id, answers: {}, remainingSec: exam.durationMinutes * 60, paused: false });
    navigate(`/exam/${exam.id}`);
  }, [allExams, navigate]);

  const importFiles = useCallback(async (files: File[]) => {
    const imported: VsatExam[] = [];
    let failed = 0;
    await Promise.all(
      files.map((f) =>
        f.text()
          .then((t) => imported.push(normalizeExamJson(JSON.parse(t), f.name.replace(/\.json$/i, ''))))
          .catch(() => { failed++; })
      )
    );
    if (imported.length) {
      setCustomExams((prev) => {
        const next = [...imported, ...prev];
        saveJson(STORAGE_CUSTOM, next);
        return next;
      });
      setSourceFilter('all');
    }
    notify(failed ? `Đã nhập ${imported.length} đề (${failed} lỗi).` : `Đã nhập thành công ${imported.length} đề JSON!`);
  }, [notify]);

  const setAnswer = useCallback((qNum: string, val: string) => {
    setActiveExam((p) => (p ? { ...p, answers: { ...p.answers, [qNum]: val } } : p));
  }, []);

  const setTf = useCallback((qNum: string, sub: string, val: boolean) => {
    setActiveExam((p) => {
      if (!p) return p;
      const cur = typeof p.answers[qNum] === 'object' ? { ...(p.answers[qNum] as Record<string, boolean>) } : {};
      return { ...p, answers: { ...p.answers, [qNum]: { ...cur, [sub]: val } } };
    });
  }, []);

  const setMatch = useCallback((qNum: string, id: string, val: string) => {
    setActiveExam((p) => {
      if (!p) return p;
      const cur = typeof p.answers[qNum] === 'object' ? { ...(p.answers[qNum] as Record<string, string>) } : {};
      if (val) cur[id] = val; else delete cur[id];
      return { ...p, answers: { ...p.answers, [qNum]: cur } };
    });
  }, []);

  const currentExam = inRoom && activeExam ? allExams.find((e) => e.id === activeExam.examId) : undefined;
  const resultAttempt = route.startsWith('/result/') ? attempts.find((a) => a.id === route.slice(8)) : undefined;
  const resultExam = resultAttempt ? allExams.find((e) => e.id === resultAttempt.examId) : undefined;

  return (
    <>
      <Header route={route} totalExams={allExams.length} totalAttempts={attempts.length} onNavigate={navigate} />

      {route === '/history' ? (
        <HistoryPage
          attempts={attempts}
          onNavigate={navigate}
          onClearHistory={() => { setAttempts([]); saveJson(STORAGE_ATTEMPTS, []); notify('Đã xóa lịch sử làm bài.'); }}
        />
      ) : currentExam && activeExam ? (
        <ExamRoom
          exam={currentExam}
          activeExam={activeExam}
          onNavigateExams={() => navigate('/exams')}
          onSetTf={setTf}
          onSetMcq={setAnswer}
          onSetMatch={setMatch}
          onSetShort={setAnswer}
          onTogglePause={() => setActiveExam((p) => (p ? { ...p, paused: !p.paused } : p))}
          onSubmitExam={() => submitExam(false)}
        />
      ) : route.startsWith('/result/') ? (
        <ResultPage attempt={resultAttempt} exam={resultExam} onStartExam={startExam} onNavigate={navigate} onNotify={notify} />
      ) : (
        <ExamsPage
          builtinExams={BUILTIN_EXAMS}
          customExams={customExams}
          attempts={attempts}
          searchQuery={searchQuery}
          sourceFilter={sourceFilter}
          onSearchChange={setSearchQuery}
          onSourceFilterChange={setSourceFilter}
          onResetFilter={() => { setSourceFilter('all'); setSearchQuery(''); }}
          onStartExam={startExam}
          onDeleteCustom={(id) => {
            setCustomExams((prev) => {
              const next = prev.filter((x) => x.id !== id);
              saveJson(STORAGE_CUSTOM, next);
              return next;
            });
            notify('Đã xóa đề JSON.');
          }}
          onImportFiles={importFiles}
        />
      )}

      <Footer />

      {toast && (
        <div className={`toast no-print ${currentExam ? 'toast-exam' : ''}`} role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
