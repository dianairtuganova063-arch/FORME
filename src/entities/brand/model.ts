import { z } from 'zod';

export const BrandSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
});
export type Brand = z.infer<typeof BrandSchema>;
