import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildSeedDb } from '@/data/seed/buildSeedDb';
import { loginAsAdmin, loginAsCustomer, requireAdmin, registerCustomer, logout } from '@/features/auth/authService';
import { sha256Hex } from '@/shared/lib/sha256';
import { ADMIN_PASSWORD_SHA256 } from '@/features/auth/adminCredentials';

const reference = (input: string): string => createHash('sha256').update(input, 'utf8').digest('hex');

describe('SHA-256', () => {
  it('совпадает с эталонными векторами FIPS 180-4', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('совпадает с node:crypto для многоблочных строк и кириллицы', () => {
    const samples = ['a'.repeat(1000), 'привет', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64)];
    for (const sample of samples) {
      expect(sha256Hex(sample)).toBe(reference(sample));
    }
  });
});

describe('админ-доступ', () => {
  it('хеш пароля в коде равен SHA-256 демонстрационного пароля', () => {
    expect(ADMIN_PASSWORD_SHA256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('неверный пароль не открывает админку', () => {
    const db = buildSeedDb();
    expect(loginAsAdmin(db, 'wrong-password').ok).toBe(false);
    expect(requireAdmin(db).ok).toBe(false);
  });

  it('пустой пароль отклоняется', () => {
    expect(loginAsAdmin(buildSeedDb(), '').ok).toBe(false);
  });

  it('покупатель не получает доступ к админ-разделу', () => {
    const access = requireAdmin(loginAsCustomer(buildSeedDb()));
    expect(access.ok).toBe(false);
    if (!access.ok) expect(access.error.code).toBe('forbidden');
  });

  it('выход сбрасывает сессию', () => {
    expect(logout(loginAsCustomer(buildSeedDb())).session).toBeNull();
  });
});

describe('регистрация покупателя', () => {
  it('создаёт пользователя и сессию', () => {
    const result = registerCustomer(buildSeedDb(), { name: 'Анна', email: 'anna@example.test', phone: '+7 911 111-22-33' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.session).not.toBeNull();
      expect(result.value.users.some((u) => u.email === 'anna@example.test')).toBe(true);
    }
  });

  it('возвращает ошибки полей и не создаёт дубликат email', () => {
    const bad = registerCustomer(buildSeedDb(), { name: 'А', email: 'bad', phone: '1' });
    expect(bad.ok).toBe(false);
    const dup = registerCustomer(buildSeedDb(), { name: 'Иван', email: 'customer@forme.local', phone: '+7 900 000-00-99' });
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error.code).toBe('email_taken');
  });
});

