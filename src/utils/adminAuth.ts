import type { AdminAuthConfig } from '../types/vsat';
import {
  loadAdminAuthConfig,
  saveJson,
  STORAGE_ADMIN_AUTH,
  STORAGE_ADMIN_SESSION,
} from './storage';

export const DEFAULT_ADMIN_PIN = '2027';

function generateSalt(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

// Fallback deterministic hash only if Web Crypto subtle API is unavailable (e.g. insecure HTTP context)
function fallbackHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const payload = `vsat-ltl:${salt}:${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const encoded = new TextEncoder().encode(payload);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // fall through
    }
  }
  return fallbackHash(payload);
}

export async function ensureAdminConfig(): Promise<AdminAuthConfig> {
  const existing = loadAdminAuthConfig();
  if (existing) return existing;

  const salt = generateSalt();
  const pinHash = await hashPin(DEFAULT_ADMIN_PIN, salt);
  const cfg: AdminAuthConfig = {
    pinHash,
    salt,
    isDefaultPin: true,
    updatedAt: new Date().toLocaleString('vi-VN'),
  };
  saveJson(STORAGE_ADMIN_AUTH, cfg);
  return cfg;
}

export async function verifyAdminPin(pin: string): Promise<boolean> {
  const clean = pin.trim();
  if (!clean) return false;
  const cfg = await ensureAdminConfig();
  const candidate = await hashPin(clean, cfg.salt);
  return candidate === cfg.pinHash;
}

export async function updateAdminPin(newPin: string): Promise<AdminAuthConfig> {
  const clean = newPin.trim();
  const salt = generateSalt();
  const pinHash = await hashPin(clean, salt);
  const cfg: AdminAuthConfig = {
    pinHash,
    salt,
    isDefaultPin: clean === DEFAULT_ADMIN_PIN,
    updatedAt: new Date().toLocaleString('vi-VN'),
  };
  saveJson(STORAGE_ADMIN_AUTH, cfg);
  return cfg;
}

export function loadAdminSession(): boolean {
  try {
    return (
      sessionStorage.getItem(STORAGE_ADMIN_SESSION) === '1' ||
      localStorage.getItem(STORAGE_ADMIN_SESSION) === '1'
    );
  } catch {
    return false;
  }
}

export function persistAdminSession(remember: boolean): void {
  try {
    sessionStorage.setItem(STORAGE_ADMIN_SESSION, '1');
    if (remember) {
      localStorage.setItem(STORAGE_ADMIN_SESSION, '1');
    } else {
      localStorage.removeItem(STORAGE_ADMIN_SESSION);
    }
  } catch {
    // ignore
  }
}

export function clearAdminSession(): void {
  try {
    sessionStorage.removeItem(STORAGE_ADMIN_SESSION);
    localStorage.removeItem(STORAGE_ADMIN_SESSION);
  } catch {
    // ignore
  }
}

export function csvCell(value: unknown): string {
  let s = String(value ?? '');
  // Neutralize CSV formula injection in spreadsheet apps
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}
