import { CONTACTS } from '@/entities/contacts';
import { ButtonLink, PageTitle } from '@/shared/ui/primitives';

export function ContactsPage() {
  return (
    <div className="mx-auto max-w-page px-5 py-14 sm:px-8 sm:py-20">
      <PageTitle lead="Ответим на вопросы о заказе, доставке и товарах.">Контакты</PageTitle>
      <div className="grid gap-10 lg:grid-cols-[1fr_1fr]">
        <dl className="grid gap-6 sm:grid-cols-2">
          <div><dt className="text-sm text-muted">Телефон</dt><dd className="mt-1 text-lg"><a href={CONTACTS.phoneHref} className="underline decoration-accent decoration-2 underline-offset-4">{CONTACTS.phone}</a></dd></div>
          <div><dt className="text-sm text-muted">Почта</dt><dd className="mt-1 text-lg"><a href={`mailto:${CONTACTS.email}`} className="underline decoration-accent decoration-2 underline-offset-4">{CONTACTS.email}</a></dd></div>
          <div><dt className="text-sm text-muted">Пункт выдачи</dt><dd className="mt-1 text-lg">{CONTACTS.address}</dd></div>
          <div><dt className="text-sm text-muted">Часы работы</dt><dd className="mt-1 text-lg">{CONTACTS.hours}</dd></div>
        </dl>
        <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-6">
          <h2 className="font-display text-2xl">Реквизиты</h2>
          <p className="text-sm text-muted">{CONTACTS.legalName}</p>
          <p className="text-sm text-muted">ИНН {CONTACTS.inn}</p>
          <p className="text-sm text-muted">{CONTACTS.address}</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <ButtonLink to="/faq" variant="secondary">Частые вопросы</ButtonLink>
            <ButtonLink to="/privacy" variant="ghost">Политика конфиденциальности</ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}
