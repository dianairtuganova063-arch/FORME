import { Link } from 'react-router';
import { useStore } from '@/app/store';
import { ProductCard } from '@/entities/product/ProductCard';
import { FavoriteButton } from '@/features/favorites/FavoriteButton';
import { PageTitle, EmptyState, ButtonLink } from '@/shared/ui/primitives';

export function FavoritesPage() {
  const { db } = useStore();
  const brandById = new Map(db.brands.map((b) => [b.id, b]));
  const items = db.favorites
    .map((id) => db.products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="mx-auto max-w-page px-5 py-14 sm:px-8 sm:py-20">
      <PageTitle lead="Товары, которые вы отметили сердечком.">Избранное</PageTitle>
      {items.length === 0 ? (
        <EmptyState title="В избранном пусто" action={<ButtonLink to="/catalog">Перейти в каталог</ButtonLink>}>
          Нажмите сердечко на карточке товара, и он появится здесь.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-12 lg:grid-cols-4 lg:gap-x-8">
          {items.map((product) => (
            <li key={product.id}>
              <ProductCard
                product={product}
                brand={brandById.get(product.brandId)}
                action={<FavoriteButton productId={product.id} name={product.name} />}
              />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-12 text-sm text-muted">
        <Link to="/profile" className="underline underline-offset-4 hover:text-ink">Вернуться в личный кабинет</Link>
      </p>
    </div>
  );
}
