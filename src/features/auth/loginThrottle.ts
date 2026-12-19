import { readRaw, removeRaw, writeRaw } from '@/data/storage/localStorageAdapter';

export const LOGIN_THROTTLE_KEY = 'forme:login-throttle';
export const MAX_FAILED_ATTEMPTS = 5;
export const BASE_PAUSE_MS = 30_000;

export interface LoginThrottleState {
  /** Неудачные попытки в текущей серии. */
  failures: number;
  /** Сколько блокировок уже выдано (для удвоения паузы). */
  lockouts: number;
  /** Момент окончания паузы в миллисекундах эпохи; 0 — паузы нет. */
  blockedUntil: number;
}

export interface LoginThrottleStatus {
  blocked: boolean;
  remainingMs: number;
}

export interface LoginThrottleOutcome extends LoginThrottleStatus {
  state: LoginThrottleState;
}

export function initialThrottleState(): LoginThrottleState {
  return { failures: 0, lockouts: 0, blockedUntil: 0 };
}

/** Чистая проверка: активна ли пауза в момент now. */
export function throttleStatus(state: LoginThrottleState, now: number): LoginThrottleStatus {
  const remainingMs = Math.max(0, state.blockedUntil - now);
  return { blocked: remainingMs > 0, remainingMs };
}

/**
 * Чистая обработка неудачной попытки.
 * Пятая подряд попытка включает паузу 30 с; каждая следующая серия удваивает паузу.
 */
export function registerLoginFailure(state: LoginThrottleState, now: number): LoginThrottleOutcome {
  const status = throttleStatus(state, now);
  if (status.blocked) {
    return { state, blocked: true, remainingMs: status.remainingMs };
  }
  const failures = state.failures + 1;
  if (failures >= MAX_FAILED_ATTEMPTS) {
    const lockouts = state.lockouts + 1;
    const pauseMs = BASE_PAUSE_MS * 2 ** Math.min(lockouts - 1, 20);
    return {
      state: { failures: 0, lockouts, blockedUntil: now + pauseMs },
      blocked: true,
      remainingMs: pauseMs,
    };
  }
  return {
    state: { failures, lockouts: state.lockouts, blockedUntil: 0 },
    blocked: false,
    remainingMs: 0,
  };
}

/** Чистый сброс после успешного входа. */
export function registerLoginSuccess(): LoginThrottleOutcome {
  return { state: initialThrottleState(), blocked: false, remainingMs: 0 };
}

function normalizeState(value: unknown): LoginThrottleState {
  if (typeof value !== 'object' || value === null) return initialThrottleState();
  const record = value as Record<string, unknown>;
  const failures =
    typeof record.failures === 'number' &&
    Number.isInteger(record.failures) &&
    record.failures >= 0 &&
    record.failures < MAX_FAILED_ATTEMPTS
      ? record.failures
      : 0;
  const lockouts =
    typeof record.lockouts === 'number' && Number.isInteger(record.lockouts) && record.lockouts >= 0
      ? Math.min(record.lockouts, 30)
      : 0;
  const blockedUntil =
    typeof record.blockedUntil === 'number' && Number.isFinite(record.blockedUntil) && record.blockedUntil >= 0
      ? record.blockedUntil
      : 0;
  return { failures, lockouts, blockedUntil };
}

export function readThrottleState(): LoginThrottleState {
  const read = readRaw(LOGIN_THROTTLE_KEY);
  if (!read.ok || read.raw === null) return initialThrottleState();
  try {
    return normalizeState(JSON.parse(read.raw) as unknown);
  } catch {
    return initialThrottleState();
  }
}

export function writeThrottleState(state: LoginThrottleState): void {
  writeRaw(LOGIN_THROTTLE_KEY, JSON.stringify(state));
}

export function clearThrottleState(): void {
  removeRaw(LOGIN_THROTTLE_KEY);
}
