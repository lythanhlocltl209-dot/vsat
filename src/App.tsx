import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { BUILTIN_EXAMS, normalizeExamJson } from './data/exams';
import { WM_EMBLEM_URL, WM_TILE_URL, WM_URL } from './data/watermarks';
import { useHeaderScrollState, useScrollRevealFallback } from './hooks/useUiMotion';
import {
  clearAdminSession,
  ensureAdminConfig,
  loadAdminSession,
  persistAdminSession,
  updateAdminPin,
  verifyAdminPin,
} from './utils/adminAuth';
import jokesData from './data/vsat_jokes_5000.json';
import { convertVsatTo10, getJokeBucketKey, gradeVsat } from './utils/grader';
import {
  applyThemePreference,
  DEFAULT_SETTINGS,
  loadExamOverrides,
  loadJsonArray,
  loadSettings,
  loadThemePreference,
  saveJson,
  STORAGE_ATTEMPTS,
  STORAGE_CUSTOM,
  STORAGE_EXAM_OVERRIDES,
  STORAGE_SETTINGS,
} from './utils/storage';
import type {
  ActiveExamState,
  AppSettings,
  AttemptRecord,
  BackupPayload,
  ExamOverride,
  SourceFilter,
  StatusFilter,
  ThemeMode,
  ToastMessage,
  ToastTone,
  VsatExam,
} from './types/vsat';
import { AdminLoginGate } from './components/AdminLoginGate';
import { AdminPage } from './components/AdminPage';
import { AnswerKeyModal } from './components/AnswerKeyModal';
import { ExamEditorModal } from './components/ExamEditorModal';
import { ExamRoom } from './components/ExamRoom';
import { ExamsPage } from './components/ExamsPage';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HistoryPage } from './components/HistoryPage';
import { ModalDialog } from './components/ModalDialog';
import { ResultPage } from './components/ResultPage';

