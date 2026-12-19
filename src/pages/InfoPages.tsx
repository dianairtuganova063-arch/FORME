import { APP_AUTHOR, APP_UNIVERSITY } from '@/app/appInfo';
import { ButtonLink, PageTitle } from '@/shared/ui/primitives';
import { COURIER_DELIVERY_COST, FREE_DELIVERY_THRESHOLD } from '@/entities/order/model';
import { formatPrice } from '@/shared/lib/money';

/** Текстовые страницы магазина: доставка и оплата, о магазине. Без служебных подписей. */

export function DeliveryPage() {
  return (
    <div className="mx-auto max-w-page px-5 py-14 sm:px-8 sm:py-20">
      <PageTitle lead="Как доставим заказ, сколько это стоит и как оплатить.">Доставка и оплата</PageTitle>
      <div className="grid gap-10 md:grid-cols-2">
        <section aria-labelledby="courier-title" className="flex flex-col gap-3">
          <h2 id="courier-title" className="font-display text-2xl">Курьер</h2>
          <p className="text-ink/80">
            Доставка по городу. Стоимость — {formatPrice(COURIER_DELIVERY_COST)}, при заказе от{' '}
            {formatPrice(FREE_DELIVERY_THRESHOLD)} доставка бесплатна.
          </p>
          <p className="text-ink/80">Курьер свяжется с вами перед доставкой. Срок — 1–2 рабочих дня.</p>
        </section>
        <section aria-labelledby="pickup-title" className="flex flex-col gap-3">
          <h2 id="pickup-title" className="font-display text-2xl">Самовывоз</h2>
          <p className="text-ink/80">Бесплатно. Заберите заказ в пункте выдачи — адрес появится в деталях заказа.</p>
          <p className="text-ink/80">Заказ хранится 3 рабочих дня.</p>
        </section>
        <section aria-labelledby="pay-title" className="flex flex-col gap-3">
          <h2 id="pay-title" className="font-display text-2xl">Оплата</h2>
          <p className="text-ink/80">Оплата заказа в личном кабинете. Статус меняется сразу после подтверждения.</p>
        </section>
        <section aria-labelledby="return-title" className="flex flex-col gap-3">
          <h2 id="return-title" className="font-display text-2xl">Возврат</h2>
          <p className="text-ink/80">
            Вернуть товар можно в течение 14 дней, если он не был в употреблении и сохранил товарный вид.
          </p>
        </section>
      </div>
      <div className="mt-14">
        <ButtonLink to="/catalog">Перейти в каталог</ButtonLink>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-page px-5 py-14 sm:px-8 sm:py-20">
      <PageTitle lead="FORME — магазин спортивной одежды, обуви и снаряжения для бега, зала и outdoor.">О магазине</PageTitle>
      <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <p className="text-lg leading-relaxed text-ink/80">
          Мы отбираем вещи, которые удобны на первом километре и не мешают на последнем. Каждый товар сопровождается
          описанием: для кого он, из чего сделан и как за ним ухаживать.
        </p>
        <div className="flex flex-col gap-6 text-ink/80">
          <p>Ассортимент собран по восьми брендам с разным характером: от гоночной обуви до туристического снаряжения.</p>
          <p>Отзывы покупателей помогают выбрать размер и модель. Оставить отзыв может покупатель, который получил товар.</p>
          <p>
            Проект выполнен в учебных целях: студенческая работа, {APP_UNIVERSITY}, автор — {APP_AUTHOR}.
          </p>
        </div>
      </div>
      <div className="mt-14 flex flex-wrap gap-3">
        <ButtonLink to="/catalog">Смотреть каталог</ButtonLink>
        <ButtonLink to="/delivery" variant="secondary">Доставка и оплата</ButtonLink>
      </div>
    </div>
  );
}
