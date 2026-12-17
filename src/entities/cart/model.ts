import { z } from 'zod';

export const CartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.number().int().positive(),
});
export type CartItem = z.infer<typeof CartItemSchema>;

export const MAX_QUANTITY_PER_LINE = 99;
