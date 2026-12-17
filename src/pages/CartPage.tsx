import { Link } from 'react-router';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { commitDb, useStore } from '@/app/store';
import { buildCartView, maxQuantityFor, removeFromCart, setCartQuantity } from '@/features/cart/cartService';
import { cartSubtotal } from '@/features/cart/selectors';
import { calculateDeliveryCost } from '@/entities/order/factory';
import { FREE_DELIVERY_THRESHOLD } from '@/entities/order/model';
import { formatPrice } from '@/shared/lib/money';
import { ProductImage } from '@/shared/ui/ProductImage';
import { ButtonLink, EmptyState, Notice, PageTitle } from '@/shared/ui/primitives';

export function CartPage() {
  const { db } = useStore();
  const lines = buildCartView(db);
  const subtotal = cartSubtotal(db);
  const delivery = calculateDeliveryCost('courier', subtotal);
  const hasProblems = lines.some((l) => l.problem !== null);

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-page px-4 py-8 sm:px-6">
        <EmptyState
          title="Корзина пуста"
          action={<ButtonLink to="/catalog">Перейти в каталог</ButtonLink>}
        >
          Добавьте товары из каталога — они сохранятся в этом браузере.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-10">
      <PageTitle>Корзина</PageTitle>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {lines.map((line) => {
            const { item, product } = line;
            const limit = maxQuantityFor(product);
            return (
              <li key={line.key} className="flex gap-4 py-5">
                <Link to={`/product/${product.slug}`} className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-sand sm:h-32 sm:w-28">
                  <div className="aspect-[4/5] h-full">
                    <ProductImage src={product.images[0] ?? 'products/placeholder.jpg'} alt={product.name} sizes="112px" />
                  </div>
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        <Link to={`/product/${product.slug}`} className="hover:text-olive">{product.name}</Link>
                      </p>
                      <p className="text-xs text-muted">Вариант: {line.variantLabel}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Удалить ${product.name} из корзины`}
                      onClick={() => commitDb((d) => removeFromCart(d, item.productId, item.variantId))}
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-sand/60"
                    >
                      <Trash2 aria-hidden="true" size={18} />
                    </button>
                  </div>
                  {line.problem ? <Notice tone="warning">{line.problem}</Notice> : null}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Уменьшить количество"
                        disabled={item.quantity <= 1}
                        onClick={() => commitDb((d) => setCartQuantity(d, item.productId, item.variantId, item.quantity - 1))}
                        className="grid h-11 w-11 place-items-center rounded-full border border-line bg-paper disabled:opacity-40"
                      >
                        <Minus aria-hidden="true" size={16} />
                      </button>
                      <output aria-label="Количество" className="min-w-8 text-center font-medium">{item.quantity}</output>
                      <button
                        type="button"
                        aria-label="Увеличить количество"
                        disabled={item.quantity >= limit}
                        onClick={() => commitDb((d) => setCartQuantity(d, item.productId, item.variantId, item.quantity + 1))}
                        className="grid h-11 w-11 place-items-center rounded-full border border-line bg-paper disabled:opacity-40"
                      >
                        <Plus aria-hidden="true" size={16} />
                      </button>
                    </div>
                    <p className="font-semibold">{formatPrice(line.lineTotal)}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside aria-label="Итого" className="h-fit rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-24">
          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Товары</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div className="flex justify-between">
              <dt className="text-muted">Доставка курьером</dt>
              <dd>{delivery === 0 ? 'Бесплатно' : formatPrice(delivery)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">
            Курьер бесплатно от {formatPrice(FREE_DELIVERY_THRESHOLD)}. Самовывоз бесплатно.
          </p>
          <div className="mt-4 flex justify-between border-t border-line pt-4 text-base font-semibold">
            <span>Итого (без учёта способа доставки)</span>
            <span>{formatPrice(subtotal + delivery)}</span>
          </div>
          <div className="mt-5 flex flex-col gap-3">
            {hasProblems ? (
              <Notice tone="warning">Исправьте строки с проблемами, прежде чем оформлять заказ.</Notice>
            ) : null}
            <ButtonLink to="/checkout" className={hasProblems ? 'pointer-events-none opacity-50' : ''}>
              Оформить заказ
            </ButtonLink>
            <ButtonLink to="/catalog" variant="secondary">Продолжить покупки</ButtonLink>
          </div>
        </aside>
      </div>
    </div>
  );
}


