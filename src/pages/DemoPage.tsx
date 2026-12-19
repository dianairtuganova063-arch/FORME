import { useState } from 'react';
import { Link } from 'react-router';
import { resetDemoData, updateDb } from '@/app/store';
import { loginAsCustomer } from '@/features/auth/authService';
import { Button, ButtonLink, Dialog, Notice, PageTitle } from '@/shared/ui/primitives';

const STEPS: ReadonlyArray<{ title: string; text: string; to: string }> = [
  { title: 'Главная', text: 'Откройте главную и посмотрите оформление магазина.', to: '/' },
  { title: 'Каталог', text: 'Перейдите в каталог: поиск, фильтры и сортировка.', to: '/catalog' },
  { title: 'Покупка', text: 'Добавьте товар в корзину и оформите заказ.', to: '/catalog' },
  { title: 'Личный кабинет', text: 'Войдите покупателем и посмотрите заказ.', to: '/login' },
  { title: 'Управление', text: 'Откройте вход администратора, введите пароль, найдите заказ и измените статус.', to: '/admin/login' },
];

/** Страница помощи: шаги оформления заказа, быстрый вход покупателем и сброс данных магазина. */
export function DemoPage() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-10">
      <PageTitle lead="Здесь можно выбрать товары, оформить заказ и отследить его статус.">
        Помощь
      </PageTitle>

      <section aria-labelledby="steps-title" className="mb-12">
        <h2 id="steps-title" className="mb-5 font-display text-2xl">Как оформить заказ</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-5">
              <span className="text-sm text-muted">Шаг {i + 1}</span>
              <h3 className="font-medium">{step.title}</h3>
              <p className="flex-1 text-sm text-muted">{step.text}</p>
              <Link to={step.to} className="text-sm font-medium text-olive underline">Открыть</Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="quick-title" className="mb-12 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
        <h2 id="quick-title" className="font-display text-2xl">Быстрый вход</h2>
        <p className="text-sm text-muted">Вход покупателя без пароля. Вход администратора здесь не выводится.</p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              updateDb(loginAsCustomer);
              window.location.hash = '#/profile';
            }}
          >
            Войти как покупатель
          </Button>
          <ButtonLink to="/admin/login" variant="secondary">Управление магазином</ButtonLink>
        </div>
      </section>

      <section aria-labelledby="reset-title" className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
        <h2 id="reset-title" className="font-display text-2xl">Сброс данных</h2>
        <p className="text-sm text-muted">
          Вернёт каталог в исходное состояние. Ваши заказы и корзина в этом браузере будут очищены.
        </p>
        {done ? <Notice tone="success">Данные сброшены.</Notice> : null}
        <div>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>Сбросить данные</Button>
        </div>
      </section>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Сбросить данные?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Отмена</Button>
            <Button
              variant="danger"
              onClick={() => {
                resetDemoData();
                setConfirmOpen(false);
                setDone(true);
              }}
            >
              Да, сбросить
            </Button>
          </>
        }
      >
        <p className="text-sm">Все заказы, корзина и вход в этом браузере будут очищены. Отменить нельзя.</p>
      </Dialog>
    </div>
  );
}

