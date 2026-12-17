import { ButtonLink } from '@/shared/ui/primitives';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="text-sm text-muted">Ошибка 404</p>
      <h1 className="font-display text-3xl">Страница не найдена</h1>
      <p className="text-muted">Возможно, ссылка устарела. Вернитесь на главную или в каталог.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink to="/">На главную</ButtonLink>
        <ButtonLink to="/catalog" variant="secondary">В каталог</ButtonLink>
      </div>
    </div>
  );
}
