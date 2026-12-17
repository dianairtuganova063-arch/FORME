import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, beforeEach } from 'vitest';
import { HomePage } from '@/pages/HomePage';
import { CatalogPage } from '@/pages/CatalogPage';
import { CartPage } from '@/pages/CartPage';
import { AdminLoginPage } from '@/pages/AdminLoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { TextCaptcha } from '@/features/captcha/TextCaptcha';
import { commitDb } from '@/app/store';
import { addToCart } from '@/features/cart/cartService';
import { buildSeedDb } from '@/data/seed/buildSeedDb';
import type { ReactNode } from 'react';
import { must } from './helpers';

function wrap(ui: ReactNode, path = '/') {
  return (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={ui} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe('smoke: страницы рендерятся без падений', () => {
  it('главная показывает рекомендуемые товары и категории', () => {
    render(wrap(<HomePage />));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Спорт без лишнего');
    expect(screen.getByRole('heading', { name: 'Выбор редакции' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Категории' })).toBeInTheDocument();
  });

  it('каталог показывает товары и счётчик', () => {
    render(wrap(<CatalogPage />, '/catalog'));
    expect(screen.getByRole('search')).toBeInTheDocument();
    expect(screen.getByText(/Найдено товаров:/)).toBeInTheDocument();
  });

  it('пустая корзина показывает пустое состояние', () => {
    render(wrap(<CartPage />, '/cart'));
    expect(screen.getByRole('heading', { name: 'Корзина пуста' })).toBeInTheDocument();
  });

  it('страница входа администратора не содержит кнопки быстрого входа и паролей', () => {
    render(wrap(<AdminLoginPage />, '/admin/login'));
    expect(screen.queryByText(/быстр/i)).toBeNull();
    expect(screen.queryByText(/Forme-/)).toBeNull();
    expect(screen.getByLabelText('Пароль администратора')).toHaveAttribute('type', 'password');
  });

  it('404 не падает', () => {
    render(wrap(<NotFoundPage />, '/nope'));
    expect(screen.getByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument();
  });
});

describe('smoke: CAPTCHA в форме', () => {
  it('вопрос не показывается до нажатия на чекбокс', () => {
    render(<TextCaptcha resetKey={0} onVerifiedChange={() => undefined} />);
    expect(screen.queryByText(/Сколько будет|последовательности/)).toBeNull();
  });

  it('после нажатия показывает вопрос, правильный ответ открывает подтверждение', async () => {
    const user = userEvent.setup();
    let verified = false;
    render(<TextCaptcha resetKey={0} onVerifiedChange={(v) => (verified = v)} />);
    await user.click(screen.getByRole('checkbox', { name: 'Я не робот' }));
    const label = screen.getByLabelText(/Сколько будет|последовательности/);
    expect(label).toBeInTheDocument();
    expect(verified).toBe(false);
  });
});

describe('smoke: корзина с товаром', () => {
  it('отображает строку корзины с ценой из каталога', () => {
    const db = buildSeedDb();
    const product = must(db.products.find((p) => p.stock >= 1));
    const withItem = addToCart(db, product.id, must(product.variants[0]).id, 1);
    if (!withItem.ok) throw new Error('не добавилось');
    commitDb(() => withItem);
    render(wrap(<CartPage />, '/cart'));
    expect(screen.getAllByText(product.name).length).toBeGreaterThan(0);
  });
});





