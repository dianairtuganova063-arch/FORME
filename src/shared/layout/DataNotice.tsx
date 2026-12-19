import { useState } from 'react';
import { readRaw, writeRaw } from '@/data/storage/localStorageAdapter';

const NOTICE_KEY = 'forme:notice-dismissed';

function isDismissed(): boolean {
  const result = readRaw(NOTICE_KEY);
  return result.ok && result.raw === '1';
}

/** Узкая полоса о локальном хранении данных. Скрывается после подтверждения. */
export function DataNotice() {
  const [dismissed, setDismissed] = useState(isDismissed);
  if (dismissed) return null;

  const handleDismiss = () => {
    writeRaw(NOTICE_KEY, '1');
    setDismissed(true);
  };

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-center gap-3 border-b border-line bg-surface px-4 py-2 text-sm text-muted sm:px-6"
    >
      <p>Заказы и отзывы сохраняются в браузере этого устройства. Это учебный проект, а не полноценная база данных.</p>
      <button type="button" onClick={handleDismiss} className="font-medium text-ink underline hover:text-olive">
        Понятно
      </button>
    </div>
  );
}
