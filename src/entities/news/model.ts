import { z } from 'zod';

/** Новость магазина. Текст хранится абзацами, чтобы не использовать HTML. */
export const NewsSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  /** Короткое описание для списка. */
  excerpt: z.string().min(1),
  /** Абзацы статьи. */
  body: z.array(z.string().min(1)).min(1),
  /** Путь относительно public/assets/. */
  image: z.string().min(1),
  publishedAt: z.string(),
});
export type NewsItem = z.infer<typeof NewsSchema>;
