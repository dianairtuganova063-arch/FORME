import { Link, useNavigate } from 'react-router';
import { updateDb, useStore } from '@/app/store';
import { loginAsCustomer } from '@/features/auth/authService';
import { PageTitle, Button, ButtonLink } from '@/shared/ui/primitives';
import { currentUser } from '@/features/auth/authService';

export function LoginPage() {
  const { db } = useStore();
  const navigate = useNavigate();
  const user = currentUser(db);

  if (user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
        <PageTitle>Вы уже вошли</PageTitle>
        <ButtonLink to="/profile">Открыть кабинет</ButtonLink>
      </div>
    );
  }

  const onCustomer = () => {
    updateDb(loginAsCustomer);
    void navigate('/profile');
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
      <PageTitle lead="Войдите в личный кабинет, чтобы видеть заказы и историю покупок. Или оформите заказ без регистрации.">
        Вход в аккаунт
      </PageTitle>

      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
        <div className="flex flex-col gap-1">
          <p className="font-medium">Иван Петров</p>
          <p className="text-sm text-muted">customer@forme.local</p>
          <Button onClick={onCustomer} className="mt-3 w-full">Войти как покупатель</Button>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 text-sm">
        <p className="text-muted">
          Новый покупатель? <Link to="/register" className="font-medium text-olive underline">Зарегистрироваться</Link>
        </p>
        <p className="text-muted">Можно оформить заказ гостем — без входа в аккаунт.</p>
        
      </div>
    </div>
  );
}



