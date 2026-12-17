import { z } from 'zod';

/**
 * Отзыв покупателя. Поле demo = true означает учебный отзыв из демонстрационных данных:
 * он не принадлежит реальному человеку и помечается в интерфейсе.
 */
export const ReviewSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  authorName: z.string().min(1).max(60),
  rating: z.number().int().min(1).max(5),
  text: z.string().min(10).max(1000),
  createdAt: z.string(),
  demo: z.boolean(),
});
export type Review = z.infer<typeof ReviewSchema>;

/** Средний рейтинг с одним знаком после запятой. Считается из отзывов, не хранится. */
export function averageRating(reviews: readonly Review[]): number | null {
  if (reviews.length === 0) return null;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return Math.round((sum / reviews.length) * 10) / 10;
}
