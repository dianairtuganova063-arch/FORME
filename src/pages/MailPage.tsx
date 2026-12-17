import { Link } from 'react-router';
import { updateDb, useStore } from '@/app/store';
import { currentUser } from '@/features/auth/authService';
import { mailForUser, markAllMailRead } from '@/features/mail/mailService';
import { Button, EmptyState, Notice, PageTitle, ButtonLink } from '@/shared/ui/primitives';

/** Имитация почты: письма о заказах видны только владельцу аккаунта. Реальной отправки нет. */
export function MailPage() {
  const { db } = useStore();
  const user = currentUser(db);
  if (!user) {
    return <EmptyState title="Войдите, чтобы читать сообщения" action={<ButtonLink to="/login">Вход</ButtonLink>}>Здесь появляются уведомления о ваших заказах.</EmptyState>;
  }
  const mails = mailForUser(db, user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = mails.filter((m) => !m.read).length;
  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-10">
      <PageTitle lead={unread ? `Непрочитанных: ${unread}` : 'Все сообщения прочитаны'}>Сообщения</PageTitle>
      <Notice>Это имитация почты: письма о заказах сохраняются здесь вместо отправки на {user.email}.</Notice>
      {mails.length === 0 ? (
        <div className="mt-6"><EmptyState title="Сообщений пока нет">Уведомления появятся после оформления заказа.</EmptyState></div>
      ) : (
        <>
          <div className="mt-6 flex justify-end">
            <Button variant="secondary" disabled={unread === 0} onClick={() => updateDb((d) => markAllMailRead(d, user.id))}>Отметить все прочитанными</Button>
          </div>
          <ul className="mt-4 flex flex-col gap-3">
            {mails.map((m) => (
              <li key={m.id} className={`rounded-2xl border p-5 ${m.read ? 'border-line bg-surface' : 'border-accent/40 bg-accent-soft/40'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{m.subject}</p>
                  <time dateTime={m.createdAt} className="text-xs text-muted">{new Date(m.createdAt).toLocaleString('ru-RU')}</time>
                </div>
                <p className="mt-2 text-sm text-muted">{m.body}</p>
                {m.orderId ? <Link to={`/profile/orders/${m.orderId}`} className="mt-3 inline-block text-sm text-olive underline">Открыть заказ</Link> : null}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
