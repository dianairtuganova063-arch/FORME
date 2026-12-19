export type ImageCompressErrorCode = 'unsupported' | 'too_large' | 'decode_failed';

export class ImageCompressError extends Error {
  readonly code: ImageCompressErrorCode;

  constructor(code: ImageCompressErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'ImageCompressError';
    this.code = code;
  }
}

export const ALLOWED_IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const MAX_SIDE = 1200;
const QUALITY = 0.82;

export interface ImageSize {
  width: number;
  height: number;
}

/** Вписывает размер в квадрат maxSide, сохраняя пропорции и не увеличивая маленькие изображения. */
export function fitWithin(width: number, height: number, maxSide: number): ImageSize {
  if (width <= 0 || height <= 0 || maxSide <= 0) return { width: 0, height: 0 };
  const longest = Math.max(width, height);
  if (longest <= maxSide) return { width, height };
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image decode failed'));
    image.src = url;
  });
}

async function decodeFile(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      throw new ImageCompressError('decode_failed', 'Не удалось прочитать изображение');
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImageElement(url);
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new ImageCompressError('decode_failed', 'Не удалось прочитать изображение');
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

export async function compressImage(file: File): Promise<Blob> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new ImageCompressError('unsupported', 'Формат изображения не поддерживается');
  }

  const decoded = await decodeFile(file);
  try {
    const size = fitWithin(decoded.width, decoded.height, MAX_SIDE);
    if (size.width <= 0 || size.height <= 0) {
      throw new ImageCompressError('decode_failed', 'Некорректный размер изображения');
    }

    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (context === null) {
      throw new ImageCompressError('decode_failed', 'Canvas недоступен');
    }
    context.drawImage(decoded.source, 0, 0, size.width, size.height);

    let blob = await canvasToBlob(canvas, 'image/webp', QUALITY);
    if (blob === null || blob.type !== 'image/webp') {
      blob = await canvasToBlob(canvas, 'image/jpeg', QUALITY);
    }
    if (blob === null) {
      throw new ImageCompressError('decode_failed', 'Не удалось сжать изображение');
    }
    if (blob.size > MAX_IMAGE_BYTES) {
      throw new ImageCompressError('too_large', 'Изображение слишком большое');
    }
    return blob;
  } catch (error) {
    if (error instanceof ImageCompressError) throw error;
    throw new ImageCompressError('decode_failed', 'Не удалось обработать изображение');
  } finally {
    decoded.release();
  }
}
