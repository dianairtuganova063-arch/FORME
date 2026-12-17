import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Minus, Plus, ShoppingBag, Truck } from 'lucide-react';
import { useStore, commitDb, updateDb } from '@/app/store';
import { addToCart, maxQuantityFor } from '@/features/cart/cartService';
import { ProductCard } from '@/entities/product/ProductCard';
import { ProductImage } from '@/shared/ui/ProductImage';
import { Button, EmptyState, Notice } from '@/shared/ui/primitives';
import { ProductReviews } from '@/features/reviews/Reviews';
import { rememberViewed, recentProducts } from '@/features/recent/recentService';
import { isInCompare, toggleCompare } from '@/features/compare/compareService';
import { GitCompareArrows } from 'lucide-react';
import { useEffect } from 'react';
import { formatPrice } from '@/shared/lib/money';
import { isProductAvailable } from '@/entities/product/model';
import { COURIER_DELIVERY_COST, FREE_DELIVERY_THRESHOLD } from '@/entities/order/model';

export function ProductPage() {
  const { slug } = useParams();
  const { db } = useStore();
  const product = db.products.find((p) => p.slug === slug && p.isActive);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const productSlug = product?.slug;
  useEffect(() => {
    if (productSlug) updateDb((d) => rememberViewed(d, db.products.find((p) => p.slug === productSlug)?.id ?? ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productSlug]);

  if (!product) {
    return (
      <EmptyState title="Товар не найден" action={<Link to="/catalog" className="text-olive underline">Вернуться в каталог</Link>}>
        Возможно, товар снят с продажи.
      </EmptyState>
    );
  }

  const brand = db.brands.find((b) => b.id === product.brandId);
  const category = db.categories.find((c) => c.id === product.categoryId);
  const selectedVariant = variantId ?? product.variants[0]?.id ?? null;
  const available = isProductAvailable(product);
  const limit = maxQuantityFor(product);
  const safeQuantity = Math.min(quantity, Math.max(1, limit));
  const similar = db.products
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id && p.isActive)
    .slice(0, 4);
  const brandById = new Map(db.brands.map((b) => [b.id, b]));
  const freeDelivery = product.price >= FREE_DELIVERY_THRESHOLD;
  const inCompare = isInCompare(db, product.id);
  const viewed = recentProducts(db, product.id).slice(0, 4);

  const onAdd = () => {
    if (!selectedVariant) return;
    const result = commitDb((current) => addToCart(current, product.id, selectedVariant, safeQuantity));
    setMessage(
      result.ok
        ? { tone: 'success', text: 'Товар добавлен в корзину' }
        : { tone: 'error', text: result.error.message },
    );
  };

  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="Хлебные крошки" className="mb-6 text-sm text-muted">
        <ol className="flex flex-wrap gap-2">
          <li><Link to="/catalog" className="hover:text-olive">Каталог</Link></li>
          {category ? (
            <li>/ <Link to={`/catalog?category=${category.id}`} className="hover:text-olive">{category.name}</Link></li>
          ) : null}
          <li aria-current="page">/ {product.name}</li>
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="overflow-hidden rounded-[var(--radius-card)] bg-sand">
          <div className="aspect-[4/5] lg:aspect-[4/4.6]">
            <ProductImage
              src={product.images[0] ?? 'products/placeholder.jpg'}
              alt={`${product.name}${brand ? `, ${brand.name}` : ''}`}
              priority
              sizes="(min-width: 1024px) 560px, 100vw"
            />
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted">{brand?.name}</p>
            <h1 className="font-display text-4xl leading-[1.05] sm:text-5xl">{product.name}</h1>
            <p className="text-2xl font-semibold">{formatPrice(product.price)}</p>
            <p className="text-sm">
              {available ? (
                <span className="text-success">В наличии: {product.stock} шт.</span>
              ) : (
                <span className="text-danger">Нет в наличии</span>
              )}
            </p>
          </div>

          <p className="text-lg leading-relaxed text-ink/85">{product.story?.lead ?? product.description}</p>

          {product.story ? (
            <dl className="grid gap-5 border-y border-line py-6 text-[15px] leading-relaxed sm:grid-cols-3 sm:gap-6">
              <div><dt className="font-semibold">Для кого</dt><dd className="mt-1 text-muted">{product.story.fit}</dd></div>
              <div><dt className="font-semibold">Конструкция</dt><dd className="mt-1 text-muted">{product.story.details}</dd></div>
              <div><dt className="font-semibold">Уход</dt><dd className="mt-1 text-muted">{product.story.care}</dd></div>
            </dl>
          ) : null}

          {available ? (
            <div className="flex flex-col gap-6 rounded-[var(--radius-card)] border border-line bg-surface p-6">
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-medium">Вариант</legend>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => {
                    const checked = v.id === selectedVariant;
                    return (
                      <label
                        key={v.id}
                        className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border px-4 text-sm ${checked ? 'border-ink bg-ink text-white' : 'border-line bg-paper hover:border-ink'}`}
                      >
                        <input
                          type="radio"
                          name="variant"
                          value={v.id}
                          checked={checked}
                          onChange={() => setVariantId(v.id)}
                          className="sr-only"
                        />
                        {v.label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Количество</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Уменьшить количество"
                    onClick={() => setQuantity(Math.max(1, safeQuantity - 1))}
                    disabled={safeQuantity <= 1}
                    className="grid h-11 w-11 place-items-center rounded-full border border-line bg-paper disabled:opacity-40"
                  >
                    <Minus aria-hidden="true" size={18} />
                  </button>
                  <output aria-live="polite" className="min-w-8 text-center text-base font-medium">{safeQuantity}</output>
                  <button
                    type="button"
                    aria-label="Увеличить количество"
                    onClick={() => setQuantity(Math.min(limit, safeQuantity + 1))}
                    disabled={safeQuantity >= limit}
                    className="grid h-11 w-11 place-items-center rounded-full border border-line bg-paper disabled:opacity-40"
                  >
                    <Plus aria-hidden="true" size={18} />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button onClick={onAdd} className="w-full sm:flex-1">
                  <ShoppingBag aria-hidden="true" size={18} />
                  Добавить в корзину
                </Button>
                <Button variant="secondary" className="w-full sm:w-auto" aria-pressed={inCompare} onClick={() => {
                  const r = commitDb((d) => toggleCompare(d, product.id));
                  setMessage(r.ok ? { tone: 'success', text: inCompare ? 'Убран из сравнения' : 'Добавлен в сравнение' } : { tone: 'error', text: r.error.message });
                }}>
                  <GitCompareArrows aria-hidden="true" size={18} />
                  {inCompare ? 'В сравнении' : 'Сравнить'}
                </Button>
              </div>

              {message ? <Notice tone={message.tone === 'success' ? 'success' : 'error'}>{message.text}</Notice> : null}
            </div>
          ) : (
            <Notice tone="warning">Товар временно недоступен. Загляните позже или выберите похожий.</Notice>
          )}

          <div className="flex gap-3 text-sm text-muted">
            <Truck aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
            <p>
              Курьер — {formatPrice(COURIER_DELIVERY_COST)}, бесплатно от {formatPrice(FREE_DELIVERY_THRESHOLD)}.
              {freeDelivery ? ' Для этого товара доставка курьером бесплатна.' : ''} Самовывоз бесплатно.
            </p>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-line pt-5 text-sm">
            {Object.entries(product.attributes).map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-muted">{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <ProductReviews productId={product.id} />

      {viewed.length > 0 ? (
        <section className="mt-16" aria-labelledby="viewed-title">
          <h2 id="viewed-title" className="mb-6 font-display text-2xl">Вы смотрели</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4">
            {viewed.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} brand={brandById.get(p.brandId)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {similar.length > 0 ? (
        <section className="mt-16" aria-labelledby="similar-title">
          <h2 id="similar-title" className="mb-6 font-display text-2xl">Похожие товары</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4">
            {similar.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} brand={brandById.get(p.brandId)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}





