export const STORAGE_CUSTOM = 'ltl_custom_vsat_json_v1';
export const STORAGE_ATTEMPTS = 'ltl_vsat_attempts_v1';
export const STORAGE_STUDENT_META = 'ltl_vsat_student_meta_v1';

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStudentMeta(): { studentName: string; studentClass: string } {
  const m = loadJson<{ studentName?: string; studentClass?: string }>(STORAGE_STUDENT_META, {});
  return { studentName: String(m.studentName || ''), studentClass: String(m.studentClass || '') };
}