function getInitialRoute(): string {
  const h = (window.location.hash || '').replace(/^#/, '');
  if (h === '/history' || h === '/admin') return h;
  if (h.startsWith('/result/')) return h;
  return '/exams';
}

function mergeExamWithOverride(exam: VsatExam, ov?: ExamOverride): VsatExam {
  if (!ov) return exam;
  const qs = Array.isArray(ov.questions) && ov.questions.length > 0 ? ov.questions : exam.questions;
  const dur = ov.durationMinutes ? Math.max(5, Math.min(300, Number(ov.durationMinutes))) : exam.durationMinutes;
  const hasContentOverride = Boolean(
    ov.title !== undefined ||
      ov.subtitle !== undefined ||
      ov.tag !== undefined ||
      ov.durationMinutes !== undefined ||
      (ov.questions && ov.questions.length > 0)
  );
  return {
    ...exam,
    title: ov.title ?? exam.title,
    subtitle: ov.subtitle ?? exam.subtitle,
    tag: ov.tag ?? exam.tag,
    durationMinutes: dur,
    questions: qs,
    questionCount: qs.length,
    maxScore: qs.length * 6,
    hidden: Boolean(ov.hidden),
    hasOverride: hasContentOverride,
  };
}

export default function App() {
  const [route, setRoute] = useState<string>(getInitialRoute);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customExams, setCustomExams] = useState<VsatExam[]>(() =>
    loadJsonArray<VsatExam>(STORAGE_CUSTOM, [])
  );
  const [examOverrides, setExamOverrides] = useState<Record<string, ExamOverride>>(() =>
    loadExamOverrides()
  );
  const [attempts, setAttempts] = useState<AttemptRecord[]>(() =>
    loadJsonArray<AttemptRecord>(STORAGE_ATTEMPTS, [])
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [isAdmin, setIsAdmin] = useState<boolean>(() => loadAdminSession());
  const [isDefaultPin, setIsDefaultPin] = useState<boolean>(true);
  const [activeExam, setActiveExam] = useState<ActiveExamState | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Shared Admin modals
  const [inspectExam, setInspectExam] = useState<VsatExam | null>(null);
  const [editorState, setEditorState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    exam: VsatExam | null;
  }>({ open: false, mode: 'create', exam: null });
  const [pendingDeleteExamId, setPendingDeleteExamId] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const activeExamRef = useRef<ActiveExamState | null>(null);
  activeExamRef.current = activeExam;

  const allExams = useMemo(() => {
    const combined = [...customExams, ...BUILTIN_EXAMS];
    return combined.map((exam) => mergeExamWithOverride(exam, examOverrides[exam.id]));
  }, [customExams, examOverrides]);

  const visibleHeaderExamCount = useMemo(
    () => (isAdmin ? allExams.length : allExams.filter((e) => !e.hidden).length),
    [allExams, isAdmin]
  );

  useHeaderScrollState();
  useScrollRevealFallback(`${route}-${sourceFilter}-${statusFilter}-${searchQuery}`);

  // Inject Song Ngư LTL watermark & emblem CSS variables once
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--wm-url', `url('${WM_URL}')`);
    root.style.setProperty('--wm-emblem-url', `url('${WM_EMBLEM_URL}')`);
    root.style.setProperty('--wm-tile-url', `url('${WM_TILE_URL}')`);
  }, []);

  // Ensure default Admin PIN config exists & check whether PIN is still default
  useEffect(() => {
    let mounted = true;
    ensureAdminConfig().then((cfg) => {
      if (mounted) setIsDefaultPin(cfg.isDefaultPin);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Apply theme preference on mount & sync across tabs via storage event
  useEffect(() => {
    applyThemePreference(settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const nextTheme = loadThemePreference();
        setSettings((prev) => ({ ...prev, theme: nextTheme }));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Update document title when brand changes
  useEffect(() => {
    document.title = `${settings.brandTitle} · Luyện Đề Trực Tuyến — ${settings.brandSub}`;
  }, [settings.brandTitle, settings.brandSub]);

  // Sync browser hash navigation (Back / Forward)
  useEffect(() => {
    const onHashChange = () => {
      const h = (window.location.hash || '').replace(/^#/, '');
      if (h === '/history' || h === '/admin' || h.startsWith('/result/') || h === '/exams') {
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

  const showToast = useCallback((text: string, tone: ToastTone = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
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

  const handleSetTheme = useCallback((mode: ThemeMode) => {
    applyThemePreference(mode);
    setSettings((prev) => ({ ...prev, theme: mode }));
  }, []);

  // 2-state header toggle honoring Modern Web Guidance:
  // revert to 'system' when switching back to match OS preference
  const handleToggleTheme = useCallback(() => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const currentlyDark =
      settings.theme === 'dark' || (settings.theme === 'system' && systemDark);
    const target: 'light' | 'dark' = currentlyDark ? 'light' : 'dark';
    const targetMatchesSystem = (target === 'dark') === systemDark;
    handleSetTheme(targetMatchesSystem ? 'system' : target);
  }, [settings.theme, handleSetTheme]);

  const submitExam = useCallback(
    (autoTimeout: boolean) => {
      const current = activeExamRef.current;
      if (!current) return;
      const exam = allExams.find((e) => e.id === current.examId);
      if (!exam) return;

      const elapsedSec = Math.max(1, exam.durationMinutes * 60 - current.remainingSec);
      const graded = gradeVsat(exam, current.answers);
      const converted10 = convertVsatTo10(graded.totalPts);
      const jokePool = (jokesData as Record<string, string[]>)[getJokeBucketKey(converted10)] ?? [];
      const joke = jokePool.length ? jokePool[Math.floor(Math.random() * jokePool.length)] : '';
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
        submittedTs: Date.now(),
        converted10,
        joke,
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
          : `Đã nộp bài · ${attempt.score}/${attempt.maxScore} điểm`,
        'success'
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
      if (exam.hidden && !isAdmin) {
        showToast('Đề thi này hiện đang tạm ẩn bởi quản trị viên.', 'warn');
        return;
      }
      setActiveExam({
        examId: exam.id,
        answers: {},
        remainingSec: exam.durationMinutes * 60,
        paused: false,
      });
      navigate(`/exam/${exam.id}`);
    },
    [allExams, isAdmin, navigate, showToast]
  );

  const handleImportFiles = useCallback(
    async (files: File[]) => {
      if (!isAdmin && !settings.allowStudentJsonImport) {
        showToast('Chỉ Quản trị viên mới có quyền nhập thêm đề JSON.', 'warn');
        return;
      }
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
          : `Đã nhập thành công ${added} đề JSON!`,
        failed ? 'warn' : 'success'
      );
    },
    [isAdmin, settings.allowStudentJsonImport, showToast]
  );

  const handleCreateExam = useCallback(
    (exam: VsatExam) => {
      setCustomExams((prev) => {
        const next = [exam, ...prev];
        saveJson(STORAGE_CUSTOM, next);
        return next;
      });
      showToast(`Đã tạo đề mới: ${exam.title}`, 'success');
    },
    [showToast]
  );

  const handleSaveExamEdit = useCallback(
    (examId: string, isCustom: boolean, patch: ExamOverride) => {
      if (isCustom) {
        setCustomExams((prev) => {
          const next = prev.map((x) => {
            if (x.id !== examId) return x;
            const qs = patch.questions ?? x.questions;
            const dur = patch.durationMinutes ?? x.durationMinutes;
            return {
              ...x,
              title: patch.title ?? x.title,
              subtitle: patch.subtitle ?? x.subtitle,
              tag: patch.tag ?? x.tag,
              durationMinutes: dur,
              questions: qs,
              questionCount: qs.length,
              maxScore: qs.length * 6,
            };
          });
          saveJson(STORAGE_CUSTOM, next);
          return next;
        });
        // Persist hidden flag inside overrides map so all exams share visibility toggling
        setExamOverrides((prev) => {
          const next = {
            ...prev,
            [examId]: { ...(prev[examId] || {}), hidden: Boolean(patch.hidden) },
          };
          saveJson(STORAGE_EXAM_OVERRIDES, next);
          return next;
        });
      } else {
        setExamOverrides((prev) => {
          const next = { ...prev, [examId]: patch };
          saveJson(STORAGE_EXAM_OVERRIDES, next);
          return next;
        });
      }
      showToast('Đã lưu thay đổi đề thi.', 'success');
    },
    [showToast]
  );

  const handleToggleHideExam = useCallback(
    (examId: string) => {
      const target = allExams.find((e) => e.id === examId);
      const nextHidden = !target?.hidden;
      setExamOverrides((prev) => {
        const next = {
          ...prev,
          [examId]: { ...(prev[examId] || {}), hidden: nextHidden },
        };
        saveJson(STORAGE_EXAM_OVERRIDES, next);
        return next;
      });
      showToast(
        nextHidden ? 'Đã ẩn đề khỏi trang học sinh.' : 'Đã hiển thị lại đề cho học sinh.',
        'info'
      );
    },
    [allExams, showToast]
  );

  const handleResetExamOverride = useCallback(
    (examId: string) => {
      setExamOverrides((prev) => {
        const next = { ...prev };
        delete next[examId];
        saveJson(STORAGE_EXAM_OVERRIDES, next);
        return next;
      });
      showToast('Đã khôi phục đề thi về bản gốc.', 'success');
    },
    [showToast]
  );

  const handleConfirmDeleteCustom = useCallback(() => {
    if (!pendingDeleteExamId) return;
    const id = pendingDeleteExamId;
    setPendingDeleteExamId(null);
    setCustomExams((prev) => {
      const next = prev.filter((x) => x.id !== id);
      saveJson(STORAGE_CUSTOM, next);
      return next;
    });
    setExamOverrides((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      saveJson(STORAGE_EXAM_OVERRIDES, next);
      return next;
    });
    showToast('Đã xóa đề JSON.', 'info');
  }, [pendingDeleteExamId, showToast]);

  const handleClearHistory = useCallback(() => {
    setAttempts([]);
    saveJson(STORAGE_ATTEMPTS, []);
    showToast('Đã xóa toàn bộ lịch sử làm bài.', 'info');
  }, [showToast]);

  const handleDeleteAttempt = useCallback(
    (attemptId: string) => {
      setAttempts((prev) => {
        const next = prev.filter((a) => a.id !== attemptId);
        saveJson(STORAGE_ATTEMPTS, next);
        return next;
      });
      showToast('Đã xóa lượt làm bài.', 'info');
    },
    [showToast]
  );

  const handleSaveSettings = useCallback(
    (next: AppSettings) => {
      setSettings(next);
      const { theme: _theme, ...persisted } = next;
      saveJson(STORAGE_SETTINGS, persisted);
      applyThemePreference(next.theme);
      showToast('Đã lưu cấu hình hệ thống.', 'success');
    },
    [showToast]
  );

  const handleUnlockAdmin = useCallback(
    async (pin: string, remember: boolean): Promise<boolean> => {
      const ok = await verifyAdminPin(pin);
      if (ok) {
        persistAdminSession(remember);
        setIsAdmin(true);
        showToast('Đã mở khóa quyền Quản trị viên.', 'success');
      }
      return ok;
    },
    [showToast]
  );

  const handleLogoutAdmin = useCallback(() => {
    clearAdminSession();
    setIsAdmin(false);
    showToast('Đã khóa chế độ Quản trị viên.', 'info');
    if (route === '/admin') navigate('/exams');
  }, [navigate, route, showToast]);

  const handleChangePin = useCallback(
    async (oldPin: string, newPin: string): Promise<{ ok: boolean; message: string }> => {
      const validOld = await verifyAdminPin(oldPin);
      if (!validOld) {
        return { ok: false, message: 'Mã PIN hiện tại không chính xác.' };
      }
      const updated = await updateAdminPin(newPin);
      setIsDefaultPin(updated.isDefaultPin);
      showToast('Đã cập nhật mã PIN quản trị mới.', 'success');
      return { ok: true, message: 'Đã cập nhật mã PIN thành công!' };
    },
    [showToast]
  );

  const handleRestoreBackup = useCallback(
    (payload: BackupPayload) => {
      setCustomExams(payload.customExams);
      saveJson(STORAGE_CUSTOM, payload.customExams);
      setExamOverrides(payload.examOverrides);
      saveJson(STORAGE_EXAM_OVERRIDES, payload.examOverrides);
      setAttempts(payload.attempts);
      saveJson(STORAGE_ATTEMPTS, payload.attempts);
      setSettings(payload.settings);
      const { theme: _theme, ...persisted } = payload.settings;
      saveJson(STORAGE_SETTINGS, persisted);
      applyThemePreference(payload.settings.theme);
      showToast('Đã khôi phục toàn bộ dữ liệu từ bản sao lưu!', 'success');
    },
    [showToast]
  );

  const handleResetAllOverrides = useCallback(() => {
    setExamOverrides({});
    saveJson(STORAGE_EXAM_OVERRIDES, {});
    const resetSettings: AppSettings = { ...DEFAULT_SETTINGS, theme: settings.theme };
    setSettings(resetSettings);
    const { theme: _theme, ...persisted } = resetSettings;
    saveJson(STORAGE_SETTINGS, persisted);
    showToast('Đã đặt lại cấu hình và ghi đè đề về mặc định.', 'info');
  }, [settings.theme, showToast]);

  const handleSetTf = useCallback((qNum: string, subIndex: string, val: boolean) => {
    setActiveExam((prev) => {
      if (!prev) return prev;
      const cur =
        prev.answers[qNum] && typeof prev.answers[qNum] === 'object'
          ? { ...(prev.answers[qNum] as Record<string, boolean>) }
          : {};
      cur[subIndex] = val;
      return { ...prev, answers: { ...prev.answers, [qNum]: cur } };
    });
  }, []);

  const handleSetMcq = useCallback((qNum: string, val: string) => {
    setActiveExam((prev) =>
      prev ? { ...prev, answers: { ...prev.answers, [qNum]: val } } : prev
    );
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
      return { ...prev, answers: { ...prev.answers, [qNum]: cur } };
    });
  }, []);

  const handleSetShort = useCallback((qNum: string, val: string) => {
    setActiveExam((prev) =>
      prev ? { ...prev, answers: { ...prev.answers, [qNum]: val } } : prev
    );
  }, []);

  const handleTogglePause = useCallback(() => {
    setActiveExam((prev) => (prev ? { ...prev, paused: !prev.paused } : prev));
  }, []);

  const currentExamObj =
    route.startsWith('/exam/') && activeExam
      ? allExams.find((e) => e.id === activeExam.examId)
      : undefined;

  const resultAttemptId = route.startsWith('/result/') ? route.replace('/result/', '') : '';
  const resultAttempt = resultAttemptId
    ? attempts.find((a) => a.id === resultAttemptId)
    : undefined;
  const resultExam = resultAttempt
    ? allExams.find((e) => e.id === resultAttempt.examId)
    : undefined;
  const pendingDeleteExam = pendingDeleteExamId
    ? allExams.find((e) => e.id === pendingDeleteExamId)
    : undefined;

  return (
    <>
      <Header
        route={route}
        brandTitle={settings.brandTitle}
        brandSub={settings.brandSub}
        totalExams={visibleHeaderExamCount}
        totalAttempts={attempts.length}
        isAdmin={isAdmin}
        theme={settings.theme}
        onNavigate={navigate}
        onToggleTheme={handleToggleTheme}
      />

      {route === '/admin' ? (
        isAdmin ? (
          <AdminPage
            exams={allExams}
            customExams={customExams}
            examOverrides={examOverrides}
            attempts={attempts}
            settings={settings}
            isDefaultPin={isDefaultPin}
            onLogout={handleLogoutAdmin}
            onNavigate={navigate}
            onImportFiles={handleImportFiles}
            onCreateExam={() => setEditorState({ open: true, mode: 'create', exam: null })}
            onEditExam={(exam) => setEditorState({ open: true, mode: 'edit', exam })}
            onInspectExam={(exam) => setInspectExam(exam)}
            onToggleHideExam={handleToggleHideExam}
            onResetExamOverride={handleResetExamOverride}
            onDeleteCustom={(id) => setPendingDeleteExamId(id)}
            onDeleteAttempt={handleDeleteAttempt}
            onClearHistory={handleClearHistory}
            onSaveSettings={handleSaveSettings}
            onChangeTheme={handleSetTheme}
            onChangePin={handleChangePin}
            onRestoreBackup={handleRestoreBackup}
            onResetAllOverrides={handleResetAllOverrides}
            onNotify={(msg) => showToast(msg, 'info')}
          />
        ) : (
          <AdminLoginGate
            isDefaultPin={isDefaultPin}
            onUnlock={handleUnlockAdmin}
            onBack={() => navigate('/exams')}
          />
        )
      ) : route === '/history' ? (
        <HistoryPage
          attempts={attempts}
          isAdmin={isAdmin}
          onNavigate={navigate}
          onClearHistory={handleClearHistory}
          onDeleteAttempt={handleDeleteAttempt}
        />
      ) : currentExamObj && activeExam ? (
        <ExamRoom
          exam={currentExamObj}
          activeExam={activeExam}
          settings={settings}
          isAdmin={isAdmin}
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
          settings={settings}
          isAdmin={isAdmin}
          onStartExam={handleStartExam}
          onNavigate={navigate}
          onNotify={(msg) => showToast(msg, 'info')}
        />
      ) : (
        <ExamsPage
          exams={allExams}
          attempts={attempts}
          settings={settings}
          isAdmin={isAdmin}
          searchQuery={searchQuery}
          sourceFilter={sourceFilter}
          statusFilter={statusFilter}
          onSearchChange={setSearchQuery}
          onSourceFilterChange={setSourceFilter}
          onStatusFilterChange={setStatusFilter}
          onResetFilter={() => {
            setSourceFilter('all');
            setStatusFilter('all');
            setSearchQuery('');
          }}
          onStartExam={handleStartExam}
          onDeleteCustom={(id) => setPendingDeleteExamId(id)}
          onImportFiles={handleImportFiles}
          onNavigate={navigate}
          onInspectExam={(exam) => setInspectExam(exam)}
          onEditExam={(exam) => setEditorState({ open: true, mode: 'edit', exam })}
          onToggleHideExam={handleToggleHideExam}
        />
      )}

      <Footer brandSub={settings.brandSub} isAdmin={isAdmin} onNavigate={navigate} />

      {/* Shared Admin Modals */}
      <AnswerKeyModal
        exam={inspectExam}
        onClose={() => setInspectExam(null)}
        onNotify={(msg) => showToast(msg, 'success')}
      />

      <ExamEditorModal
        open={editorState.open}
        mode={editorState.mode}
        exam={editorState.exam}
        defaultDuration={settings.defaultDurationMinutes}
        onClose={() => setEditorState((s) => ({ ...s, open: false }))}
        onCreateExam={handleCreateExam}
        onSaveEdit={handleSaveExamEdit}
      />

      <ModalDialog
        open={Boolean(pendingDeleteExam)}
        onClose={() => setPendingDeleteExamId(null)}
        ariaLabelledBy="delete-exam-title"
      >
        <h1 id="delete-exam-title" className="dialog-title">
          Xóa đề JSON này?
        </h1>
        <p className="m-0 mb-5 text-[14px]" style={{ color: 'var(--tx-2)' }}>
          Bạn có chắc muốn xóa đề <strong>{pendingDeleteExam?.title}</strong>? Các lượt làm bài cũ liên quan đến đề này sẽ không còn xem lại được nội dung câu hỏi.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="btn btn-secondary"
            autoFocus
            onClick={() => setPendingDeleteExamId(null)}
          >
            Hủy
          </button>
          <button type="button" className="btn btn-danger-soft" onClick={handleConfirmDeleteCustom}>
            Xóa đề
          </button>
        </div>
      </ModalDialog>

      {toast && (
        <div
          className={`toast no-print is-${toast.tone} ${currentExamObj ? 'toast-exam' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast.tone === 'success' && <CheckCircle2 size={16} style={{ color: '#34d399' }} aria-hidden="true" />}
          {toast.tone === 'warn' && <AlertCircle size={16} style={{ color: '#fbbf24' }} aria-hidden="true" />}
          {toast.tone === 'error' && <AlertCircle size={16} style={{ color: '#f87171' }} aria-hidden="true" />}
          {toast.tone === 'info' && <Info size={16} style={{ color: '#38bdf8' }} aria-hidden="true" />}
          <span>{toast.text}</span>
        </div>
      )}
    </>
  );
}
