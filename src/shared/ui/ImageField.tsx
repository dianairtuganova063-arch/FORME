import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { parseImageRef } from '@/data/images/imageRef';
import { ensureImageStore } from '@/data/images/imageStoreSingleton';
import type { ImageStore } from '@/data/images/imageStore';
import { useImageUrl } from '@/shared/hooks/useImageUrl';
import { compressImage, ImageCompressError } from '@/shared/lib/imageCompress';
import { Button } from '@/shared/ui/primitives';

export interface ImageFieldProps {
  value: string | null;
  onChange: (ref: string | null) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}

const ACCEPT = 'image/jpeg,image/png,image/webp';

const MESSAGES = {
  unsupported: 'Формат не поддерживается. Выберите JPEG, PNG или WebP.',
  too_large: 'Фото слишком большое даже после сжатия. Выберите другое.',
  decode_failed: 'Не удалось прочитать файл.',
  persistent: 'Браузер не разрешает сохранять фото. Выберите готовое фото из списка.',
  save_failed: 'Не удалось сохранить фото. Попробуйте ещё раз.',
} as const;

function messageForError(error: unknown): string {
  if (error instanceof ImageCompressError) {
    if (error.code === 'unsupported') return MESSAGES.unsupported;
    if (error.code === 'too_large') return MESSAGES.too_large;
    return MESSAGES.decode_failed;
  }
  return MESSAGES.save_failed;
}

async function removeUpload(store: ImageStore, id: string): Promise<void> {
  try {
    await store.remove(id);
  } catch {
    return;
  }
}

export function ImageField({ value, onChange, onError, disabled = false }: ImageFieldProps) {
  const inputId = useId();
  const [persistent, setPersistent] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onErrorRef.current = onError;
  });

  useEffect(() => {
    let active = true;
    void ensureImageStore()
      .then((resolved) => {
        if (!active) return;
        setPersistent(resolved.persistent);
        if (!resolved.persistent) onErrorRef.current(MESSAGES.persistent);
      })
      .catch(() => {
        if (!active) return;
        setPersistent(false);
        onErrorRef.current(MESSAGES.persistent);
      });
    return () => {
      active = false;
    };
  }, []);

  const { url, status } = useImageUrl(value);
  const hasPhoto = value !== null && value.trim().length > 0;
  const uploadBlocked = disabled || busy || persistent === false;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (file === undefined || persistent === false) return;

    setBusy(true);
    try {
      const blob = await compressImage(file);
      const { store, persistent: isPersistent } = await ensureImageStore();
      if (!isPersistent) {
        setPersistent(false);
        onError(MESSAGES.persistent);
        return;
      }

      const id = await store.put(blob);
      const previous = value;
      if (previous !== null) {
        const oldRef = parseImageRef(previous);
        if (oldRef !== null && oldRef.kind === 'upload' && oldRef.id !== id) {
          await removeUpload(store, oldRef.id);
        }
      }
      onChange(`upload:${id}`);
    } catch (error) {
      onError(messageForError(error));
    } finally {
      setBusy(false);
    }
  }

  function handleRemove() {
    const current = value;
    onChange(null);
    if (current === null) return;
    const oldRef = parseImageRef(current);
    if (oldRef === null || oldRef.kind !== 'upload') return;
    void ensureImageStore()
      .then(({ store }) => removeUpload(store, oldRef.id))
      .catch(() => undefined);
  }

  return (
    <div className="space-y-3">
      {hasPhoto ? (
        <div className="flex items-center gap-4">
          {status === 'ready' && url !== null ? (
            <img src={url} alt="Предпросмотр фото" className="h-32 w-32 rounded-xl object-cover" />
          ) : (
            <div className="grid h-32 w-32 place-items-center rounded-xl bg-sand p-2 text-center text-xs text-muted">
              {status === 'loading' ? 'Загрузка…' : 'Фото не найдено'}
            </div>
          )}
        </div>
      ) : null}

      <div className="space-y-2">
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          Фото товара
        </label>
        <input
          id={inputId}
          type="file"
          accept={ACCEPT}
          disabled={uploadBlocked}
          onChange={(event) => {
            void handleFileChange(event);
          }}
          className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-sand file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      {hasPhoto ? (
        <Button variant="secondary" onClick={handleRemove} disabled={disabled || busy}>
          Удалить фото
        </Button>
      ) : null}
    </div>
  );
}
