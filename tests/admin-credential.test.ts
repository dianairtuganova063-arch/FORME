import { beforeEach, describe, expect, it } from 'vitest';
import { buildSeedDb } from '@/data/seed/buildSeedDb';
import {
  ADMIN_CREDENTIAL_KEY,
  ADMIN_HASH_ITERATIONS,
  changeAdminPassword,
  deriveAdminHash,
  readStoredAdminCredential,
  verifyAdminPassword,
} from '@/features/auth/adminCredential';
import { loginAsAdmin } from '@/features/auth/authService';

describe('adminCredential', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('без сохранённой записи использует ADMIN_PASSWORD_SHA256 из adminCredentials', () => {
    expect(verifyAdminPassword('definitely-wrong-password')).toBe(false);
    expect(readStoredAdminCredential()).toBeNull();
  });

  it('отклоняет неверный текущий пароль и короткий новый пароль', () => {
    localStorage.setItem(
      ADMIN_CREDENTIAL_KEY,
      JSON.stringify({
        algo: 'sha256',
        salt: 'testsalt',
        iterations: 2,
        hash: deriveAdminHash('old-pass-123', 'testsalt', 2),
      }),
    );
    expect(verifyAdminPassword('old-pass-123')).toBe(true);

    const wrongCurrent = changeAdminPassword({
      currentPassword: 'wrong',
      newPassword: 'new-pass-123',
      confirmPassword: 'new-pass-123',
    });
    expect(wrongCurrent.ok).toBe(false);
    if (!wrongCurrent.ok) expect(wrongCurrent.error.code).toBe('invalid_credentials');

    const shortNew = changeAdminPassword({
      currentPassword: 'old-pass-123',
      newPassword: 'short',
      confirmPassword: 'short',
    });
    expect(shortNew.ok).toBe(false);
    if (!shortNew.ok && shortNew.error.code === 'validation') {
      expect(shortNew.error.fields?.newPassword).toBeTruthy();
    }
  });

  it('сохраняет запись {algo, salt, iterations: 20000, hash} и пускает по ней в админку', () => {
    localStorage.setItem(
      ADMIN_CREDENTIAL_KEY,
      JSON.stringify({
        algo: 'sha256',
        salt: 'testsalt',
        iterations: 1,
        hash: deriveAdminHash('old-pass-123', 'testsalt', 1),
      }),
    );
    const changed = changeAdminPassword({
      currentPassword: 'old-pass-123',
      newPassword: 'new-pass-123',
      confirmPassword: 'new-pass-123',
    });
    expect(changed.ok).toBe(true);

    const stored = readStoredAdminCredential();
    expect(stored).not.toBeNull();
    if (stored) {
      expect(stored.algo).toBe('sha256');
      expect(stored.iterations).toBe(ADMIN_HASH_ITERATIONS);
      expect(stored.salt).toMatch(/^[0-9a-f]{32}$/);
      expect(stored.hash).toMatch(/^[0-9a-f]{64}$/);
    }
    expect(verifyAdminPassword('old-pass-123')).toBe(false);
    expect(verifyAdminPassword('new-pass-123')).toBe(true);
    expect(loginAsAdmin(buildSeedDb(), 'new-pass-123').ok).toBe(true);
    expect(loginAsAdmin(buildSeedDb(), 'old-pass-123').ok).toBe(false);
  });
});
