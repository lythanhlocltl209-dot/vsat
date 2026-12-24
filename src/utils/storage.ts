export const VSAT_DRIVE = {
  folderUrl: 'https://drive.google.com/drive/folders/176RajzDBxOVn0XkCLeY560wJkR81SIZO',
  deId: '1z3nqCsp3taByx7db_40JxmCJgJfttqpj',
  loiGiaiId: '1I9MTCS3bcam4b-ha2ulS_l3uVFDWe3U5',
} as const;

import type {
  ActiveExamState,
  AdminAuthConfig,
  AppSettings,
  BackupPayload,
  ExamOverride,
  FontScale,
  StudyStreak,
  ThemeMode,
} from '../types/vsat';

export const STORAGE_CUSTOM = 'ltl_custom_vsat_json_v1';
export const STORAGE_ATTEMPTS = 'ltl_vsat_attempts_v1';
export const STORAGE_STUDENT_META = 'ltl_vsat_student_meta_v1';
export const STORAGE_EXAM_OVERRIDES = 'ltl_vsat_exam_overrides_v1';
export const STORAGE_SETTINGS = 'ltl_vsat_settings_v1';
export const STORAGE_ADMIN_AUTH = 'ltl_vsat_admin_auth_v1';
export const STORAGE_ADMIN_SESSION = 'ltl_vsat_admin_session_v1';
export const STORAGE_ACTIVE_EXAM = 'ltl_vsat_active_exam_v1';
export const STORAGE_FONT_SCALE = 'ltl_vsat_font_scale_v1';
export const STORAGE_STREAK = 'ltl_vsat_streak_v1';
export const STORAGE_LAST_BACKUP = 'ltl_vsat_last_backup_count_v1';
export const STORAGE_THEME = 'color-scheme';

export const DEFAULT_SETTINGS: AppSettings = {
  brandTitle: 'V-SAT 2027 Toán',
  brandSub: 'Lý Vân Phong – LTL',
  heroTitle: 'Phòng Luyện Đề V-SAT Toán',
  heroDesc:
    'Chào mừng bạn đến với không gian ôn luyện môn Toán V-SAT 2027. Cùng rèn luyện qua bộ đề chuẩn cấu trúc để củng cố kiến thức, làm quen áp lực phòng thi và tự tin chinh phục mục tiêu điểm số.',
  driveFolderUrl: VSAT_DRIVE.folderUrl,
  driveDeId: VSAT_DRIVE.deId,
  driveLoiGiaiId: VSAT_DRIVE.loiGiaiId,
  defaultDurationMinutes: 90,
  allowStudentJsonImport: false,
  allowStudentPdfLinks: true,
  theme: 'light',
  targetScore: 120,
  examDateIso: '2027-05-15',
};

export function loadJsonArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function loadJsonObject<T extends object>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as T)
      : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Saves JSON to localStorage and returns false if quota is exceeded or blocked.
 */
export function saveJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveExam(): ActiveExamState | null {
  try {
    const raw = localStorage.getItem(STORAGE_ACTIVE_EXAM);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveExamState>;
    if (parsed && typeof parsed.examId === 'string' && typeof parsed.remainingSec === 'number') {
      return {
        examId: parsed.examId,
        virtualExam: parsed.virtualExam,
        answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
        remainingSec: Math.max(0, parsed.remainingSec),
        paused: Boolean(parsed.paused),
        flagged: Array.isArray(parsed.flagged) ? parsed.flagged : [],
        eliminated:
          parsed.eliminated && typeof parsed.eliminated === 'object' ? parsed.eliminated : {},
        tabSwitches: Number(parsed.tabSwitches) || 0,
        practiceMode: Boolean(parsed.practiceMode),
        untimed: Boolean(parsed.untimed),
        startedAt: parsed.startedAt,
      };
    }
  } catch {
    // ignore corrupted draft
  }
  return null;
}

export function saveActiveExam(state: ActiveExamState | null): boolean {
  try {
    if (!state) {
      localStorage.removeItem(STORAGE_ACTIVE_EXAM);
      return true;
    }
    return saveJson(STORAGE_ACTIVE_EXAM, state);
  } catch {
    return false;
  }
}

export function loadFontScale(): FontScale {
  try {
    const v = localStorage.getItem(STORAGE_FONT_SCALE);
    if (v === 'sm' || v === 'md' || v === 'lg' || v === 'xl') return v;
  } catch {
    // ignore
  }
  return 'md';
}

export function applyFontScale(scale: FontScale): void {
  document.documentElement.dataset.fontScale = scale;
  try {
    localStorage.setItem(STORAGE_FONT_SCALE, scale);
  } catch {
    // ignore
  }
}

