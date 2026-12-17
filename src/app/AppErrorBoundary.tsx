import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

/** Ловит ошибки рендеринга, чтобы одна некорректная запись не давала белого экрана. */
export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('FORME: ошибка рендеринга', error, info.componentStack);
  }

  private reset = (): void => {
    this.setState({ error: null });
  };

  private resetData = (): void => {
    // Очищаем только ключи приложения. Остальные данные браузера не трогаем.
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('forme:')) localStorage.removeItem(key);
    }
    window.location.hash = '#/';
    window.location.reload();
  };

  override render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 px-5 py-12">
        <h1 className="font-display text-3xl">Что-то пошло не так</h1>
        <p className="text-muted">
          Страница не смогла отобразить данные. Попробуйте обновить её. Если ошибка повторяется, восстановите исходные
          данные магазина.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={this.reset} className="min-h-11 rounded-full bg-olive px-5 text-sm font-medium text-white">
            Попробовать снова
          </button>
          <button type="button" onClick={this.resetData} className="min-h-11 rounded-full border border-line bg-surface px-5 text-sm font-medium">
            Восстановить исходные данные
          </button>
        </div>
        <p className="break-words text-xs text-muted">Техническая информация: {this.state.error.message}</p>
      </main>
    );
  }
}


