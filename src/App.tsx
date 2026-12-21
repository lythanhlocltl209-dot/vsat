import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BUILTIN_EXAMS, normalizeExamJson } from './data/exams';
import { WM_TILE_URL, WM_URL } from './data/watermarks';
import { gradeVsat } from './utils/grader';
import {
  loadJsonArray,
  saveJson,
  STORAGE_ATTEMPTS,
  STORAGE_CUSTOM,
} from './utils/storage';
import type {
  ActiveExamState,
  AttemptRecord,
  SourceFilter,
  VsatExam,
} from './types/vsat';
import { ExamRoom } from './components/ExamRoom';
import { ExamsPage } from './components/ExamsPage';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HistoryPage } from './components/HistoryPage';
import { ResultPage } from './components/ResultPage';

function getInitialRoute(): string {
  const h = (window.location.hash || '').replace(/^#/, '');
  if (h === '/history') return '/history';
  if (h.startsWith('/result/')) return h;
  return '/exams';
}

export default function App() {
  const [route, setRoute] = useState<string>(getInitialRoute);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customExams, setCustomExams] = useState<VsatExam[]>(() =>
    loadJsonArray<VsatExam>(STORAGE_CUSTOM, [])
  );
  const [attempts, setAttempts] = useState<AttemptRecord[]>(() =>
    loadJsonArray<AttemptRecord>(STORAGE_ATTEMPTS, [])
  );
  const [activeExam, setActiveExam] = useState<ActiveExamState | null>(null);
  const [toast, setToast] = useState<string>('');

  const toastTimerRef = useRef<number | null>(null);
  const activeExamRef = useRef<ActiveExamState | null>(null);
  activeExamRef.current = activeExam;

  const allExams = useMemo(
    () => [...customExams, ...BUILTIN_EXAMS],
    [customExams]
  );

  // Inject Song Ngư LTL watermark CSS variables once
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--wm-url', `url('${WM_URL}')`);
    root.style.setProperty('--wm-tile-url', `url('${WM_TILE_URL}')`);
  }, []);

  // Sync browser hash navigation (Back / Forward)
  useEffect(() => {
    const onHashChange = () => {
      const h = (window.location.hash || '').replace(/^#/, '');
      if (h === '/history' || h.startsWith('/result/') || h === '/exams') {
        setRoute(h);
      } else if (h.startsWith('/exam/') && activeExamRef.current) {
        setRoute(h);
      } else {
        setRoute('/exams');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast('');
    }, 2800);
  }, []);

  const navigate = useCallback((nextRoute: string) => {
    setRoute(nextRoute);
    try {
      window.location.hash = '#' + nextRoute;
    } catch {
      // ignore sandbox hash errors
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const submitExam = useCallback(
    (autoTimeout: boolean) => {
      const current = activeExamRef.current;
      if (!current) return;
      const exam = allExams.find((e) => e.id === current.examId);
      if (!exam) return;

      const elapsedSec = Math.max(
        1,
        exam.durationMinutes * 60 - current.remainingSec
      );
      const graded = gradeVsat(exam, current.answers);
      const attempt: AttemptRecord = {
        id: `att-${Date.now()}`,
        examId: exam.id,
        examTitle: exam.title,
        score: graded.totalPts,
        maxScore: graded.maxScore,
        fullCorrectQs: graded.fullCorrectQs,
        totalQ: exam.questionCount,
        elapsedSec,
        submittedAt: new Date().toLocaleString('vi-VN'),
        answers: JSON.parse(JSON.stringify(current.answers)),
      };

      setAttempts((prev) => {
        const next = [attempt, ...prev];
        saveJson(STORAGE_ATTEMPTS, next);
        return next;
      });
      setActiveExam(null);
      showToast(
        autoTimeout
          ? 'Hết giờ! Đã tự động chấm điểm bài làm.'
          : `Đã nộp bài · ${attempt.score}/${attempt.maxScore} điểm`
      );
      navigate(`/result/${attempt.id}`);
    },
    [allExams, navigate, showToast]
  );

  // Countdown timer active only while inside the exam room
  const isInExamRoom = route.startsWith('/exam/') && activeExam !== null;
  const isPaused = activeExam?.paused ?? true;

  useEffect(() => {
    if (!isInExamRoom || isPaused) return;
    const id = window.setInterval(() => {
      setActiveExam((prev) => {
        if (!prev || prev.paused) return prev;
        if (prev.remainingSec <= 1) {
          window.setTimeout(() => submitExam(true), 0);
          return { ...prev, remainingSec: 0 };
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isInExamRoom, isPaused, submitExam]);

  const handleStartExam = useCallback(
    (examId: string) => {
      const exam = allExams.find((e) => e.id === examId);
      if (!exam) return;
      setActiveExam({
        examId: exam.id,
        answers: {},
        remainingSec: exam.durationMinutes * 60,
        paused: false,
      });
      navigate(`/exam/${exam.id}`);
    },
    [allExams, navigate]
  );

  const handleImportFiles = useCallback(
    async (files: File[]) => {
      let added = 0;
      let failed = 0;
      const imported: VsatExam[] = [];

      await Promise.all(
        files.map((file) =>
          file
            .text()
            .then((txt) => {
              const examObj = normalizeExamJson(
                JSON.parse(txt),
                file.name.replace(/\.json$/i, '')
              );
              imported.push(examObj);
              added++;
            })
            .catch(() => {
              failed++;
            })
        )
      );

      if (imported.length > 0) {
        setCustomExams((prev) => {
          const next = [...imported, ...prev];
          saveJson(STORAGE_CUSTOM, next);
          return next;
        });
        setSourceFilter('all');
      }

      showToast(
        failed
          ? `Đã nhập ${added} đề (${failed} file lỗi cấu trúc).`
          : `Đã nhập thành công ${added} đề JSON!`
      );
    },
    [showToast]
  );

  const handleDeleteCustom = useCallback(
    (examId: string) => {
      setCustomExams((prev) => {
        const next = prev.filter((x) => x.id !== examId);
        saveJson(STORAGE_CUSTOM, next);
        return next;
      });
      showToast('Đã xóa đề JSON.');
    },
    [showToast]
  );

  const handleClearHistory = useCallback(() => {
    setAttempts([]);
    saveJson(STORAGE_ATTEMPTS, []);
    showToast('Đã xóa lịch sử làm bài.');
  }, [showToast]);

  const handleSetTf = useCallback((qNum: string, subIndex: string, val: boolean) => {
    setActiveExam((prev) => {
      if (!prev) return prev;
      const cur =
        prev.answers[qNum] && typeof prev.answers[qNum] === 'object'
          ? { ...(prev.answers[qNum] as Record<string, boolean>) }
          : {};
      cur[subIndex] = val;
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [qNum]: cur,
        },
      };
    });
  }, []);

  const handleSetMcq = useCallback((qNum: string, val: string) => {
    setActiveExam((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [qNum]: val,
        },
      };
    });
  }, []);

  const handleSetMatch = useCallback((qNum: string, col1Id: string, val: string) => {
    setActiveExam((prev) => {
      if (!prev) return prev;
      const cur =
        prev.answers[qNum] && typeof prev.answers[qNum] === 'object'
          ? { ...(prev.answers[qNum] as Record<string, string>) }
          : {};
      if (val) cur[col1Id] = val;
      else delete cur[col1Id];
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [qNum]: cur,
        },
      };
    });
  }, []);

  const handleSetShort = useCallback((qNum: string, val: string) => {
    setActiveExam((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [qNum]: val,
        },
      };
    });
  }, []);

  const handleTogglePause = useCallback(() => {
    setActiveExam((prev) => (prev ? { ...prev, paused: !prev.paused } : prev));
  }, []);

  const currentExamObj =
    route.startsWith('/exam/') && activeExam
      ? allExams.find((e) => e.id === activeExam.examId)
      : undefined;

  const resultAttemptId = route.startsWith('/result/')
    ? route.replace('/result/', '')
    : '';
  const resultAttempt = resultAttemptId
    ? attempts.find((a) => a.id === resultAttemptId)
    : undefined;
  const resultExam = resultAttempt
    ? allExams.find((e) => e.id === resultAttempt.examId)
    : undefined;

  return (
    <>
      <Header
        route={route}
        totalExams={allExams.length}
        totalAttempts={attempts.length}
        onNavigate={navigate}
      />

      {route === '/history' ? (
        <HistoryPage
          attempts={attempts}
          onNavigate={navigate}
          onClearHistory={handleClearHistory}
        />
      ) : currentExamObj && activeExam ? (
        <ExamRoom
          exam={currentExamObj}
          activeExam={activeExam}
          onNavigateExams={() => navigate('/exams')}
          onSetTf={handleSetTf}
          onSetMcq={handleSetMcq}
          onSetMatch={handleSetMatch}
          onSetShort={handleSetShort}
          onTogglePause={handleTogglePause}
          onSubmitExam={() => submitExam(false)}
        />
      ) : route.startsWith('/result/') ? (
        <ResultPage
          attempt={resultAttempt}
          exam={resultExam}
          onStartExam={handleStartExam}
          onNavigate={navigate}
          onNotify={showToast}
        />
      ) : (
        <ExamsPage
          builtinExams={BUILTIN_EXAMS}
          customExams={customExams}
          attempts={attempts}
          searchQuery={searchQuery}
          sourceFilter={sourceFilter}
          onSearchChange={setSearchQuery}
          onSourceFilterChange={setSourceFilter}
          onResetFilter={() => {
            setSourceFilter('all');
            setSearchQuery('');
          }}
          onStartExam={handleStartExam}
          onDeleteCustom={handleDeleteCustom}
          onImportFiles={handleImportFiles}
        />
      )}

      <Footer />

      {toast && (
        <div
          className={`toast no-print ${currentExamObj ? 'toast-exam' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </>
  );
}
