import { beforeEach, describe, expect, it } from 'vitest';
import {
  ADMIN_SESSION_KEY,
  ADMIN_SESSION_TIMEOUT_MS,
  checkAdminSession,
  clearAdminSession,
  createAdminSession,
  endAdminSession,
  extendAdminSession,
  isAdminSessionActive,
  readAdminSession,
  startAdminSession,
  touchAdminSession,
  writeAdminSession,
} from '@/features/auth/adminSession';

describe('adminSession', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('создаёт сессию на 60 минут и проверяет границу истечения', () => {
    const now = 10_000;
    const session = createAdminSession('user-admin', now);
    expect(session.expiresAt).toBe(now + 60 * 60 * 1000);
    expect(ADMIN_SESSION_TIMEOUT_MS).toBe(3_600_000);
    expect(checkAdminSession(session, 'user-admin', session.expiresAt - 1).active).toBe(true);
    expect(checkAdminSession(session, 'user-admin', session.expiresAt).active).toBe(false);
    expect(checkAdminSession(session, 'user-admin', session.expiresAt + 1).active).toBe(false);
  });

  it('отклоняет пустую сессию и чужого пользователя', () => {
    expect(checkAdminSession(null, 'user-admin', 0).active).toBe(false);
    const session = createAdminSession('user-admin', 0);
    const foreign = checkAdminSession(session, 'user-customer', 100);
    expect(foreign.active).toBe(false);
    expect(foreign.remainingMs).toBe(0);
  });

  it('скользящее продление отсчитывает срок от момента действия', () => {
    const session = createAdminSession('user-admin', 0);
    const extended = extendAdminSession(session, 30 * 60 * 1000);
    expect(extended.expiresAt).toBe(30 * 60 * 1000 + ADMIN_SESSION_TIMEOUT_MS);
    expect(extended.userId).toBe('user-admin');
    expect(session.expiresAt).toBe(ADMIN_SESSION_TIMEOUT_MS);
  });

  it('хранит сессию в sessionStorage под ключом forme:admin-session и продлевает при действии', () => {
    const now = 5000;
    const started = startAdminSession('user-admin', now);
    expect(started.userId).toBe('user-admin');
    expect(sessionStorage.getItem(ADMIN_SESSION_KEY)).not.toBeNull();
    expect(readAdminSession()).toEqual(started);
    expect(isAdminSessionActive('user-admin', now + 1000)).toBe(true);

    const touched = touchAdminSession('user-admin', now + 20 * 60 * 1000);
    expect(touched?.expiresAt).toBe(now + 20 * 60 * 1000 + ADMIN_SESSION_TIMEOUT_MS);
    expect(readAdminSession()?.expiresAt).toBe(now + 20 * 60 * 1000 + ADMIN_SESSION_TIMEOUT_MS);
  });

  it('не продлевает истёкшую или чужую сессию, завершение удаляет запись', () => {
    const started = startAdminSession('user-admin', 0);
    expect(touchAdminSession('user-customer', 100)).toBeNull();
    expect(touchAdminSession('user-admin', started.expiresAt)).toBeNull();
    expect(isAdminSessionActive('user-admin', started.expiresAt)).toBe(false);

    endAdminSession();
    expect(readAdminSession()).toBeNull();
    expect(sessionStorage.getItem(ADMIN_SESSION_KEY)).toBeNull();
  });

  it('повреждённая запись читается как отсутствие сессии', () => {
    sessionStorage.setItem(ADMIN_SESSION_KEY, 'oops');
    expect(readAdminSession()).toBeNull();
    sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ userId: '', expiresAt: 1 }));
    expect(readAdminSession()).toBeNull();
    writeAdminSession({ userId: 'user-admin', expiresAt: 123 });
    expect(readAdminSession()).toEqual({ userId: 'user-admin', expiresAt: 123 });
    clearAdminSession();
    expect(readAdminSession()).toBeNull();
  });
});
