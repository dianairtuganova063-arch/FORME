export const ADMIN_SESSION_KEY = 'forme:admin-session';
export const ADMIN_SESSION_TIMEOUT_MS = 60 * 60 * 1000;

export interface AdminSession {
  userId: string;
  /** Момент истечения в миллисекундах эпохи. */
  expiresAt: number;
}

export interface AdminSessionCheck {
  active: boolean;
  remainingMs: number;
}

export function createAdminSession(userId: string, now: number): AdminSession {
  return { userId, expiresAt: now + ADMIN_SESSION_TIMEOUT_MS };
}

/** Чистая проверка сессии: активна, только если пользователь совпал и срок не истёк. */
export function checkAdminSession(
  session: AdminSession | null,
  userId: string,
  now: number,
): AdminSessionCheck {
  if (!session || session.userId !== userId) return { active: false, remainingMs: 0 };
  const remainingMs = session.expiresAt - now;
  if (remainingMs <= 0) return { active: false, remainingMs: 0 };
  return { active: true, remainingMs };
}

/** Скользящее продление: новый срок отсчитывается от момента действия. */
export function extendAdminSession(session: AdminSession, now: number): AdminSession {
  return { userId: session.userId, expiresAt: now + ADMIN_SESSION_TIMEOUT_MS };
}

function getSessionStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function parseSession(raw: string | null): AdminSession | null {
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.userId !== 'string' || record.userId.length === 0) return null;
    if (typeof record.expiresAt !== 'number' || !Number.isFinite(record.expiresAt)) return null;
    return { userId: record.userId, expiresAt: record.expiresAt };
  } catch {
    return null;
  }
}

export function readAdminSession(): AdminSession | null {
  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    return parseSession(storage.getItem(ADMIN_SESSION_KEY));
  } catch {
    return null;
  }
}

export function writeAdminSession(session: AdminSession): void {
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    storage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Хранилище недоступно: сессия не сохранится, доступ закроется при следующей проверке.
  }
}

export function clearAdminSession(): void {
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    storage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Удаление не критично: запись истечёт по времени.
  }
}

export function startAdminSession(userId: string, now: number = Date.now()): AdminSession {
  const session = createAdminSession(userId, now);
  writeAdminSession(session);
  return session;
}

/** Продлевает активную сессию при действии пользователя; истёкшую не resurrect-ит. */
export function touchAdminSession(userId: string, now: number = Date.now()): AdminSession | null {
  const session = readAdminSession();
  if (!session) return null;
  if (!checkAdminSession(session, userId, now).active) return null;
  const extended = extendAdminSession(session, now);
  writeAdminSession(extended);
  return extended;
}

export function isAdminSessionActive(userId: string, now: number = Date.now()): boolean {
  return checkAdminSession(readAdminSession(), userId, now).active;
}

export function endAdminSession(): void {
  clearAdminSession();
}
