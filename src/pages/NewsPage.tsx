import { Link, useParams } from 'react-router';
import { useStore } from '@/app/store';
import { assetUrl } from '@/shared/lib/assets';
import { ButtonLink, EmptyState, PageTitle } from '@/shared/ui/primitives';

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

export function NewsListPage() {
  const { db } = useStore();
  const items = [...db.news].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return (
    <div className="mx-auto max-w-page px-5 py-14 sm:px-8 sm:py-20">
      <PageTitle lead="Коллекции, советы по выбору и уходу за вещами.">Новости</PageTitle>
      <ul className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {items.map((n) => (
          <li key={n.id}>
            <article className="group flex h-full flex-col gap-4">
              <Link to={`/news/${n.slug}`} aria-label={n.title} className="block overflow-hidden rounded-[var(--radius-card)] bg-sand">
                <img src={assetUrl(n.image)} alt="" width={800} height={500} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none" />
              </Link>
              <time dateTime={n.publishedAt} className="text-sm text-muted">{dateFormat.format(new Date(n.publishedAt))}</time>
              <h2 className="font-display text-2xl leading-tight"><Link to={`/news/${n.slug}`} className="hover:text-accent-dark">{n.title}</Link></h2>
              <p className="text-muted">{n.excerpt}</p>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function NewsArticlePage() {
  const { slug } = useParams();
  const { db } = useStore();
  const item = db.news.find((n) => n.slug === slug);
  if (!item) {
    return <EmptyState title="Новость не найдена" action={<ButtonLink to="/news" variant="secondary">Все новости</ButtonLink>}>Возможно, материал удалён.</EmptyState>;
  }
  return (
    <article className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
      <nav aria-label="Хлебные крошки" className="mb-6 text-sm text-muted">
        <Link to="/news" className="hover:text-olive">Новости</Link>
      </nav>
      <time dateTime={item.publishedAt} className="text-sm text-muted">{dateFormat.format(new Date(item.publishedAt))}</time>
      <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">{item.title}</h1>
      <img src={assetUrl(item.image)} alt="" width={1200} height={750} decoding="async" className="mt-8 aspect-[16/10] w-full rounded-[var(--radius-card)] object-cover" />
      <div className="mt-8 flex flex-col gap-5 text-[17px] leading-relaxed text-ink/85">
        {item.body.map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <div className="mt-12"><ButtonLink to="/catalog" variant="secondary">Перейти в каталог</ButtonLink></div>
    </article>
  );
}
