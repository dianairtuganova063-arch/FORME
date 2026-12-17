/** Адрес файла из public/assets. Base учитывает относительные пути сборки (GitHub Pages, подпапки). */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || './';
  return `${base}assets/${path.replace(/^\/+/, '')}`;
}