function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function loadStudyStreak(): StudyStreak {
  const raw = loadJsonObject<Partial<StudyStreak>>(STORAGE_STREAK, {});
  return {
    current: Math.max(0, Number(raw.current) || 0),
    best: Math.max(0, Number(raw.best) || 0),
    lastDate: typeof raw.lastDate === 'string' ? raw.lastDate : '',
  };
}

export function recordStudyStreak(): StudyStreak {
  const today = getTodayIso();
  const prev = loadStudyStreak();
  if (prev.lastDate === today) return prev;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
    yesterday.getDate()
  ).padStart(2, '0')}`;

  const nextCurrent = prev.lastDate === yIso ? prev.current + 1 : 1;
  const next: StudyStreak = {
    current: nextCurrent,
    best: Math.max(prev.best, nextCurrent),
    lastDate: today,
  };
  saveJson(STORAGE_STREAK, next);
  return next;
}

export function loadStudentMeta(): { studentName: string; studentClass: string } {
  try {
    const raw = localStorage.getItem(STORAGE_STUDENT_META);
    const parsed = JSON.parse(raw || 'null');
    if (parsed && typeof parsed === 'object') {
      return {
        studentName: String(parsed.studentName || ''),
        studentClass: String(parsed.studentClass || ''),
      };
    }
  } catch {
    // ignore
  }
  return { studentName: '', studentClass: '' };
}

export function loadExamOverrides(): Record<string, ExamOverride> {
  return loadJsonObject<Record<string, ExamOverride>>(STORAGE_EXAM_OVERRIDES, {});
}

export function loadThemePreference(): ThemeMode {
  try {
    const raw = localStorage.getItem(STORAGE_THEME);
    if (raw === 'light' || raw === 'dark') return raw;
  } catch {
    // ignore
  }
  return 'system';
}

export function applyThemePreference(mode: ThemeMode): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', mode === 'system' ? 'light dark' : mode);
  }
  try {
    if (mode === 'system') {
      localStorage.removeItem(STORAGE_THEME);
    } else {
      localStorage.setItem(STORAGE_THEME, mode);
    }
  } catch {
    // ignore
  }
}

export function loadSettings(): AppSettings {
  const stored = loadJsonObject<Partial<AppSettings>>(STORAGE_SETTINGS, {});
  const theme = loadThemePreference();
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    theme,
    defaultDurationMinutes: Math.max(
      5,
      Math.min(300, Number(stored.defaultDurationMinutes) || DEFAULT_SETTINGS.defaultDurationMinutes)
    ),
  };
}

export function loadAdminAuthConfig(): AdminAuthConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_ADMIN_AUTH);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminAuthConfig>;
    if (parsed && typeof parsed.pinHash === 'string' && typeof parsed.salt === 'string') {
      return {
        pinHash: parsed.pinHash,
        salt: parsed.salt,
        algo: parsed.algo === 'pbkdf2' ? 'pbkdf2' : 'sha256',
        isDefaultPin: Boolean(parsed.isDefaultPin),
        updatedAt: String(parsed.updatedAt || ''),
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export function validateBackupPayload(input: unknown): input is BackupPayload {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
  const obj = input as Partial<BackupPayload>;
  if (obj.customExams !== undefined && !Array.isArray(obj.customExams)) return false;
  if (obj.attempts !== undefined && !Array.isArray(obj.attempts)) return false;
  if (obj.examOverrides !== undefined && (typeof obj.examOverrides !== 'object' || Array.isArray(obj.examOverrides))) {
    return false;
  }
  return Boolean(obj.customExams || obj.attempts || obj.settings || obj.examOverrides);
}

export function clearAllUserData(): void {
  const keys = [
    STORAGE_CUSTOM,
    STORAGE_ATTEMPTS,
    STORAGE_STUDENT_META,
    STORAGE_EXAM_OVERRIDES,
    STORAGE_SETTINGS,
    STORAGE_ADMIN_SESSION,
    STORAGE_ACTIVE_EXAM,
    STORAGE_FONT_SCALE,
    STORAGE_STREAK,
    STORAGE_LAST_BACKUP,
  ];
  keys.forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}

export function exportSyncCode(payload: unknown): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return `VSATSYNC1:${btoa(bin)}`;
}

export function importSyncCode(code: string): BackupPayload | null {
  const trimmed = code.trim();
  if (!trimmed.startsWith('VSATSYNC1:')) return null;
  try {
    const bin = atob(trimmed.slice('VSATSYNC1:'.length));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return validateBackupPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function safeHttpUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

export function safeImageUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (/^\/(?!\/)/.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return trimmed;
  return '';
}

export function safeDriveId(id: string): string {
  const trimmed = (id || '').trim();
  return /^[a-zA-Z0-9_-]{8,}$/.test(trimmed) ? trimmed : '';
}
