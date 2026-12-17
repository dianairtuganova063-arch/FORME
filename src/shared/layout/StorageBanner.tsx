import { dismissStatusBanner, useStore } from '@/app/store';
import { Notice } from '@/shared/ui/primitives';

/** Сообщает о восстановлении данных или недоступности localStorage. Не блокирует сайт. */
export function StorageBanner() {
  const { status, persistError } = useStore();
  if (status.kind === 'unavailable') {
    return (
      <div className="mx-auto max-w-page px-4 pt-3 sm:px-6">
        <Notice tone="warning">
          Браузер не разрешает сохранять данные ({status.reason}). Сайт работает, но корзина и заказы не сохранятся после перезагрузки.
        </Notice>
      </div>
    );
  }
  if (status.kind === 'recovered') {
    return (
      <div className="mx-auto max-w-page px-4 pt-3 sm:px-6">
        <Notice tone="warning">
          Не удалось прочитать сохранённые данные ({status.reason}). Загружены исходные данные магазина.{' '}
          <button type="button" onClick={dismissStatusBanner} className="underline">Скрыть</button>
        </Notice>
      </div>
    );
  }
  if (persistError) {
    return (
      <div className="mx-auto max-w-page px-4 pt-3 sm:px-6">
        <Notice tone="warning">Не удалось сохранить изменения: {persistError}</Notice>
      </div>
    );
  }
  return null;
}
