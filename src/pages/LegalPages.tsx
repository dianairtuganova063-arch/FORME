import { PageTitle } from '@/shared/ui/primitives';
import { ButtonLink } from '@/shared/ui/primitives';
import { CONTACTS } from '@/entities/contacts';

/** Юридические страницы магазина. Реквизиты условные. */

function LegalLayout({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
      <PageTitle lead={lead}><span className="break-words">{title}</span></PageTitle>
      <div className="flex flex-col gap-6 text-[16px] leading-relaxed text-ink/85">{children}</div>
      <div className="mt-14">
        <ButtonLink to="/contacts" variant="secondary">Контакты</ButtonLink>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <LegalLayout title="Политика конфиденциальности" lead="Какие данные мы получаем и как их используем.">
      <section aria-labelledby="p1"><h2 id="p1" className="mb-2 font-display text-2xl">Какие данные мы собираем</h2>
        <p>Имя, телефон и адрес электронной почты — только для оформления заказа и связи по нему. Адрес доставки используется для отправки заказа.</p></section>
      <section aria-labelledby="p2"><h2 id="p2" className="mb-2 font-display text-2xl">Как мы их храним</h2>
        <p>Данные сохраняются в браузере на вашем устройстве. Они не передаются третьим лицам и не используются для рекламы.</p></section>
      <section aria-labelledby="p3"><h2 id="p3" className="mb-2 font-display text-2xl">Ваши права</h2>
        <p>Вы можете очистить данные магазина в настройках браузера или через сброс данных на странице «Помощь». Вопросы направляйте по адресу {CONTACTS.email}.</p></section>
    </LegalLayout>
  );
}

export function TermsPage() {
  return (
    <LegalLayout title="Пользовательское соглашение" lead="Правила использования сайта FORME.">
      <p>Используя сайт, вы соглашаетесь с правилами: добавлять товары в корзину, оформлять заказы и оставлять отзывы о товарах, которые получили.</p>
      <p>Отзывы должны быть честными и не содержать оскорблений. Администрация может скрыть отзыв, нарушающий эти правила.</p>
      <p>Цены и наличие товаров указаны на момент просмотра страницы и могут меняться.</p>
    </LegalLayout>
  );
}

export function OfferPage() {
  return (
    <LegalLayout title="Публичная оферта" lead="Условия продажи товаров через сайт FORME.">
      <section aria-labelledby="o1"><h2 id="o1" className="mb-2 font-display text-2xl">Общие положения</h2>
        <p>Оформляя заказ, покупатель подтверждает согласие с условиями продажи. Продавец — {CONTACTS.legalName}, ИНН {CONTACTS.inn}.</p></section>
      <section aria-labelledby="o2"><h2 id="o2" className="mb-2 font-display text-2xl">Оплата и доставка</h2>
        <p>Оплата производится в личном кабинете. Доставка курьером по городу или самовывоз из пункта выдачи. Подробности — в разделе «Доставка и оплата».</p></section>
      <section aria-labelledby="o3"><h2 id="o3" className="mb-2 font-display text-2xl">Возврат</h2>
        <p>Товар можно вернуть в течение 14 дней, если он не был в употреблении и сохранил товарный вид.</p></section>
    </LegalLayout>
  );
}
