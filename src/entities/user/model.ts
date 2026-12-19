import { z } from 'zod';

/** Пароли покупателей не хранятся: вход выполняется через заранее подготовленные профили. */
export const RoleSchema = z.enum(['customer', 'admin']);
export type Role = z.infer<typeof RoleSchema>;

export const UserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().min(1),
  phone: z.string(),
  role: RoleSchema,
  createdAt: z.string(),
});
export type User = z.infer<typeof UserSchema>;

/** Текущая сессия в локальном хранилище. null — гость. */
export const SessionSchema = z.object({ userId: z.string().min(1) }).nullable();
export type Session = z.infer<typeof SessionSchema>;
