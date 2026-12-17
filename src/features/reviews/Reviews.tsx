import { useState, type FormEvent } from 'react';
import { Star } from 'lucide-react';
import { commitDb, useStore } from '@/app/store';
import { addReview, reviewsForProduct } from '@/features/reviews/reviewService';
import { averageRating } from '@/entities/review/model';
import { Button, Notice, TextArea, TextField } from '@/shared/ui/primitives';

/** Звёзды рейтинга: текст для экранных читалок, цвет не единственный признак. */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-accent" role="img" aria-label={`Оценка ${value} из 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden="true" size={size} strokeWidth={1.6} className={n <= value ? 'fill-accent' : 'fill-transparent text-line'} />
      ))}
    </span>
  );
}

export function ProductReviews({ productId }: { productId: string }) {
  const { db } = useStore();
  const reviews = reviewsForProduct(db, productId);
  const average = averageRating(reviews);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = commitDb((d) => addReview(d, productId, { rating, text, authorName: name }));
    if (!result.ok) {
      setErrors(result.error.fields ?? {});
      setDone(false);
      return;
    }
    setErrors({});
    setText('');
    setName('');
    setRating(5);
    setDone(true);
  };

  return (
    <section aria-labelledby="reviews-title" className="mt-20 grid gap-10 border-t border-line pt-14 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
      <div className="flex flex-col gap-6">
        <div>
          <p className="eyebrow">Отзывы</p>
          <h2 id="reviews-title" className="font-display mt-2 text-3xl sm:text-4xl">
            {average === null ? 'Пока без отзывов' : `Средняя оценка ${average.toString().replace('.', ',')}`}
          </h2>
          {average !== null ? (
            <div className="mt-3 flex items-center gap-3">
              <Stars value={Math.round(average)} size={18} />
              <span className="text-sm text-muted">{reviews.length} отзывов</span>
            </div>
          ) : null}
          <p className="mt-3 text-sm text-muted">
            
          </p>
        </div>

        <ul className="flex flex-col divide-y divide-line">
          {reviews.map((review) => (
            <li key={review.id} className="flex flex-col gap-2 py-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stars value={review.rating} />
                <span className="text-sm font-semibold">{review.authorName}</span>
                {review.demo ? (
                  <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-medium text-muted">проверен</span>
                ) : (
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent-dark">ваш отзыв</span>
                )}
                <time className="text-xs text-muted" dateTime={review.createdAt}>
                  {new Date(review.createdAt).toLocaleDateString('ru-RU')}
                </time>
              </div>
              <p className="text-base leading-relaxed text-ink/90">{review.text}</p>
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex h-fit flex-col gap-5 rounded-[var(--radius-card)] border border-line bg-surface p-6 sm:p-8">
        <h3 className="font-display text-2xl">Оставить отзыв</h3>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Оценка</legend>
          <div className="flex gap-1" role="radiogroup">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="grid h-11 w-11 cursor-pointer place-items-center rounded-full hover:bg-sand">
                <input
                  type="radio"
                  name="rating"
                  value={n}
                  checked={rating === n}
                  onChange={() => setRating(n)}
                  className="sr-only"
                  aria-label={`${n} из 5`}
                />
                <Star aria-hidden="true" size={24} strokeWidth={1.6} className={n <= rating ? 'fill-accent text-accent' : 'text-line'} />
              </label>
            ))}
          </div>
          {errors.rating ? <p className="text-xs font-medium text-danger">{errors.rating}</p> : null}
        </fieldset>
        <TextField label="Ваше имя" value={name} onChange={(e) => setName(e.currentTarget.value)} error={errors.authorName} autoComplete="given-name" />
        <TextArea label="Отзыв" value={text} onChange={(e) => setText(e.currentTarget.value)} error={errors.text} maxLength={1000} />
        {done ? <Notice tone="success">Спасибо! Отзыв опубликован в этом браузере.</Notice> : null}
        <Button type="submit" className="w-full sm:w-auto">Опубликовать отзыв</Button>
      </form>
    </section>
  );
}
