import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { useStore } from '@/app/store';
import { ProductCard } from '@/entities/product/ProductCard';
import { assetUrl } from '@/shared/lib/assets';
import { ButtonLink } from '@/shared/ui/primitives';
import { FavoriteButton } from '@/features/favorites/FavoriteButton';
import { formatPrice } from '@/shared/lib/money';

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });

export function HomePage() {
  const { db } = useStore();
  const brandById = new Map(db.brands.map((b) => [b.id, b]));
  const active = db.products.filter((p) => p.isActive && p.stock > 0);
  const featured = active.filter((p) => p.isFeatured).slice(0, 8);
  const offers = active.filter((p) => p.isFeatured).slice(0, 4);
  const news = [...db.news].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 3);
  const minPrice = active.length ? Math.min(...active.map((p) => p.price)) : 0;

  return (
    <>
      {/* Первый экран: баннер и предложения видны сразу, без прокрутки. */}
      <section className="mx-auto max-w-page px-4 pb-6 pt-6 sm:px-8 sm:pt-8" aria-labelledby="hero-title">
        <div className="relative isolate grid min-h-[360px] overflow-hidden rounded-[var(--radius-card)] bg-ink text-paper sm:min-h-[420px] lg:grid-cols-[1.1fr_1fr]">
          <img
            src={assetUrl('editorial/hero.jpg')}
            alt=""
            width={1600}
            height={900}
            fetchPriority="high"
            className="absolute inset-0 -z-10 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/90 via-ink/55 to-ink/10" aria-hidden="true" />
          <div className="flex flex-col justify-end gap-5 p-6 sm:p-10 lg:p-14">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-paper/80">Весенняя коллекция 2026</p>
            <h1 id="hero-title" className="font-display max-w-xl text-4xl leading-[1.02] sm:text-6xl">
              Спорт без лишнего.<br />Только нужное.
            </h1>
            <p className="max-w-md text-base text-paper/85">
              Беговая обувь, одежда и снаряжение от {formatPrice(minPrice)}. Доставка курьером или самовывоз.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/catalog" className="bg-accent text-white hover:bg-accent-dark">
                Смотреть каталог <ArrowUpRight aria-hidden="true" size={18} />
              </ButtonLink>
              <ButtonLink to="/catalog?sort=newest" variant="secondary" className="border-paper text-paper hover:bg-paper hover:text-ink">
                Новинки
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <nav aria-label="Категории" className="mx-auto max-w-page px-4 sm:px-8">
        <ul className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {db.categories.map((c) => (
            <li key={c.id} className="shrink-0">
              <Link to={`/catalog?category=${c.id}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-5 text-sm font-medium hover:border-ink">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section className="mx-auto max-w-page px-4 py-12 sm:px-8 sm:py-16" aria-labelledby="featured-title">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Подборка</p>
            <h2 id="featured-title" className="font-display mt-1 text-3xl leading-tight sm:text-4xl">Выбор редакции</h2>
          </div>
          <Link to="/catalog" className="inline-flex items-center gap-1.5 text-sm font-medium underline decoration-accent decoration-2 underline-offset-8 hover:text-accent-dark">
            Весь каталог <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {featured.map((product, i) => (
            <li key={product.id}>
              <ProductCard product={product} brand={brandById.get(product.brandId)} priority={i < 2} action={<FavoriteButton productId={product.id} name={product.name} />} />
            </li>
          ))}
        </ul>
      </section>

      {offers.length > 0 ? (
        <section className="bg-sand/50" aria-labelledby="offers-title">
          <div className="mx-auto max-w-page px-4 py-12 sm:px-8 sm:py-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Доставка</p>
                <h2 id="offers-title" className="font-display mt-1 text-3xl leading-tight sm:text-4xl">Бесплатная доставка от 10 000 ₽</h2>
              </div>
              <ButtonLink to="/delivery" variant="secondary">Условия доставки</ButtonLink>
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
              {offers.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} brand={brandById.get(product.brandId)} action={<FavoriteButton productId={product.id} name={product.name} />} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-page px-4 py-12 sm:px-8 sm:py-16" aria-labelledby="categories-title">
        <h2 id="categories-title" className="font-display mb-8 text-3xl leading-tight sm:text-4xl">Категории</h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {db.categories.map((category) => (
            <li key={category.id}>
              <Link to={`/catalog?category=${category.id}`} className="group relative flex aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-sand">
                <img src={assetUrl(category.image)} alt="" width={600} height={750} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none" />
                <span className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-transparent" aria-hidden="true" />
                <span className="relative mt-auto flex w-full items-end justify-between gap-3 p-5 text-paper">
                  <span className="font-display text-xl leading-tight sm:text-2xl">{category.name}</span>
                  <ArrowUpRight aria-hidden="true" size={20} className="shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {news.length > 0 ? (
        <section className="mx-auto max-w-page px-4 pb-16 sm:px-8 sm:pb-24" aria-labelledby="news-title">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 id="news-title" className="font-display text-3xl leading-tight sm:text-4xl">Новости</h2>
            <Link to="/news" className="inline-flex items-center gap-1.5 text-sm font-medium underline decoration-accent decoration-2 underline-offset-8 hover:text-accent-dark">
              Все новости <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          </div>
          <ul className="grid gap-6 md:grid-cols-3">
            {news.map((n) => (
              <li key={n.id}>
                <article className="group flex h-full flex-col gap-3">
                  <Link to={`/news/${n.slug}`} aria-label={n.title} className="block overflow-hidden rounded-[var(--radius-card)] bg-sand">
                    <img src={assetUrl(n.image)} alt="" width={800} height={500} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none" />
                  </Link>
                  <time dateTime={n.publishedAt} className="text-xs text-muted">{dateFormat.format(new Date(n.publishedAt))}</time>
                  <h3 className="font-display text-xl leading-snug"><Link to={`/news/${n.slug}`} className="hover:text-accent-dark">{n.title}</Link></h3>
                </article>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
