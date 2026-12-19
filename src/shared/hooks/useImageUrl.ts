import { useEffect, useState } from 'react';
import { parseImageRef } from '@/data/images/imageRef';
import { getImageStore } from '@/data/images/imageStoreSingleton';
import { assetUrl } from '@/shared/lib/assets';

export type ImageUrlStatus = 'idle' | 'loading' | 'ready' | 'missing';

export interface ImageUrlResult {
  url: string | null;
  status: ImageUrlStatus;
}

interface UploadState {
  id: string | null;
  url: string | null;
  status: ImageUrlStatus;
}

export function useImageUrl(ref: string | null | undefined): ImageUrlResult {
  const trimmed = ref === null || ref === undefined ? '' : ref.trim();
  const parsed = trimmed.length > 0 ? parseImageRef(trimmed) : null;
  const assetPath = parsed !== null && parsed.kind === 'asset' ? parsed.path : null;
  const uploadId = parsed !== null && parsed.kind === 'upload' ? parsed.id : null;
  const asset = assetPath !== null ? assetUrl(assetPath) : null;

  const [upload, setUpload] = useState<UploadState>({ id: null, url: null, status: 'idle' });

  useEffect(() => {
    if (uploadId === null) return;

    let cancelled = false;
    let objectUrl: string | null = null;
    setUpload({ id: uploadId, url: null, status: 'loading' });

    void getImageStore()
      .then((store) => store.get(uploadId))
      .then((blob) => {
        if (cancelled) return;
        if (blob === null) {
          setUpload({ id: uploadId, url: null, status: 'missing' });
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setUpload({ id: uploadId, url: objectUrl, status: 'ready' });
      })
      .catch(() => {
        if (!cancelled) setUpload({ id: uploadId, url: null, status: 'missing' });
      });

    return () => {
      cancelled = true;
      if (objectUrl !== null) {
        URL.revokeObjectURL(objectUrl);
        objectUrl = null;
      }
    };
  }, [uploadId]);

  if (asset !== null) return { url: asset, status: 'ready' };
  if (uploadId !== null) {
    if (upload.id === uploadId) return { url: upload.url, status: upload.status };
    return { url: null, status: 'loading' };
  }
  if (trimmed.length > 0) return { url: null, status: 'missing' };
  return { url: null, status: 'idle' };
}
