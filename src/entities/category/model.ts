import { z } from 'zod';

export const CategorySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  /** Путь относительно public/assets/. */
  image: z.string().min(1),
});
export type Category = z.infer<typeof CategorySchema>;
