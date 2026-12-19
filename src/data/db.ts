import { z } from 'zod';
import { BrandSchema } from '@/entities/brand/model';
import { CategorySchema } from '@/entities/category/model';
import { CartItemSchema } from '@/entities/cart/model';
import { OrderSchema } from '@/entities/order/model';
import { ProductSchema } from '@/entities/product/model';
import { SessionSchema, UserSchema } from '@/entities/user/model';
import { ReviewSchema } from '@/entities/review/model';
import { NewsSchema } from '@/entities/news/model';
import { MailSchema } from '@/entities/mail/model';

/** Версия схемы локального хранилища. При изменении структуры добавить миграцию. */
export const DB_SCHEMA_VERSION = 4;

/** Полное состояние магазина в одном документе: читается и записывается целиком, без частичных обновлений. */
export const DbStateSchema = z.object({
  schemaVersion: z.literal(DB_SCHEMA_VERSION),
  brands: z.array(BrandSchema),
  categories: z.array(CategorySchema),
  products: z.array(ProductSchema),
  users: z.array(UserSchema),
  orders: z.array(OrderSchema),
  reviews: z.array(ReviewSchema),
  cart: z.array(CartItemSchema),
  favorites: z.array(z.string().min(1)),
  /** Последние просмотренные товары (id), новые в начале. */
  recentlyViewed: z.array(z.string().min(1)).max(12),
  /** Товары для сравнения (id), не больше четырёх. */
  compare: z.array(z.string().min(1)).max(4),
  news: z.array(NewsSchema),
  mailbox: z.array(MailSchema),
  session: SessionSchema,
});
export type DbState = z.infer<typeof DbStateSchema>;
