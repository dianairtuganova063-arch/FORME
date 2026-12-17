/** Результат операции: ошибки — данные, а не исключения. */
export type Result<T, E extends { code: string; message: string } = AppError> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export interface AppError {
  code: string;
  message: string;
}

export const ok = <T>(value: T): { ok: true; value: T } => ({ ok: true, value });
export const fail = <E extends { code: string; message: string }>(error: E): { ok: false; error: E } => ({
  ok: false,
  error,
});
