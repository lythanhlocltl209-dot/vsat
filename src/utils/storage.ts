export const STORAGE_CUSTOM = 'ltl_custom_vsat_json_v1';
export const STORAGE_ATTEMPTS = 'ltl_vsat_attempts_v1';
export const STORAGE_STUDENT_META = 'ltl_vsat_student_meta_v1';

export function loadJsonArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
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
