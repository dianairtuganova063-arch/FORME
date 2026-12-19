import { readRaw, writeRaw } from '@/data/storage/localStorageAdapter';
import { ADMIN_PASSWORD_SHA256 } from '@/features/auth/adminCredentials';
import { sha256Hex } from '@/shared/lib/sha256';
import { fail, ok, type Result } from '@/shared/result/result';

/** Хранилище изменённого пароля администратора. Значение — соль и многоитерационный SHA-256. */
export const ADMIN_CREDENTIAL_KEY = 'forme:admin-credential';
export const ADMIN_HASH_ITERATIONS = 20000;
const SALT_BYTES = 16;

export interface StoredAdminCredential {
  algo: 'sha256';
  salt: string;
  iterations: number;
  hash: string;
}

export interface AdminPasswordChangeInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export type AdminPasswordChangeError =
  | { code: 'invalid_credentials'; message: string }
  | { code: 'validation'; message: string; fields?: Record<string, string> }
  | { code: 'storage'; message: string };

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Многоитерационный SHA-256: первая итерация смешивает соль с паролем, далее — соль с предыдущим хешем. */
export function deriveAdminHash(password: string, salt: string, iterations: number): string {
  const rounds = Math.max(1, Math.floor(iterations));
  let hash = sha256Hex(`${salt}:${password}`);
  for (let i = 1; i < rounds; i += 1) hash = sha256Hex(`${salt}:${hash}`);
  return hash;
}

/** Соль из криптографического генератора браузера. */
export function generateSalt(): string {
  const source = globalThis.crypto;
  if (!source || typeof source.getRandomValues !== 'function') {
    throw new Error('crypto.getRandomValues недоступен');
  }
  const bytes = new Uint8Array(SALT_BYTES);
  source.getRandomValues(bytes);
  return bytesToHex(bytes);
}

function isStoredCredential(value: unknown): value is StoredAdminCredential {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    record.algo === 'sha256' &&
    typeof record.salt === 'string' &&
    record.salt.length > 0 &&
    typeof record.iterations === 'number' &&
    Number.isInteger(record.iterations) &&
    record.iterations > 0 &&
    typeof record.hash === 'string' &&
    /^[0-9a-f]{64}$/.test(record.hash)
  );
}

/** Сохранённая запись пароля или null, если её нет либо она повреждена. */
export function readStoredAdminCredential(): StoredAdminCredential | null {
  const read = readRaw(ADMIN_CREDENTIAL_KEY);
  if (!read.ok || read.raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(read.raw);
    return isStoredCredential(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Проверка пароля: сохранённая запись важнее константы из adminCredentials.ts. */
export function verifyAdminPassword(password: string): boolean {
  const stored = readStoredAdminCredential();
  if (stored) {
    return deriveAdminHash(password, stored.salt, stored.iterations) === stored.hash;
  }
  return sha256Hex(password) === ADMIN_PASSWORD_SHA256;
}

/** Смена пароля администратора с проверкой текущего пароля. */
export function changeAdminPassword(
  input: AdminPasswordChangeInput,
): Result<true, AdminPasswordChangeError> {
  if (input.currentPassword.length === 0 || !verifyAdminPassword(input.currentPassword)) {
    return fail({ code: 'invalid_credentials', message: 'Неверный текущий пароль' });
  }
  const fields: Record<string, string> = {};
  if (input.newPassword.length < 8) fields.newPassword = 'Минимум 8 символов';
  if (input.confirmPassword !== input.newPassword) fields.confirmPassword = 'Пароли не совпадают';
  if (Object.keys(fields).length > 0) {
    return fail({ code: 'validation', message: 'Проверьте поля формы', fields });
  }
  try {
    const salt = generateSalt();
    const hash = deriveAdminHash(input.newPassword, salt, ADMIN_HASH_ITERATIONS);
    const record: StoredAdminCredential = {
      algo: 'sha256',
      salt,
      iterations: ADMIN_HASH_ITERATIONS,
      hash,
    };
    const write = writeRaw(ADMIN_CREDENTIAL_KEY, JSON.stringify(record));
    if (!write.ok) {
      return fail({ code: 'storage', message: 'Не удалось сохранить пароль: хранилище недоступно' });
    }
    return ok(true);
  } catch {
    return fail({ code: 'storage', message: 'Не удалось сгенерировать соль для пароля' });
  }
}
