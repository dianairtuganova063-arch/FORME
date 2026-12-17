import type { DbState } from '@/data/db';
import { sha256Hex } from '@/shared/lib/sha256';
import { createId } from '@/shared/lib/ids';
import { fail, ok, type Result } from '@/shared/result/result';
import type { User } from '@/entities/user/model';
import { ADMIN_PASSWORD_SHA256 } from '@/features/auth/adminCredentials';

export type AuthError =
  | { code: 'not_authenticated'; message: string }
  | { code: 'forbidden'; message: string }
  | { code: 'invalid_credentials'; message: string }
  | { code: 'validation'; message: string; fields?: Record<string, string> }
  | { code: 'email_taken'; message: string };

export function currentUser(db: DbState): User | null {
  if (!db.session) return null;
  return db.users.find((u) => u.id === db.session?.userId) ?? null;
}

/** Проверка роли администратора. Это ограничение интерфейса, а не серверная защита. */
export function requireAdmin(db: DbState): Result<User, AuthError> {
  const user = currentUser(db);
  if (!user) return fail({ code: 'not_authenticated', message: 'Войдите в систему' });
  if (user.role !== 'admin') return fail({ code: 'forbidden', message: 'Доступ только для администратора' });
  return ok(user);
}

export function loginAsCustomer(db: DbState): DbState {
  const customer = db.users.find((u) => u.role === 'customer');
  return customer ? { ...db, session: { userId: customer.id } } : db;
}

/**
 * Вход администратора по паролю. Пароль не хранится: сравнивается SHA-256 хеш.
 * Пароль передаётся демонстратору отдельно и не выводится в интерфейсе.
 */
export function loginAsAdmin(db: DbState, password: string): Result<DbState, AuthError> {
  if (password.length === 0) return fail({ code: 'invalid_credentials', message: 'Введите пароль' });
  const admin = db.users.find((u) => u.role === 'admin');
  if (!admin || sha256Hex(password) !== ADMIN_PASSWORD_SHA256) {
    return fail({ code: 'invalid_credentials', message: 'Неверный пароль администратора' });
  }
  return ok({ ...db, session: { userId: admin.id } });
}

export function logout(db: DbState): DbState {
  return { ...db, session: null };
}

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
}

/** Регистрация локального покупателя. Пароль не запрашивается: демо-вход без секретов. */
export function registerCustomer(
  db: DbState,
  input: RegisterInput,
  now: Date = new Date(),
): Result<DbState, AuthError> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const fields: Record<string, string> = {};
  if (name.length < 2) fields.name = 'Укажите имя (от 2 символов)';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = 'Введите корректный email';
  if (!/^\+?[0-9\s()-]{10,20}$/.test(phone)) fields.phone = 'Введите телефон, например +7 900 000-00-00';
  if (Object.keys(fields).length > 0) {
    return fail({ code: 'validation', message: 'Проверьте поля формы', fields });
  }
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return fail({ code: 'email_taken', message: 'Пользователь с таким email уже есть. Войдите в аккаунт.' });
  }
  const user: User = {
    id: createId('user'),
    name,
    email,
    phone,
    role: 'customer',
    createdAt: now.toISOString(),
  };
  return ok({ ...db, users: [...db.users, user], session: { userId: user.id } });
}
