import { describe, expect, it } from 'vitest';
import { parseImageRef } from '@/data/images/imageRef';
import { parseImageRef as parseFromStore } from '@/data/images/imageStore';

describe('parseImageRef', () => {
  it('разбирает asset-путь', () => {
    expect(parseImageRef('products/x.jpg')).toEqual({ kind: 'asset', path: 'products/x.jpg' });
  });

  it('разбирает upload-ссылку', () => {
    expect(parseImageRef('upload:abc-123')).toEqual({ kind: 'upload', id: 'abc-123' });
  });

  it('возвращает null для пустых и некорректных upload-ссылок', () => {
    expect(parseImageRef('')).toBeNull();
    expect(parseImageRef('   ')).toBeNull();
    expect(parseImageRef('upload:')).toBeNull();
    expect(parseImageRef('upload:   ')).toBeNull();
  });

  it('отклоняет схемы, абсолютные пути и переходы вверх', () => {
    expect(parseImageRef('https://example.com/x.jpg')).toBeNull();
    expect(parseImageRef('data:image/png;base64,AAA')).toBeNull();
    expect(parseImageRef('/')).toBeNull();
    expect(parseImageRef('products/../secret.jpg')).toBeNull();
  });

  it('нормализует ведущие слэши и пробелы', () => {
    expect(parseImageRef('  /products/x.jpg  ')).toEqual({ kind: 'asset', path: 'products/x.jpg' });
  });

  it('реэкспортируется из imageStore', () => {
    expect(parseFromStore('upload:id1')).toEqual({ kind: 'upload', id: 'id1' });
  });
});
