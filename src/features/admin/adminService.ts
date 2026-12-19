import type { DbState } from '@/data/db';
import { VARIANTS_BY_KIND, VariantKindSchema, type Product, type VariantKind } from '@/entities/product/model';
import { fail, ok, type Result } from '@/shared/result/result';
import { requireAdmin, type AuthError } from '@/features/auth/authService';
import { createId } from '@/shared/lib/ids';

export type AdminError =
  | AuthError
  | { code: 'validation' | 'not_found' | 'in_use'; message: string; fields?: Record<string, string> };

export interface ProductDraft {
  name: string;
  brandId: string;
  categoryId: string;
  price: string;
  stock: string;
  description: string;
  isActive: boolean;
  variantKind: VariantKind;
  /** Ссылка на фото: asset-путь или upload:<id>. null — фото категории по умолчанию. */
  imageRef: string | null;
}

const NOW_ISO = (now: Date) => now.toISOString();

/** Переводит русское название в латинский slug; уникальность обеспечивает вызывающий код. */
function slugify(name: string): string {
  const translit: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
    н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
    ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  };
  return name
    .toLowerCase()
    .split('')
    .map((ch) => translit[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'product';
}

/** Проверка и сохранение товара. Все данные проверяются до изменения состояния. */
export function upsertProduct(
  db: DbState,
  draft: ProductDraft,
  productId: string | null,
  now: Date = new Date(),
): Result<DbState, AdminError> {
  const admin = requireAdmin(db);
  if (!admin.ok) return admin;

  const fields: Record<string, string> = {};
  const name = draft.name.trim();
  if (name.length < 2) fields.name = 'Укажите название (от 2 символов)';
  if (!db.brands.some((b) => b.id === draft.brandId)) fields.brandId = 'Выберите бренд';
  if (!db.categories.some((c) => c.id === draft.categoryId)) fields.categoryId = 'Выберите категорию';
  const price = Number(draft.price);
  if (!Number.isInteger(price) || price <= 0) fields.price = 'Цена — целое число рублей больше нуля';
  const stock = Number(draft.stock);
  if (!Number.isInteger(stock) || stock < 0) fields.stock = 'Остаток — целое неотрицательное число';
  if (!VariantKindSchema.safeParse(draft.variantKind).success) fields.variantKind = 'Неизвестный набор вариантов';
  if (Object.keys(fields).length > 0) return fail({ code: 'validation', message: 'Проверьте поля формы', fields });

  const at = NOW_ISO(now);
  if (productId) {
    const existing = db.products.find((p) => p.id === productId);
    if (!existing) return fail({ code: 'not_found', message: 'Товар не найден' });
    const updated: Product = {
      ...existing,
      name,
      brandId: draft.brandId,
      categoryId: draft.categoryId,
      price,
      stock,
      description: draft.description.trim(),
      isActive: draft.isActive,
      variants: VARIANTS_BY_KIND[draft.variantKind].map((v) => ({ ...v })),
      images: draft.imageRef ? [draft.imageRef] : existing.images,
      updatedAt: at,
    };
    return ok({ ...db, products: db.products.map((p) => (p.id === productId ? updated : p)) });
  }

  const slugBase = slugify(name);
  let slug = slugBase;
  for (let i = 2; db.products.some((p) => p.slug === slug); i += 1) slug = `${slugBase}-${i}`;

  const product: Product = {
    id: createId('prod'),
    slug,
    name,
    brandId: draft.brandId,
    categoryId: draft.categoryId,
    price,
    description: draft.description.trim(),
    // Фото для новых товаров: общее изображение категории, пока не загружено собственное.
    images: [draft.imageRef ?? `categories/${db.categories.find((c) => c.id === draft.categoryId)?.slug ?? 'footwear'}.jpg`],
    attributes: {},
    variants: VARIANTS_BY_KIND[draft.variantKind].map((v) => ({ ...v })),
    stock,
    isActive: draft.isActive,
    isFeatured: false,
    createdAt: at,
    updatedAt: at,
  };
  return ok({ ...db, products: [product, ...db.products] });
}

/** Удаление товара. Заказы сохраняют свои снимки, поэтому история не ломается. */
export function deleteProduct(db: DbState, productId: string): Result<DbState, AdminError> {
  const admin = requireAdmin(db);
  if (!admin.ok) return admin;
  if (!db.products.some((p) => p.id === productId)) return fail({ code: 'not_found', message: 'Товар не найден' });
  return ok({ ...db, products: db.products.filter((p) => p.id !== productId), cart: db.cart.filter((i) => i.productId !== productId) });
}

export interface CategoryDraft {
  name: string;
  description: string;
}

/** Категории: создание и переименование. */
export function upsertCategory(
  db: DbState,
  draft: CategoryDraft,
  categoryId: string | null,
): Result<DbState, AdminError> {
  const admin = requireAdmin(db);
  if (!admin.ok) return admin;
  const name = draft.name.trim();
  if (name.length < 2) return fail({ code: 'validation', message: 'Укажите название категории', fields: { name: 'От 2 символов' } });
  if (categoryId) {
    const existing = db.categories.find((c) => c.id === categoryId);
    if (!existing) return fail({ code: 'not_found', message: 'Категория не найдена' });
    return ok({
      ...db,
      categories: db.categories.map((c) => (c.id === categoryId ? { ...c, name, description: draft.description.trim() } : c)),
    });
  }
  const slugBase = slugify(name);
  let slug = slugBase;
  for (let i = 2; db.categories.some((c) => c.slug === slug); i += 1) slug = `${slugBase}-${i}`;
  return ok({
    ...db,
    categories: [
      ...db.categories,
      { id: createId('cat'), slug, name, description: draft.description.trim(), image: 'categories/footwear.jpg' },
    ],
  });
}

/**
 * Удаление категории запрещено, пока на неё ссылаются товары.
 * Нужно сначала переназначить товары — так каталог не остаётся с висячими ссылками.
 */
export function deleteCategory(db: DbState, categoryId: string, moveToCategoryId: string | null): Result<DbState, AdminError> {
  const admin = requireAdmin(db);
  if (!admin.ok) return admin;
  const usedBy = db.products.filter((p) => p.categoryId === categoryId);
  if (usedBy.length > 0) {
    if (!moveToCategoryId || moveToCategoryId === categoryId) {
      return fail({
        code: 'in_use',
        message: `В категории ${usedBy.length} товаров. Выберите категорию, куда их перенести.`,
      });
    }
    if (!db.categories.some((c) => c.id === moveToCategoryId)) {
      return fail({ code: 'not_found', message: 'Категория для переноса не найдена' });
    }
  }
  return ok({
    ...db,
    categories: db.categories.filter((c) => c.id !== categoryId),
    products: db.products.map((p) => (p.categoryId === categoryId && moveToCategoryId ? { ...p, categoryId: moveToCategoryId } : p)),
  });
}


