import { Link } from 'react-router';
import { formatPrice } from '@/shared/lib/money';
import { ProductImage } from '@/shared/ui/ProductImage';
import type { Brand } from '@/entities/brand/model';
import type { Product } from '@/entities/product/model';

/** Карточка товара: фото 4:5, бренд, название, цена. Без лишних бейджей. */
export function ProductCard({
  product,
  brand,
  priority = false,
  action,
}: {
  product: Product;
  brand: Brand | undefined;
  priority?: boolean;
  /** Необязательный элемент поверх фото, например кнопка избранного. */
  action?: React.ReactNode;
}) {
  const image = product.images[0] ?? 'products/placeholder.jpg';
  const outOfStock = product.stock <= 0;
  return (
    <article className="group relative flex flex-col gap-3">
      {action ? <div className="absolute right-2 top-2 z-10">{action}</div> : null}
      <Link to={`/product/${product.slug}`} className="block overflow-hidden rounded-[var(--radius-card)] bg-sand" aria-label={`${product.name}, ${formatPrice(product.price)}`}>
        <div className="aspect-[4/5]">
          <ProductImage
            src={image}
            alt={`${product.name}, ${brand?.name ?? ''}`}
            priority={priority}
            sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw"
            className="transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
          />
        </div>
      </Link>
      <div className="flex flex-col gap-1 px-0.5">
        <p className="text-xs text-muted">{brand?.name ?? ''}</p>
        <h3 className="line-clamp-2 text-sm font-medium leading-snug sm:text-base">
          <Link to={`/product/${product.slug}`} className="hover:text-olive">{product.name}</Link>
        </h3>
        <p className="flex items-center gap-2 text-sm font-semibold">
          {formatPrice(product.price)}
          {outOfStock ? <span className="text-xs font-normal text-muted">нет в наличии</span> : null}
        </p>
      </div>
    </article>
  );
}



