import { PageTitle, ButtonLink } from '@/shared/ui/primitives';

const FAQ: ReadonlyArray<{ q: string; a: string }> = [
  { q: 'Как оформить заказ?', a: 'Добавьте товары в корзину, откройте корзину и нажмите «Оформить заказ». Заполните данные и пройдите проверку «Я не робот».' },
  { q: 'Нужна ли регистрация?', a: 'Нет. Заказ можно оформить гостем. Заказы, оформленные при входе в кабинет, видны в личном кабинете.' },
  { q: 'Как оплатить заказ?', a: 'Оплата подтверждается в карточке заказа. После подтверждения статус меняется на «Оплачен».' },
  { q: 'Сколько стоит доставка?', a: 'Курьер — 499 ₽. При заказе от 10 000 ₽ доставка бесплатна. Самовывоз из пункта выдачи бесплатен.' },
  { q: 'Как узнать статус заказа?', a: 'В личном кабинете откройте заказ: там видна история статусов с датами. Сообщения о смене статуса приходят в раздел «Сообщения».' },
  { q: 'Можно ли вернуть товар?', a: 'Да, в течение 14 дней, если товар не был в употреблении и сохранил товарный вид.' },
  { q: 'Как оставить отзыв?', a: 'Отзыв можно написать после получения товара: в карточке заказа со статусом «Доставлен» есть кнопка «Оставить отзыв».' },
  { q: 'Как подобрать размер?', a: 'В карточке товара есть варианты размеров. Для обуви ориентируйтесь на европейскую размерную сетку и выбирайте полразмера больше, если стопа широкая.' },
];

export function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
      <PageTitle lead="Самые частые вопросы о заказах, оплате и доставке.">Частые вопросы</PageTitle>
      <ul className="divide-y divide-line border-y border-line">
        {FAQ.map((item) => (
          <li key={item.q}>
            <details className="group py-5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-left font-medium marker:hidden">
                {item.q}
                <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-lg transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-muted">{item.a}</p>
            </details>
          </li>
        ))}
      </ul>
      <div className="mt-12">
        <ButtonLink to="/contacts">Задать вопрос</ButtonLink>
      </div>
    </div>
  );
}
