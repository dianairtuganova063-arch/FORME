import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { commitWithResult, useStore } from '@/app/store';
import { placeOrder, type CheckoutError } from '@/features/checkout/checkoutService';
import { TextTitleCaptchaGate } from '@/features/captcha/CaptchaGate';
import { buildCartView } from '@/features/cart/cartService';
import { cartSubtotal } from '@/features/cart/selectors';
import { calculateDeliveryCost } from '@/entities/order/factory';
import { DELIVERY_LABELS, PICKUP_ADDRESS, type DeliveryMethod } from '@/entities/order/model';
import { formatPrice } from '@/shared/lib/money';
import { Button, ButtonLink, EmptyState, Notice, PageTitle, SelectField, TextArea, TextField } from '@/shared/ui/primitives';
import { formText } from '@/shared/lib/formData';

export function CheckoutPage() {
  const { db } = useStore();
  const navigate = useNavigate();
  const lines = buildCartView(db);
  const subtotal = cartSubtotal(db);
  const user = db.users.find((u) => u.id === db.session?.userId);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [captchaOk, setCaptchaOk] = useState(false);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [delivery, setDelivery] = useState<DeliveryMethod>('courier');
  const submittingRef = useRef(false);

  if (lines.length === 0) {
    return (
      <EmptyState title="Корзина пуста" action={<ButtonLink to="/catalog">В каталог</ButtonLink>}>
        Нечего оформлять. Добавьте товары из каталога.
      </EmptyState>
    );
  }

  const deliveryCost = calculateDeliveryCost(delivery, subtotal);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Защита от двойного нажатия: ref блокирует повтор до завершения операции.
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setServerError(null);

    const form = new FormData(event.currentTarget);
    const input = {
      name: formText(form, 'name'),
      phone: formText(form, 'phone'),
      email: formText(form, 'email'),
      deliveryMethod: formText(form, 'deliveryMethod', 'courier'),
      address: formText(form, 'address'),
      comment: formText(form, 'comment'),
      captchaPassed: captchaOk,
    };

    const result = commitWithResult((current) => placeOrder(current, input));
    submittingRef.current = false;
    setSubmitting(false);

    if (!result.ok) {
      const error: CheckoutError = result.error;
      setFieldErrors(error.fields ?? {});
      setServerError(error.message);
      return;
    }
    setFieldErrors({});
    setCaptchaOk(false);
    setCaptchaReset((n) => n + 1);
    void navigate(`/profile/orders/${result.value.order.id}?new=1`);
  };

  const sub = (key: string) => fieldErrors[key];

  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-10">
      <PageTitle lead="Заказ сохраняется в личном кабинете. Оплата — на следующем шаге.">
        Оформление заказа
      </PageTitle>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6" aria-labelledby="checkout-form-title">
          <h2 id="checkout-form-title" className="sr-only">Данные для заказа</h2>

          <fieldset className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
            <legend className="px-1 font-display text-lg">Контакты</legend>
            <TextField
              label="Имя и фамилия"
              name="name"
              autoComplete="name"
              defaultValue={user?.name ?? ''}
              error={sub('name')}
              required
            />
            <TextField
              label="Телефон"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              defaultValue={user?.phone ?? ''}
              placeholder="+7 900 000-00-00"
              error={sub('phone')}
              required
            />
            <TextField
              label="Email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              defaultValue={user?.email ?? ''}
              error={sub('email')}
              required
            />
          </fieldset>

          <fieldset className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
            <legend className="px-1 font-display text-lg">Доставка</legend>
            <div className="flex flex-col gap-2" role="radiogroup" aria-label="Способ доставки">
              {(Object.keys(DELIVERY_LABELS) as DeliveryMethod[]).map((method) => (
                <label key={method} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-line bg-paper px-4 text-sm has-[:checked]:border-ink">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value={method}
                    checked={delivery === method}
                    onChange={() => setDelivery(method)}
                    className="h-5 w-5 accent-olive"
                  />
                  {DELIVERY_LABELS[method]}
                </label>
              ))}
            </div>
            {delivery === 'courier' ? (
              <TextField
                label="Адрес доставки"
                name="address"
                autoComplete="street-address"
                placeholder="Город, улица, дом, квартира"
                error={sub('address')}
              />
            ) : (
              <Notice>{PICKUP_ADDRESS}</Notice>
            )}
            <SelectField label="Оплата" name="payment" defaultValue="later" disabled>
              <option value="later">Оплата на следующем шаге</option>
            </SelectField>
            <TextArea label="Комментарий (необязательно)" name="comment" error={sub('comment')} maxLength={500} />
          </fieldset>

          <div className="rounded-2xl border border-line bg-surface p-5">
            <TextTitleCaptchaGate resetKey={captchaReset} onVerified={setCaptchaOk} />
          </div>

          {serverError ? <Notice tone="error">{serverError}</Notice> : null}

          <Button type="submit" disabled={submitting || !captchaOk} className="w-full sm:w-auto" aria-disabled={submitting || !captchaOk}>
            {submitting ? 'Оформляем…' : `Подтвердить заказ на ${formatPrice(subtotal + deliveryCost)}`}
          </Button>
          {!captchaOk ? (
            <p className="text-sm text-muted">Пройдите проверку «Я не робот», чтобы подтвердить заказ.</p>
          ) : null}
        </form>

        <aside aria-label="Состав заказа" className="h-fit rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-24">
          <h2 className="mb-4 font-display text-lg">Ваш заказ</h2>
          <ul className="flex flex-col gap-3 text-sm">
            {lines.map((line) => (
              <li key={line.key} className="flex justify-between gap-3">
                <span className="min-w-0">
                  {line.product.name} · {line.variantLabel} × {line.item.quantity}
                </span>
                <span className="shrink-0">{formatPrice(line.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Товары</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Доставка</dt><dd>{deliveryCost === 0 ? 'Бесплатно' : formatPrice(deliveryCost)}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Итого</dt><dd>{formatPrice(subtotal + deliveryCost)}</dd></div>
          </dl>
          <Link to="/cart" className="mt-4 inline-block text-sm text-olive underline">Вернуться в корзину</Link>
        </aside>
      </div>
    </div>
  );
}


