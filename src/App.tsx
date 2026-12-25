import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AlertCircle, CheckCircle2, Info, WifiOff } from 'lucide-react';
import {
  buildMiniExam,
  buildPartPracticeExam,
  buildRandomVsatExam,
  buildTopicPracticeExam,
  buildWrongReviewExam,
  BUILTIN_EXAMS,
  fetchJokeForBucket,
  MAX_IMPORT_BYTES,
  normalizeExamJson,
} from './data/exams';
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
import { convertVsatTo10, getJokeBucketKey, gradeVsat } from './utils/grader';
import { parseChallengeParam, type ChallengeInfo } from './utils/exportUtils';
import { computeAttemptTuViMap, computeUserRank, type RankInfo } from './utils/rank';
import {
  applyFontScale,
  applyThemePreference,
  clearAllUserData,
  DEFAULT_SETTINGS,
  loadActiveExam,
  loadExamOverrides,
  loadFontScale,
  loadJsonArray,
  loadSettings,
  loadStudyStreak,
  loadThemePreference,
  recordStudyStreak,
  saveActiveExam,
  saveJson,
  STORAGE_ATTEMPTS,
  STORAGE_CUSTOM,
  STORAGE_EXAM_OVERRIDES,
  STORAGE_SETTINGS,
  validateBackupPayload,
} from './utils/storage';
import { SpringAutumnCicadaOverlay } from './components/SpringAutumnCicadaOverlay';
import {
  getGuByTier,
  GuAnimationOverlay,
  GuPreviewModal,
  type GuAnimationId,
} from './components/gu-animations';
import type {
  ActiveExamState,
  AppSettings,
  AttemptRecord,
  BackupPayload,
  ExamOverride,
  FontScale,
  SourceFilter,
  StatusFilter,
  StudyStreak,
  ThemeMode,
  ToastMessage,
  ToastTone,
  VsatExam,
} from './types/vsat';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { ExamRoom } from './components/ExamRoom';
import { ExamsPage } from './components/ExamsPage';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ModalDialog } from './components/ModalDialog';

