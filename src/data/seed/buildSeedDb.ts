import { z } from 'zod';
import rawProducts from './products.json';
import rawDescriptions from './descriptions.json';
import rawReviews from './reviews.json';
import rawNews from './news.json';
import type { NewsItem } from '@/entities/news/model';
import type { Review } from '@/entities/review/model';

type ProductDescription = { lead: string; fit: string; details: string; care: string };
const DESCRIPTIONS = rawDescriptions as Record<string, ProductDescription>;
import { DB_SCHEMA_VERSION, type DbState } from '@/data/db';
import type { Brand } from '@/entities/brand/model';
import type { Category } from '@/entities/category/model';
import { VARIANTS_BY_KIND, VariantKindSchema, type Product } from '@/entities/product/model';
import type { Order, OrderStatus, StatusHistoryEntry } from '@/entities/order/model';
import type { User } from '@/entities/user/model';
import { buildOrderDraft, createOrderFromDraft } from '@/entities/order/factory';

/** Бренды каталога: их идентификаторы хранятся в товарах и заказах. */
export const SEED_BRANDS: readonly Brand[] = [
  { id: 'brand-northline', slug: 'northline', name: 'Northline', description: 'Бренд беговой одежды и обуви.' },
  { id: 'brand-ridgeway', slug: 'ridgeway', name: 'Ridgeway', description: 'Бренд outdoor-снаряжения.' },
  { id: 'brand-tempo', slug: 'tempo', name: 'Tempo', description: 'Бренд тренировочной экипировки.' },
  { id: 'brand-stride', slug: 'stride', name: 'Stride', description: 'Бренд для дома и зала.' },
  { id: 'brand-kestrel', slug: 'kestrel', name: 'Kestrel', description: 'Бренд туристического снаряжения.' },
  { id: 'brand-aura', slug: 'aura', name: 'Aura', description: 'Бренд восстановления и аксессуаров.' },
  { id: 'brand-pinecrest', slug: 'pinecrest', name: 'Pinecrest', description: 'Бренд повседневной активности.' },
  { id: 'brand-forma', slug: 'forma', name: 'Forma', description: 'Бренд студийных практик.' },
];

export const SEED_CATEGORIES: readonly Category[] = [
  { id: 'cat-footwear', slug: 'footwear', name: 'Спортивная обувь', description: 'Кроссовки и повседневная спортивная обувь.', image: 'categories/footwear.jpg' },
  { id: 'cat-apparel', slug: 'apparel', name: 'Одежда', description: 'Футболки, куртки, леггинсы и комплекты.', image: 'categories/apparel.jpg' },
  { id: 'cat-running', slug: 'running', name: 'Бег', description: 'Снаряжение и аксессуары для бега.', image: 'categories/running.jpg' },
  { id: 'cat-fitness', slug: 'fitness', name: 'Фитнес и силовые', description: 'Инвентарь для зала и домашних тренировок.', image: 'categories/fitness.jpg' },
  { id: 'cat-outdoor', slug: 'outdoor', name: 'Туризм и outdoor', description: 'Рюкзаки, палатки и снаряжение для походов.', image: 'categories/outdoor.jpg' },
  { id: 'cat-accessories', slug: 'accessories', name: 'Аксессуары', description: 'Сумки, бутылки, носки и мелочи для тренировок.', image: 'categories/accessories.jpg' },
  { id: 'cat-recovery', slug: 'recovery', name: 'Восстановление и мобильность', description: 'Роллеры, мячи и средства восстановления.', image: 'categories/recovery.jpg' },
];

const SeedProductSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  brand: z.string().min(1),
  category: z.string().min(1),
  price: z.number().int().positive(),
  variants: VariantKindSchema,
  featured: z.boolean(),
});

const SeedFileSchema = z.array(SeedProductSchema).min(60);

export const SEED_TIMESTAMP_ISO = '2026-01-15T09:00:00.000Z';

/** Дата добавления товара: порядок в seed задаёт «новизну». */
function seedCreatedAt(index: number): string {
  return new Date(Date.UTC(2026, 0, 1) + index * 86400000).toISOString();
}

/** Для детерминированного seed остатки вычисляются по индексу, а не случайно. */
function seedStock(index: number): number {
  if (index % 17 === 16) return 0;
  return 3 + ((index * 13) % 25);
}

function buildSeedProducts(): Product[] {
  const parsed = SeedFileSchema.parse(rawProducts);
  const brandIds = new Set(SEED_BRANDS.map((b) => b.id));
  const categoryById = new Map(SEED_CATEGORIES.map((c) => [c.slug, c] as const));

  return parsed.map((item, index): Product => {
    const brandId = `brand-${item.brand}`;
    const category = categoryById.get(item.category);
    if (!brandIds.has(brandId) || !category) {
      throw new Error(`Seed: неизвестный бренд или категория у товара ${item.slug}`);
    }
    const brand = SEED_BRANDS.find((b) => b.id === brandId);
    return {
      id: `prod-${item.slug}`,
      slug: item.slug,
      name: item.name,
      brandId,
      categoryId: category.id,
      price: item.price,
      description: DESCRIPTIONS[item.slug]?.lead ?? item.name,
      story: DESCRIPTIONS[item.slug] ?? null,
      images: [`products/${item.slug}.jpg`],
      attributes: {
        Категория: category.name,
        Бренд: brand?.name ?? '',
      },
      variants: VARIANTS_BY_KIND[item.variants].map((v) => ({ ...v })),
      stock: seedStock(index),
      isActive: true,
      isFeatured: item.featured,
      createdAt: seedCreatedAt(index),
      updatedAt: seedCreatedAt(index),
    };
  });
}

