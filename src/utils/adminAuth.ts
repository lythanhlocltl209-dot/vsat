import type { AdminAuthConfig } from '../types/vsat';
import {
  loadAdminAuthConfig,
  saveJson,
  STORAGE_ADMIN_AUTH,
  STORAGE_ADMIN_SESSION,
} from './storage';

export const DEFAULT_ADMIN_PIN = '2027';
const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000;
const STORAGE_LOCKOUT = 'ltl_vsat_admin_lock_v1';

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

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

async function hashPinSha256(pin: string, salt: string): Promise<string> {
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

async function hashPinPbkdf2(pin: string, salt: string): Promise<{ hash: string; algo: 'pbkdf2' | 'sha256' }> {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.deriveBits === 'function') {
    try {
      const enc = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        enc.encode(pin),
        { name: 'PBKDF2' },
        false,
        ['deriveBits']
      );
      const bits = await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: enc.encode(`vsat-ltl:${salt}`),
          iterations: 100000,
          hash: 'SHA-256',
        },
        keyMaterial,
        256
      );
      const hex = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
      return { hash: hex, algo: 'pbkdf2' };
    } catch {
      // fall through to SHA-256
    }
  }
  return { hash: await hashPinSha256(pin, salt), algo: 'sha256' };
}

export function getAdminLockoutRemainingSec(): number {
  try {
    const raw = sessionStorage.getItem(STORAGE_LOCKOUT);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { count?: number; until?: number };
    if (parsed.until && parsed.until > Date.now()) {
      return Math.ceil((parsed.until - Date.now()) / 1000);
    }
  } catch {
    // ignore
  }
  return 0;
}

function recordFailedAttempt(): void {
  try {
    const raw = sessionStorage.getItem(STORAGE_LOCKOUT);
    const parsed = raw ? (JSON.parse(raw) as { count?: number; until?: number }) : {};
    const count = (parsed.count || 0) + 1;
    const until = count >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
    sessionStorage.setItem(STORAGE_LOCKOUT, JSON.stringify({ count, until }));
  } catch {
    // ignore
  }
}

function clearFailedAttempts(): void {
  try {
    sessionStorage.removeItem(STORAGE_LOCKOUT);
  } catch {
    // ignore
  }
}

export async function ensureAdminConfig(): Promise<AdminAuthConfig> {
  const existing = loadAdminAuthConfig();
  if (existing) return existing;

  const salt = generateSalt();
  const { hash, algo } = await hashPinPbkdf2(DEFAULT_ADMIN_PIN, salt);
  const cfg: AdminAuthConfig = {
    pinHash: hash,
    salt,
    algo,
    isDefaultPin: true,
    updatedAt: new Date().toLocaleString('vi-VN'),
  };
  saveJson(STORAGE_ADMIN_AUTH, cfg);
  return cfg;
}

export async function verifyAdminPin(pin: string): Promise<boolean> {
  if (getAdminLockoutRemainingSec() > 0) return false;
  const clean = pin.trim();
  if (!clean) return false;
  const cfg = await ensureAdminConfig();
  const candidate =
    cfg.algo === 'pbkdf2'
      ? (await hashPinPbkdf2(clean, cfg.salt)).hash
      : await hashPinSha256(clean, cfg.salt);
  if (candidate === cfg.pinHash) {
    clearFailedAttempts();
    return true;
  }
  recordFailedAttempt();
  return false;
}

export async function updateAdminPin(newPin: string): Promise<AdminAuthConfig> {
  const clean = newPin.trim();
  const salt = generateSalt();
  const { hash, algo } = await hashPinPbkdf2(clean, salt);
  const cfg: AdminAuthConfig = {
    pinHash: hash,
    salt,
    algo,
    isDefaultPin: clean === DEFAULT_ADMIN_PIN,
    updatedAt: new Date().toLocaleString('vi-VN'),
  };
  saveJson(STORAGE_ADMIN_AUTH, cfg);
  return cfg;
}

export function loadAdminSession(): boolean {
  try {
    const check = (val: string | null): boolean => {
      if (!val) return false;
      if (val === '1') return true; // legacy session
      const exp = Number(val);
      return Number.isFinite(exp) && exp > Date.now();
    };
    return (
      check(sessionStorage.getItem(STORAGE_ADMIN_SESSION)) ||
      check(localStorage.getItem(STORAGE_ADMIN_SESSION))
    );
  } catch {
    return false;
  }
}

export function persistAdminSession(remember: boolean): void {
  const exp = String(Date.now() + (remember ? 7 * 24 * 60 * 60 * 1000 : SESSION_TTL_MS));
  try {
    sessionStorage.setItem(STORAGE_ADMIN_SESSION, exp);
    if (remember) {
      localStorage.setItem(STORAGE_ADMIN_SESSION, exp);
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
