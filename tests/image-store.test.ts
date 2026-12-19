import { describe, expect, it } from 'vitest';
import { createImageStore, MemoryImageStore } from '@/data/images/imageStore';

describe('MemoryImageStore', () => {
  it('сохраняет, читает, перечисляет и удаляет', async () => {
    const store = new MemoryImageStore();
    const blob = new Blob(['data'], { type: 'image/png' });

    const id = await store.put(blob);
    expect(id.length).toBeGreaterThan(0);
    expect(await store.list()).toEqual([id]);

    const loaded = await store.get(id);
    expect(loaded?.size).toBe(blob.size);
    expect(loaded?.type).toBe(blob.type);

    await store.remove(id);
    expect(await store.get(id)).toBeNull();
    expect(await store.list()).toEqual([]);
  });

  it('возвращает null для отсутствующей записи и выдаёт уникальные id', async () => {
    const store = new MemoryImageStore();
    const blob = new Blob(['data'], { type: 'image/png' });

    expect(await store.get('missing')).toBeNull();
    const id1 = await store.put(blob);
    const id2 = await store.put(blob);
    expect(id1).not.toBe(id2);
    expect((await store.list()).length).toBe(2);
  });
});

describe('createImageStore', () => {
  it('в jsdom без IndexedDB возвращает MemoryImageStore и persistent=false', async () => {
    const result = await createImageStore();
    expect(result.persistent).toBe(false);
    expect(result.store).toBeInstanceOf(MemoryImageStore);

    const id = await result.store.put(new Blob(['x'], { type: 'image/png' }));
    expect(await result.store.get(id)).not.toBeNull();
  });
});