const AdminLoginGate = lazy(() =>
  import('./components/AdminLoginGate').then((m) => ({ default: m.AdminLoginGate }))
);
const AdminPage = lazy(() =>
  import('./components/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const AnswerKeyModal = lazy(() =>
  import('./components/AnswerKeyModal').then((m) => ({ default: m.AnswerKeyModal }))
);
const ExamEditorModal = lazy(() =>
  import('./components/ExamEditorModal').then((m) => ({ default: m.ExamEditorModal }))
);
const HistoryPage = lazy(() =>
  import('./components/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const ResultPage = lazy(() =>
  import('./components/ResultPage').then((m) => ({ default: m.ResultPage }))
);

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
  const [activeExam, setActiveExam] = useState<ActiveExamState | null>(() => loadActiveExam());
  const [fontScale, setFontScale] = useState<FontScale>(() => loadFontScale());
  const [streak, setStreak] = useState<StudyStreak>(() => loadStudyStreak());
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showClearDataModal, setShowClearDataModal] = useState(false);
  const [challenge, setChallenge] = useState<ChallengeInfo | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [breakthrough, setBreakthrough] = useState<{ rank: RankInfo; earned: number } | null>(null);
  const [cicadaExamId, setCicadaExamId] = useState<string | null>(null);
  const [guQueue, setGuQueue] = useState<GuAnimationId[]>([]);
  const [showGuPreview, setShowGuPreview] = useState(false);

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

  const attemptTuViMap = useMemo(
    () => computeAttemptTuViMap(attempts).map,
    [attempts]
  );
  const rankInfo = useMemo(
    () => computeUserRank(attempts, streak),
    [attempts, streak]
  );
  const hasPerfect150 = useMemo(
    () => attempts.some((a) => a.maxScore >= 150 && a.score >= 150),
    [attempts]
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

  // Apply font scale preference
  useEffect(() => {
    applyFontScale(fontScale);
  }, [fontScale]);

  // Persist active exam draft automatically so refresh/crash never loses answers
  useEffect(() => {
    saveActiveExam(activeExam);
  }, [activeExam]);

  // Track offline/online status for PWA banner
  useEffect(() => {
    const onOff = () => setIsOffline(true);
    const onOn = () => setIsOffline(false);
    window.addEventListener('offline', onOff);
    window.addEventListener('online', onOn);
    return () => {
      window.removeEventListener('offline', onOff);
      window.removeEventListener('online', onOn);
    };
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd+K (Command Palette) & ? (Shortcuts help)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((v) => !v);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '?') {
        e.preventDefault();
        setShowShortcutsModal((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Dynamic document title per route/exam for SEO & browser tabs
  useEffect(() => {
    const activeTitle =
      route.startsWith('/exam/') && activeExam
        ? activeExam.virtualExam?.title || allExams.find((e) => e.id === activeExam.examId)?.title
        : '';
    if (activeTitle) {
      document.title = `${activeTitle} · ${settings.brandTitle}`;
    } else if (route === '/history') {
      document.title = `Lịch sử luyện đề · ${settings.brandTitle}`;
    } else if (route === '/admin') {
      document.title = `Quản trị viên · ${settings.brandTitle}`;
    } else if (route.startsWith('/result/')) {
      document.title = `Kết quả bài thi · ${settings.brandTitle}`;
    } else {
      document.title = `${settings.brandTitle} · Luyện Đề Trực Tuyến — ${settings.brandSub}`;
    }
  }, [route, activeExam, allExams, settings.brandTitle, settings.brandSub]);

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

  const showToast = useCallback(
    (text: string, tone: ToastTone = 'info', undo?: { label: string; onUndo: () => void }) => {
      setToast({ text, tone, undoLabel: undo?.label, onUndo: undo?.onUndo });
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, undo ? 5000 : 3200);
    },
    []
  );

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
    async (autoTimeout: boolean) => {
      const current = activeExamRef.current;
      if (!current) return;
      const exam = current.virtualExam || allExams.find((e) => e.id === current.examId);
      if (!exam) return;

      const elapsedSec = Math.max(1, exam.durationMinutes * 60 - current.remainingSec);
      const graded = gradeVsat(exam, current.answers);
      const converted10 = convertVsatTo10(graded.totalPts);
      const joke = await fetchJokeForBucket(getJokeBucketKey(converted10));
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
        tabSwitches: current.tabSwitches || 0,
        answers: JSON.parse(JSON.stringify(current.answers)),
      };

      // If this was a virtual exam, stash it in customExams only in memory? Better: keep result lookup working via sessionStorage cache
      if (current.virtualExam) {
        try {
          sessionStorage.setItem(`vsat_virtual_${exam.id}`, JSON.stringify(exam));
        } catch {
          // ignore
        }
      }

      const prevRank = computeUserRank(attempts, streak);
      const nextAttempts = [attempt, ...attempts];
      const nextStreak = recordStudyStreak();
      const nextRank = computeUserRank(nextAttempts, nextStreak);
      const nextTuViMap = computeAttemptTuViMap(nextAttempts).map;
      const earned = nextTuViMap.get(attempt.id)?.tuVi ?? 0;

      let savedOk = true;
      setAttempts(() => {
        savedOk = saveJson(STORAGE_ATTEMPTS, nextAttempts);
        return nextAttempts;
      });
      setStreak(nextStreak);
      setActiveExam(null);
      setZenMode(false);
      const isPerfect150 = attempt.maxScore >= 150 && attempt.score >= 150;
      const majorRankUp = nextRank.tier.rank > prevRank.tier.rank;
      const firstValidAttempt = attempts.length === 0 && earned > 0;
      const nextGuQueue: GuAnimationId[] = [];
      if (isPerfect150) {
        nextGuQueue.push('vinh_sinh');
      }
      if (majorRankUp) {
        nextGuQueue.push(getGuByTier(nextRank.tier.rank + 1).id);
      } else if (firstValidAttempt) {
        nextGuQueue.push('hy_vong');
      }

      if (!savedOk) {
        showToast('Bộ nhớ trình duyệt đã đầy — hãy tải file sao lưu và xóa bớt lịch sử cũ.', 'warn');
      } else if (nextGuQueue.length > 0) {
        setGuQueue(nextGuQueue);
        if (isPerfect150 && majorRankUp) {
          showToast(
            `Vĩnh Sinh 150/150 & Đột phá ${nextRank.fullLabel}! (+${earned} ${nextRank.energyName})`,
            'success'
          );
        } else if (isPerfect150) {
          showToast(
            `Thành tựu tuyệt đối 150/150 · Vĩnh Sinh Cổ giáng lâm!`,
            'success'
          );
        } else if (majorRankUp) {
          showToast(
            autoTimeout
              ? `Hết giờ! Đã đột phá ${nextRank.fullLabel}`
              : `Đột phá ${nextRank.fullLabel} · ${attempt.score}/${attempt.maxScore} điểm`,
            'success'
          );
        } else {
          showToast(
            autoTimeout
              ? `Hết giờ! Khai mở Hy Vọng Cổ · ${attempt.score}/${attempt.maxScore} điểm`
              : `Khai mở Hy Vọng Cổ · ${attempt.score}/${attempt.maxScore} điểm (+${earned} ${nextRank.energyName})`,
            'success'
          );
        }
      } else if (nextRank.fullLabel !== prevRank.fullLabel) {
        setBreakthrough({ rank: nextRank, earned });
        showToast(
          autoTimeout
            ? `Hết giờ! Đã đột phá ${nextRank.fullLabel}`
            : `Đã nộp bài · ${attempt.score}/${attempt.maxScore} điểm`,
          'success'
        );
      } else if (earned > 0 && attempt.maxScore > 0 && attempt.score / attempt.maxScore >= 0.9) {
        showToast(`⚡ Lĩnh ngộ cực hạn! (+${earned} ${nextRank.energyName})`, 'success');
      } else {
        showToast(
          autoTimeout
            ? 'Hết giờ! Đã tự động chấm điểm bài làm.'
            : `Đã hoàn tất · ${attempt.score}/${attempt.maxScore} điểm${earned > 0 ? ` (+${earned} ${nextRank.energyName})` : ''}`,
          'success'
        );
      }
      navigate(`/result/${attempt.id}`);
    },
    [allExams, attempts, navigate, showToast, streak]
  );

  // Countdown timer active only while inside the exam room
  const isInExamRoom = route.startsWith('/exam/') && activeExam !== null;
  const isPaused = activeExam?.paused ?? true;

  useEffect(() => {
    if (!isInExamRoom || isPaused) return;
    const id = window.setInterval(() => {
      setActiveExam((prev) => {
        if (!prev || prev.paused) return prev;
        if (prev.untimed) {
          return { ...prev, remainingSec: prev.remainingSec + 1 };
        }
        if (prev.remainingSec <= 1) {
          window.setTimeout(() => submitExam(true), 0);
          return { ...prev, remainingSec: 0 };
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isInExamRoom, isPaused, submitExam]);

  // Warn before accidentally closing tab while in ExamRoom
  useEffect(() => {
    if (!isInExamRoom) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isInExamRoom]);

  // Count tab switches during an active timed exam
  useEffect(() => {
    if (!isInExamRoom || isPaused) return;
    const onVis = () => {
      if (document.hidden) {
        setActiveExam((prev) => (prev ? { ...prev, tabSwitches: (prev.tabSwitches || 0) + 1 } : prev));
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [isInExamRoom, isPaused]);

  const launchExamFresh = useCallback(
    (examId: string) => {
      const exam = allExams.find((e) => e.id === examId);
      if (!exam) return;
      if (exam.hidden && !isAdmin) {
        showToast('Đề thi này hiện đang tạm ẩn bởi quản trị viên.', 'warn');
        return;
      }
      const freshState: ActiveExamState = {
        examId: exam.id,
        answers: {},
        remainingSec: exam.durationMinutes * 60,
        paused: false,
        flagged: [],
        tabSwitches: 0,
        practiceMode: false,
        startedAt: Date.now(),
      };
      saveActiveExam(freshState);
      setActiveExam(freshState);
      setZenMode(false);
      navigate(`/exam/${exam.id}`);
      window.scrollTo({ top: 0 });
    },
    [allExams, isAdmin, navigate, showToast]
  );

  const handleStartExam = useCallback(
    (examId: string, retry = false) => {
      const exam = allExams.find((e) => e.id === examId);
      if (!exam) return;
      if (exam.hidden && !isAdmin) {
        showToast('Đề thi này hiện đang tạm ẩn bởi quản trị viên.', 'warn');
        return;
      }
      if (retry) {
        setCicadaExamId(exam.id);
        return;
      }
      launchExamFresh(exam.id);
    },
    [allExams, isAdmin, launchExamFresh, showToast]
  );

  const handleCicadaComplete = useCallback(() => {
    const targetId = cicadaExamId;
    setCicadaExamId(null);
    if (targetId) {
      launchExamFresh(targetId);
    }
  }, [cicadaExamId, launchExamFresh]);

  // Auto-open shared exam link (?exam=vsat-01)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sharedExam = params.get('exam');
      const chal = sharedExam ? parseChallengeParam(sharedExam, params.get('chal')) : null;
      if (chal) setChallenge(chal);
      if (sharedExam && allExams.some((e) => e.id === sharedExam)) {
        window.history.replaceState({}, '', window.location.pathname + window.location.hash);
        handleStartExam(sharedExam);
      }
    } catch {
      // ignore
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartVirtualExam = useCallback(
    (vExam: VsatExam) => {
      setActiveExam({
        examId: vExam.id,
        virtualExam: vExam,
        answers: {},
        remainingSec: vExam.durationMinutes * 60,
        paused: false,
        flagged: [],
        tabSwitches: 0,
        practiceMode: vExam.tag === 'Ôn câu sai' || vExam.tag === 'Luyện dạng',
        startedAt: Date.now(),
      });
      navigate(`/exam/${vExam.id}`);
    },
    [navigate]
  );

  const handleStartRandomExam = useCallback(() => {
    handleStartVirtualExam(buildRandomVsatExam(allExams));
  }, [allExams, handleStartVirtualExam]);

  const handleStartWrongReview = useCallback(
    (specificAttempt?: AttemptRecord) => {
      const vExam = buildWrongReviewExam(allExams, attempts, specificAttempt);
      if (!vExam) {
        showToast('Tuyệt vời! Hiện chưa có câu sai nào để ôn lại.', 'success');
        return;
      }
      handleStartVirtualExam(vExam);
    },
    [allExams, attempts, handleStartVirtualExam, showToast]
  );

  const handleStartPartPractice = useCallback(
    (part: 'tf' | 'mcq' | 'match' | 'short') => {
      handleStartVirtualExam(buildPartPracticeExam(allExams, part, 10));
    },
    [allExams, handleStartVirtualExam]
  );

  const handleToggleFlag = useCallback((qNum: string) => {
    setActiveExam((prev) => {
      if (!prev) return prev;
      const cur = new Set(prev.flagged || []);
      if (cur.has(qNum)) cur.delete(qNum);
      else cur.add(qNum);
      return { ...prev, flagged: Array.from(cur) };
    });
  }, []);

  const handleClearAnswer = useCallback((qNum: string) => {
    setActiveExam((prev) => {
      if (!prev) return prev;
      const nextAns = { ...prev.answers };
      delete nextAns[qNum];
      return { ...prev, answers: nextAns };
    });
  }, []);

  const handleTogglePracticeMode = useCallback(() => {
    setActiveExam((prev) => (prev ? { ...prev, practiceMode: !prev.practiceMode } : prev));
  }, []);

  const handleToggleUntimed = useCallback(() => {
    setActiveExam((prev) => (prev ? { ...prev, untimed: !prev.untimed } : prev));
  }, []);

  const handleToggleEliminate = useCallback((qNum: string, key: string) => {
    setActiveExam((prev) => {
      if (!prev) return prev;
      const curMap = prev.eliminated || {};
      const curList = new Set(curMap[qNum] || []);
      if (curList.has(key)) curList.delete(key);
      else curList.add(key);
      return { ...prev, eliminated: { ...curMap, [qNum]: Array.from(curList) } };
    });
  }, []);

  const handleStartTopicPractice = useCallback(
    (topic: string) => {
      handleStartVirtualExam(buildTopicPracticeExam(allExams, topic, 10));
    },
    [allExams, handleStartVirtualExam]
  );

  const handleStartMiniExam = useCallback(() => {
    handleStartVirtualExam(buildMiniExam(allExams));
  }, [allExams, handleStartVirtualExam]);

  const handleUpdateAttemptNote = useCallback((attemptId: string, note: string) => {
    setAttempts((prev) => {
      const next = prev.map((a) => (a.id === attemptId ? { ...a, note } : a));
      saveJson(STORAGE_ATTEMPTS, next);
      return next;
    });
  }, []);

  const handleCycleFontScale = useCallback(() => {
    const order: FontScale[] = ['sm', 'md', 'lg', 'xl'];
    setFontScale((prev) => {
      const next = order[(order.indexOf(prev) + 1) % order.length];
      showToast(`Đã đổi cỡ chữ đề bài: ${next.toUpperCase()}`, 'info');
      return next;
    });
  }, [showToast]);

  const handleCopyExamLink = useCallback(
    (examId: string) => {
      const url = `${window.location.origin}${window.location.pathname}?exam=${encodeURIComponent(examId)}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      showToast('Đã sao chép link chia sẻ đề thi!', 'success');
    },
    [showToast]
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
          (file.size > MAX_IMPORT_BYTES
            ? Promise.reject(new Error('File quá 2MB'))
            : file.text()
          ).then((txt) => {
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
      if (!validateBackupPayload(payload)) {
        showToast('File sao lưu không đúng cấu trúc hợp lệ.', 'error');
        return;
      }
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
      ? activeExam.virtualExam || allExams.find((e) => e.id === activeExam.examId)
      : undefined;

  const resultAttemptId = route.startsWith('/result/') ? route.replace('/result/', '') : '';
  const resultAttempt = resultAttemptId
    ? attempts.find((a) => a.id === resultAttemptId)
    : undefined;
  const resultExam = useMemo(() => {
    if (!resultAttempt) return undefined;
    const found = allExams.find((e) => e.id === resultAttempt.examId);
    if (found) return found;
    try {
      const raw = sessionStorage.getItem(`vsat_virtual_${resultAttempt.examId}`);
      if (raw) return JSON.parse(raw) as VsatExam;
    } catch {
      // ignore
    }
    return undefined;
  }, [resultAttempt, allExams]);
  const pendingDeleteExam = pendingDeleteExamId
    ? allExams.find((e) => e.id === pendingDeleteExamId)
    : undefined;

  const showChrome = !(zenMode && currentExamObj && activeExam);

  return (
    <>
      {isOffline && (
        <div className="offline-banner no-print" role="status" aria-live="polite">
          <WifiOff size={14} aria-hidden="true" />
          <span>Bạn đang ngoại tuyến — bài làm vẫn được lưu tự động và chấm điểm bình thường.</span>
        </div>
      )}

      {showChrome && (
        <Header
          route={route}
          brandTitle={settings.brandTitle}
          brandSub={settings.brandSub}
          totalExams={visibleHeaderExamCount}
          totalAttempts={attempts.length}
          isAdmin={isAdmin}
          theme={settings.theme}
          fontScale={fontScale}
          rankInfo={rankInfo}
          onNavigate={navigate}
          onToggleTheme={handleToggleTheme}
          onCycleFontScale={handleCycleFontScale}
          onOpenCommandPalette={() => setShowCommandPalette(true)}
        />
      )}

      <Suspense
        fallback={
          <main id="main-content" className="container py-12 text-center">
            <div className="text-[14px] font-semibold" style={{ color: 'var(--mu)' }}>
              Đang tải giao diện…
            </div>
          </main>
        }
      >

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
          rankInfo={rankInfo}
          attemptTuViMap={attemptTuViMap}
          hasPerfect150={hasPerfect150}
          isAdmin={isAdmin}
          onNavigate={navigate}
          onClearHistory={handleClearHistory}
          onDeleteAttempt={handleDeleteAttempt}
          onOpenGuPreview={() => setShowGuPreview(true)}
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
          zenMode={zenMode}
          onToggleZenMode={() => setZenMode((z) => !z)}
          onTogglePause={handleTogglePause}
          challenge={challenge}
          onToggleFlag={handleToggleFlag}
          onToggleEliminate={handleToggleEliminate}
          onClearAnswer={handleClearAnswer}
          onTogglePracticeMode={handleTogglePracticeMode}
          onToggleUntimed={handleToggleUntimed}
          fontScale={fontScale}
          onCycleFontScale={handleCycleFontScale}
          onNotify={(msg) => showToast(msg, 'info')}
          onSubmitExam={() => submitExam(false)}
        />
      ) : route.startsWith('/result/') ? (
        <ResultPage
          attempt={resultAttempt}
          exam={resultExam}
          allExams={allExams}
          attempts={attempts}
          rankInfo={rankInfo}
          attemptTuVi={resultAttempt ? attemptTuViMap.get(resultAttempt.id) : undefined}
          settings={settings}
          isAdmin={isAdmin}
          onStartExam={handleStartExam}
          onRetryWrong={(att) => handleStartWrongReview(att)}
          onNavigate={navigate}
          onUpdateAttemptNote={handleUpdateAttemptNote}
          onNotify={(msg) => showToast(msg, 'info')}
        />
      ) : (
        <ExamsPage
          exams={allExams}
          attempts={attempts}
          activeExam={activeExam}
          streak={streak}
          rankInfo={rankInfo}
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
          onResumeExam={() => activeExam && navigate(`/exam/${activeExam.examId}`)}
          onDiscardActiveExam={() => {
            setActiveExam(null);
            showToast('Đã hủy bài làm dở.', 'info');
          }}
          onStartRandomExam={handleStartRandomExam}
          onStartWrongReview={() => handleStartWrongReview()}
          onStartPartPractice={handleStartPartPractice}
          onStartTopicPractice={handleStartTopicPractice}
          onStartMiniExam={handleStartMiniExam}
          onCopyExamLink={handleCopyExamLink}
          onDeleteCustom={(id) => setPendingDeleteExamId(id)}
          onImportFiles={handleImportFiles}
          onNavigate={navigate}
          onInspectExam={(exam) => setInspectExam(exam)}
          onEditExam={(exam) => setEditorState({ open: true, mode: 'edit', exam })}
          onToggleHideExam={handleToggleHideExam}
          onOpenGuPreview={() => setShowGuPreview(true)}
        />
      )}

      </Suspense>

      {showChrome && (
        <Footer
          brandSub={settings.brandSub}
          isAdmin={isAdmin}
          onNavigate={navigate}
          onOpenShortcuts={() => setShowShortcutsModal(true)}
          onClearLocalData={() => setShowClearDataModal(true)}
        />
      )}

      <CommandPaletteModal
        open={showCommandPalette}
        exams={allExams}
        hasWrongQuestions={attempts.length > 0}
        fontScale={fontScale}
        onCycleFontScale={handleCycleFontScale}
        onClose={() => setShowCommandPalette(false)}
        onStartExam={handleStartExam}
        onStartRandom={handleStartRandomExam}
        onStartWrongReview={() => handleStartWrongReview()}
        onNavigate={navigate}
      />

      <ModalDialog
        open={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
        ariaLabelledBy="shortcuts-title"
      >
        <h2 id="shortcuts-title" className="dialog-title">Phím tắt bàn phím</h2>
        <ul className="m-0 mb-4 pl-4 space-y-2 text-[13.5px]" style={{ color: 'var(--tx-2)' }}>
          <li><code>Ctrl + K</code> / <code>Cmd + K</code> — Mở tìm nhanh đề thi &amp; lối tắt</li>
          <li><code>?</code> — Mở bảng hướng dẫn phím tắt này</li>
          <li><code>←</code> / <code>→</code> — Chuyển câu trước / câu sau (khi bật Chế độ 1 câu/trang)</li>
          <li><code>F</code> — Gắn cờ xem lại câu hiện tại (chế độ 1 câu/trang)</li>
          <li><code>P</code> — Tạm dừng / Tiếp tục đồng hồ phòng thi</li>
          <li><code>Z</code> — Bật / Tắt Chế độ Tập trung (ẩn Header &amp; Footer)</li>
          <li><code>Ctrl + Enter</code> — Mở hộp thoại nộp bài nhanh</li>
          <li><code>Esc</code> — Đóng mọi hộp thoại / Lightbox ảnh</li>
        </ul>
        <div className="flex justify-end">
          <button type="button" className="btn btn-primary" onClick={() => setShowShortcutsModal(false)}>
            Đã hiểu
          </button>
        </div>
      </ModalDialog>

      <ModalDialog
        open={showClearDataModal}
        onClose={() => setShowClearDataModal(false)}
        ariaLabelledBy="clear-local-title"
      >
        <h2 id="clear-local-title" className="dialog-title">Xóa toàn bộ dữ liệu trên trình duyệt này?</h2>
        <p className="m-0 mb-4 text-[14px]" style={{ color: 'var(--tx-2)' }}>
          Thao tác này sẽ xóa lịch sử làm bài, bài đang làm dở, đề JSON tự thêm và cài đặt trên máy này (phù hợp khi dùng máy công cộng).
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => setShowClearDataModal(false)}>
            Hủy
          </button>
          <button
            type="button"
            className="btn btn-danger-soft"
            onClick={() => {
              clearAllUserData();
              window.location.reload();
            }}
          >
            Xóa sạch &amp; Tải lại
          </button>
        </div>
      </ModalDialog>

      {/* Shared Admin Modals */}
      <Suspense fallback={null}>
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
      </Suspense>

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

      <ModalDialog
        open={Boolean(breakthrough)}
        onClose={() => setBreakthrough(null)}
        ariaLabelledBy="breakthrough-title"
        className="gu-breakthrough-dialog"
        style={breakthrough ? ({ '--tier-color': breakthrough.rank.tier.color } as CSSProperties) : undefined}
      >
        {breakthrough && (
          <div className="gu-breakthrough-stage">
            <div className="gu-breakthrough-emblem-wrap" aria-hidden="true">
              <div className="gu-breakthrough-aura gu-aura-pulse" />
              <div className="gu-breakthrough-ring gu-tier-ring" />
              <div className="gu-breakthrough-core">{breakthrough.rank.tier.icon}</div>
            </div>
            <div className="gu-breakthrough-kicker">Thiên Địa Dị Tượng</div>
            <h2
              id="breakthrough-title"
              className="dialog-title !text-[1.28rem]"
              style={{ color: breakthrough.rank.tier.color }}
            >
              Độ Kiếp Thành Công — Đột Phá {breakthrough.rank.fullLabel}
            </h2>
            <p className="m-0 mb-5 text-[14.5px]" style={{ color: 'var(--tx-2)' }}>
              Đạo hữu đã ngưng tụ <strong>{breakthrough.rank.tier.essenceName}</strong> (+{breakthrough.earned}{' '}
              {breakthrough.rank.energyName}).
            </p>
            <div className="flex justify-center">
              <button
                type="button"
                className="btn btn-primary min-w-[180px]"
                autoFocus
                style={{
                  background: breakthrough.rank.tier.color,
                  color: '#ffffff',
                  boxShadow: `0 0 24px -4px ${breakthrough.rank.tier.color}`,
                }}
                onClick={() => setBreakthrough(null)}
              >
                Tiếp tục tu luyện
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      <GuPreviewModal
        open={showGuPreview && guQueue.length === 0}
        onClose={() => setShowGuPreview(false)}
        currentTierNumber={rankInfo.tier.rank + 1}
        hasPerfect150={hasPerfect150}
        isAdmin={isAdmin}
        onPreview={(id) => setGuQueue([id])}
      />

      <GuAnimationOverlay
        queue={guQueue}
        onAdvance={() => setGuQueue((prev) => prev.slice(1))}
      />

      <SpringAutumnCicadaOverlay
        open={Boolean(cicadaExamId)}
        durationMs={2600}
        onComplete={handleCicadaComplete}
      />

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
          {toast.onUndo && (
            <button
              type="button"
              className="btn btn-sm !py-0.5 !px-2 !text-[12px] ml-2"
              style={{ background: 'rgba(255,255,255,0.18)', color: '#fff' }}
              onClick={() => {
                toast.onUndo?.();
                setToast(null);
              }}
            >
              {toast.undoLabel || 'Hoàn tác'}
            </button>
          )}
        </div>
      )}
    </>
  );
}
