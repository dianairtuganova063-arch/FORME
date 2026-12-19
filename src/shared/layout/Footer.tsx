import { Link } from 'react-router';
import { APP_AUTHOR, APP_DISCLAIMER, APP_UNIVERSITY, APP_VERSION } from '@/app/appInfo';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-page gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted">
            Магазин спортивной одежды, обуви и снаряжения. Доставка по городу и самовывоз.
          </p>
        </div>
        <nav aria-label="Покупателю" className="flex flex-col gap-2 text-sm">
          <h2 className="font-medium">Покупателю</h2>
          <Link to="/catalog" className="hover:text-olive">Каталог</Link>
          <Link to="/cart" className="hover:text-olive">Корзина</Link>
          <Link to="/profile" className="hover:text-olive">Личный кабинет</Link>
          <Link to="/about" className="hover:text-olive">О магазине</Link>
          <Link to="/delivery" className="hover:text-olive">Доставка и оплата</Link>
          <Link to="/news" className="hover:text-olive">Новости</Link>
        </nav>
        <nav aria-label="Помощь" className="flex flex-col gap-2 text-sm">
          <h2 className="font-medium">Помощь</h2>
          <Link to="/faq" className="hover:text-olive">Частые вопросы</Link>
          <Link to="/contacts" className="hover:text-olive">Контакты</Link>
          <Link to="/demo" className="hover:text-olive">Как пользоваться сайтом</Link>
          <Link to="/privacy" className="hover:text-olive">Конфиденциальность</Link>
          <Link to="/terms" className="hover:text-olive">Соглашение</Link>
          <Link to="/offer" className="hover:text-olive">Оферта</Link>
          <Link to="/admin/login" className="hover:text-olive">Управление магазином</Link>
        </nav>
        <div className="flex flex-col gap-2 text-sm text-muted">
          <h2 className="font-medium text-ink">Важно</h2>
          <p>Оплата и доставка подтверждаются в личном кабинете.</p>
          <p>{APP_DISCLAIMER}</p>
          <p>Автор: {APP_AUTHOR}</p>
          <p>{APP_UNIVERSITY}</p>
          <p>Версия {APP_VERSION}</p>
        </div>
      </div>
    </footer>
  );
}


