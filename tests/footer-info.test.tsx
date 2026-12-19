import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { APP_AUTHOR, APP_UNIVERSITY, APP_VERSION } from '@/app/appInfo';
import { Footer } from '@/shared/layout/Footer';
import { DataNotice } from '@/shared/layout/DataNotice';

beforeEach(() => {
  localStorage.clear();
});

describe('Footer: сведения о проекте', () => {
  it('показывает автора, университет, версию и учебный статус', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );
    expect(screen.getByText(`Автор: ${APP_AUTHOR}`)).toBeInTheDocument();
    expect(screen.getByText(APP_UNIVERSITY)).toBeInTheDocument();
    expect(screen.getByText(`Версия ${APP_VERSION}`)).toBeInTheDocument();
    expect(screen.getByText(/Учебный проект/)).toBeInTheDocument();
  });
});

describe('DataNotice: уведомление о локальном хранении', () => {
  it('клик «Понятно» скрывает полосу и записывает ключ в localStorage', async () => {
    const user = userEvent.setup();
    render(<DataNotice />);
    expect(screen.getByText(/сохраняются в браузере этого устройства/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Понятно' }));

    expect(screen.queryByText(/сохраняются в браузере этого устройства/)).toBeNull();
    expect(localStorage.getItem('forme:notice-dismissed')).toBe('1');
  });

  it('не показывается, если ключ уже установлен', () => {
    localStorage.setItem('forme:notice-dismissed', '1');
    render(<DataNotice />);
    expect(screen.queryByText(/сохраняются в браузере этого устройства/)).toBeNull();
  });
});
