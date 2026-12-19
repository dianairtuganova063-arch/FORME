import type { DbState } from '@/data/db';
import { ReviewSchema, type Review } from '@/entities/review/model';
import { createId } from '@/shared/lib/ids';
import { fail, ok, type Result } from '@/shared/result/result';

export interface ReviewInput {
  rating: number;
  text: string;
  authorName: string;
}

export interface ReviewError {
  code: 'not_found' | 'validation' | 'not_purchased';
  message: string;
  fields?: Record<string, string>;
}

/**
 * Добавляет отзыв покупателя. Отзыв привязан к товару и не может быть пустым.
 * У отзыва покупателя demo = false: он создан в этом браузере, а не взят из начального набора.
 */
export function addReview(
  db: DbState,
  productId: string,
  input: ReviewInput,
  now: Date = new Date(),
): Result<DbState, ReviewError> {
  if (!db.products.some((p) => p.id === productId)) {
    return fail({ code: 'not_found', message: 'Товар не найден' });
  }
  const userId = db.session?.userId;
  if (!userId || !hasDeliveredProduct(db, userId, productId)) {
    return fail({ code: 'not_purchased', message: 'Отзыв можно оставить после получения товара' });
  }
  const fields: Record<string, string> = {};
  const text = input.text.trim();
  const authorName = input.authorName.trim();
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    fields.rating = 'Выберите оценку от 1 до 5';
  }
  if (text.length < 10) fields.text = 'Напишите хотя бы 10 символов';
  if (text.length > 1000) fields.text = 'Не больше 1000 символов';
  if (authorName.length < 2) fields.authorName = 'Укажите имя (от 2 символов)';
  if (Object.keys(fields).length > 0) {
    return fail({ code: 'validation', message: 'Проверьте поля отзыва', fields });
  }

  const review: Review = ReviewSchema.parse({
    id: createId('rev'),
    productId,
    authorName,
    rating: input.rating,
    text,
    createdAt: now.toISOString(),
    demo: false,
  });
  return ok({ ...db, reviews: [review, ...db.reviews] });
}

/** Покупатель получил товар: заказ в статусе «Доставлен» с этим товаром. */
export function hasDeliveredProduct(db: DbState, userId: string, productId: string): boolean {
  return db.orders.some((o) => o.userId === userId && o.status === 'delivered' && o.items.some((i) => i.productId === productId));
}

export function reviewsForProduct(db: DbState, productId: string): Review[] {
  return db.reviews.filter((r) => r.productId === productId);
}
