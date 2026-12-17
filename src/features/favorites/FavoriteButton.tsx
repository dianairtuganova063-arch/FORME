import { Heart } from 'lucide-react';
import { commitDb, useStore } from '@/app/store';
import { isFavorite, toggleFavorite } from '@/features/favorites/favoritesService';

/** Кнопка избранного. aria-pressed сообщает состояние экранным читалкам. */
export function FavoriteButton({ productId, name, className = '' }: { productId: string; name: string; className?: string }) {
  const { db } = useStore();
  const active = isFavorite(db, productId);
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? `Убрать «${name}» из избранного` : `Добавить «${name}» в избранное`}
      onClick={() => commitDb((d) => toggleFavorite(d, productId))}
      className={`grid h-11 w-11 place-items-center rounded-full bg-paper/90 shadow-sm transition-colors hover:bg-paper ${className}`}
    >
      <Heart aria-hidden="true" size={19} className={active ? 'fill-accent text-accent' : 'text-ink'} />
    </button>
  );
}
