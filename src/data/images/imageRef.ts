/** Ссылка на изображение: путь в public/assets или идентификатор загрузки в IndexedDB. */
export type ImageRef =
  | { kind: 'asset'; path: string }
  | { kind: 'upload'; id: string };

const UPLOAD_PREFIX = 'upload:';

/**
 * Разбирает строковую ссылку на изображение.
 * Возвращает null для пустых и некорректных значений.
 */
export function parseImageRef(ref: string): ImageRef | null {
  const value = ref.trim();
  if (value.length === 0) return null;

  if (value.startsWith(UPLOAD_PREFIX)) {
    const id = value.slice(UPLOAD_PREFIX.length).trim();
    return id.length > 0 ? { kind: 'upload', id } : null;
  }

  if (value.includes(':')) return null;

  const path = value.replace(/^\/+/, '');
  if (path.length === 0) return null;

  const segments = path.split('/');
  if (segments.some((segment) => segment.length === 0 || segment === '.' || segment === '..')) {
    return null;
  }

  return { kind: 'asset', path };
}