export const SEED_USERS: readonly User[] = [
  { id: 'user-customer', name: 'Иван Петров', email: 'customer@forme.local', phone: '+7 900 000-00-01', role: 'customer', createdAt: SEED_TIMESTAMP_ISO },
  { id: 'user-admin', name: 'Администратор FORME', email: 'admin@forme.local', phone: '+7 900 000-00-02', role: 'admin', createdAt: SEED_TIMESTAMP_ISO },
];

/** Исходные заказы с разными статусами. Суммы считаются тем же кодом, что и при реальном заказе. */
function buildSeedOrders(products: readonly Product[], brands: readonly Brand[]): Order[] {
  const pick = (slug: string): Product => {
    const product = products.find((p) => p.slug === slug);
    if (!product) throw new Error(`Seed: нет товара ${slug}`);
    return product;
  };
  const plans: Array<{
    number: string;
    userId: string | null;
    name: string;
    phone: string;
    email: string;
    delivery: 'courier' | 'pickup';
    items: Array<{ slug: string; variantIndex: number; quantity: number }>;
    statuses: OrderStatus[];
    day: number;
  }> = [
    { number: 'FM-20260110-0001', userId: 'user-customer', name: 'Иван Петров', phone: '+7 900 000-00-01', email: 'customer@forme.local', delivery: 'courier', items: [{ slug: 'northline-pulse-runner', variantIndex: 2, quantity: 1 }, { slug: 'tempo-run-belt', variantIndex: 0, quantity: 1 }], statuses: ['new', 'awaiting_payment', 'paid', 'processing', 'shipped', 'delivered'], day: 10 },
    { number: 'FM-20260112-0002', userId: null, name: 'Мария Иванова', phone: '+7 900 000-00-03', email: 'guest@example.test', delivery: 'pickup', items: [{ slug: 'forma-yoga-mat-pro', variantIndex: 0, quantity: 1 }], statuses: ['new', 'awaiting_payment', 'paid'], day: 12 },
    { number: 'FM-20260114-0003', userId: 'user-customer', name: 'Иван Петров', phone: '+7 900 000-00-01', email: 'customer@forme.local', delivery: 'courier', items: [{ slug: 'kestrel-outdoor-backpack-30', variantIndex: 0, quantity: 1 }], statuses: ['new', 'awaiting_payment'], day: 14 },
  ];

  return plans.map((plan): Order => {
    const lines = plan.items.map((item) => {
      const product = pick(item.slug);
      const variant = product.variants[item.variantIndex] ?? product.variants[0];
      if (!variant) throw new Error(`Seed: нет вариантов у ${item.slug}`);
      return { product, variantId: variant.id, quantity: item.quantity };
    });
    const draft = buildOrderDraft(lines, plan.delivery, brands);
    const history: StatusHistoryEntry[] = plan.statuses.map((status, i) => ({
      status,
      at: new Date(Date.UTC(2026, 0, plan.day, 9 + i)).toISOString(),
    }));
    const last = history[history.length - 1];
    return createOrderFromDraft(draft, {
      id: `order-${plan.number}`,
      orderNumber: plan.number,
      userId: plan.userId,
      customerName: plan.name,
      customerPhone: plan.phone,
      customerEmail: plan.email,
      comment: '',
      deliveryAddress: plan.delivery === 'courier' ? 'г. Москва, ул. Лесная, 10, кв. 5' : 'г. Москва, ул. Примерная, 1',
      status: last?.status ?? 'new',
      createdAt: history[0]?.at ?? SEED_TIMESTAMP_ISO,
      statusHistory: history,
    });
  });
}

/** Учебные отзывы из reviews.json: используются при первом запуске и при обновлении seed. */
function buildSeedReviews(): Review[] {
  const data = rawReviews as Record<string, Review[]>;
  return Object.values(data).flat();
}

/** Новости из news.json. Копируем объекты, чтобы изменения в хранилище не затрагивали исходный массив. */
export function buildSeedNews(): NewsItem[] {
  return (rawNews as NewsItem[]).map((n) => ({ ...n }));
}

/** Полный seed первого запуска. Не зависит от компонентов интерфейса. */
export function buildSeedDb(): DbState {
  const products = buildSeedProducts();
  return {
    schemaVersion: DB_SCHEMA_VERSION,
    brands: SEED_BRANDS.map((b) => ({ ...b })),
    categories: SEED_CATEGORIES.map((c) => ({ ...c })),
    products,
    users: SEED_USERS.map((u) => ({ ...u })),
    orders: buildSeedOrders(products, SEED_BRANDS),
    reviews: buildSeedReviews(),
    cart: [],
    favorites: [],
    recentlyViewed: [],
    compare: [],
    news: buildSeedNews(),
    mailbox: [],
    session: null,
  };
}






