import { z } from 'zod';

/** Тип набора вариантов: обувь (EU), одежда (XS–XL), три размера, без размера. */
export const VariantKindSchema = z.enum(['shoe', 'apparel', 'size3', 'one']);
export type VariantKind = z.infer<typeof VariantKindSchema>;

export const ProductVariantSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
});
export type ProductVariant = z.infer<typeof ProductVariantSchema>;

export const ProductSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  brandId: z.string().min(1),
  categoryId: z.string().min(1),
  /** Цена в рублях, целое число. Float в расчётах не используется. */
  price: z.number().int().nonnegative(),
  description: z.string(),
  /** Структурированное описание: для кого, конструкция, уход. Может отсутствовать у старых данных. */
  story: z
    .object({ lead: z.string(), fit: z.string(), details: z.string(), care: z.string() })
    .nullable()
    .optional(),
  /** Пути относительно public/assets/, например "categories/footwear.jpg". */
  images: z.array(z.string().min(1)),
  attributes: z.record(z.string(), z.string()),
  variants: z.array(ProductVariantSchema).min(1),
  stock: z.number().int().nonnegative(),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Product = z.infer<typeof ProductSchema>;

const sizeVariants = (labels: readonly string[], idPrefix: string): ProductVariant[] =>
  labels.map((label) => ({ id: `${idPrefix}-${label.toLowerCase()}`, label }));

/** Готовые наборы вариантов. Идентификаторы стабильны и попадают в заказы. */
export const VARIANTS_BY_KIND: Readonly<Record<VariantKind, readonly ProductVariant[]>> = {
  shoe: [39, 40, 41, 42, 43, 44, 45].map((n) => ({ id: `eu-${n}`, label: `EU ${n}` })),
  apparel: sizeVariants(['XS', 'S', 'M', 'L', 'XL'], 'size'),
  size3: sizeVariants(['S', 'M', 'L'], 'size'),
  one: [{ id: 'one-size', label: 'Один размер' }],
};

export function findVariant(product: Product, variantId: string): ProductVariant | undefined {
  return product.variants.find((v) => v.id === variantId);
}

export function isProductAvailable(product: Product): boolean {
  return product.isActive && product.stock > 0;
}



