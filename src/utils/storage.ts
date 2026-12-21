import { VSAT_DRIVE } from '../data/exams';
import type {
  AdminAuthConfig,
  AppSettings,
  ExamOverride,
  ThemeMode,
} from '../types/vsat';

export const STORAGE_CUSTOM = 'ltl_custom_vsat_json_v1';
export const STORAGE_ATTEMPTS = 'ltl_vsat_attempts_v1';
export const STORAGE_STUDENT_META = 'ltl_vsat_student_meta_v1';
export const STORAGE_EXAM_OVERRIDES = 'ltl_vsat_exam_overrides_v1';
export const STORAGE_SETTINGS = 'ltl_vsat_settings_v1';
export const STORAGE_ADMIN_AUTH = 'ltl_vsat_admin_auth_v1';
export const STORAGE_ADMIN_SESSION = 'ltl_vsat_admin_session_v1';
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

export function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadStudentMeta(): { studentName: string; studentClass: string } {
  try {
    const raw = localStorage.getItem(STORAGE_STUDENT_META);
    const parsed = raw ? JSON.parse(raw) : null;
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
        isDefaultPin: Boolean(parsed.isDefaultPin),
        updatedAt: String(parsed.updatedAt || ''),
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export function safeHttpUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

export function safeDriveId(id: string): string {
  const trimmed = (id || '').trim();
  return /^[a-zA-Z0-9_-]{8,}$/.test(trimmed) ? trimmed : '';
}
