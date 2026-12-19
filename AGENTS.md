# FORME — контекст для агента

Учебный интернет-магазин спортивных товаров. Работает в браузере: без сервера и базы данных. Данные хранятся в `localStorage` под ключом `forme:db`.

## Запуск и проверка

- Локально: `npm install`, затем `npm run dev`.
- Пользовательский запуск (Windows): «ТОЧКА ВХОДА - открыть FORME.vbs» → `scripts/start.mjs`; `scripts/serve.mjs` раздаёт `dist/` на порту 5173.
- Перед завершением работы: `npm run check` (typecheck, lint, unit-тесты, сборка, E2E).
- После проверки — открыть сайт в браузере (Edge, Playwright-core).

## Слои и запрет импортов

Направление зависимостей строго сверху вниз:

- `src/app` — точка входа, маршруты (`App.tsx`), хранилище (`store.ts`), стили (`styles/index.css`).
- `src/pages` — страницы; могут импортировать всё.
- `src/features` — сценарии: `cart`, `checkout`, `orders`, `auth`, `captcha`, `catalog`, `admin`, `reviews`, `favorites`, `compare`, `recent`, `mail`.
- `src/entities` — модели (Zod) и типы сущностей. **Запрещено** импортировать `features`, `pages`, `app`, `data`; только собственные модели.
- `src/shared` — UI-примитивы, layout, утилиты (`lib`, `hooks`, `result`). Не импортирует `pages`/`features`.
- `src/data` — схема (`db.ts`), хранилище (`storage/`), seed (`seed/`).
- `scripts` — запуск, сервер, офлайн-сборка, генерация фото.

Запрещены импорты «снизу вверх» (например, `entities → features` или `shared → pages`). Новый код пишется по этим правилам.

## Данные

- Компоненты **не работают с `localStorage` напрямую**: чтение через `useStore()`, запись только через `commitDb` / `updateDb` в `src/app/store.ts`.
- Поток: страница → сервис в `features` → `commitDb` → `data/storage` → `localStorage`.
- Версия схемы: `DB_SCHEMA_VERSION` в `src/data/db.ts` (сейчас 4).
- Миграции: `migrate` в `src/data/storage/loadDb.ts`, шаги v1→v4. Старые сохранения мигрируют и записываются обратно.
- Seed: `src/data/seed/` — `products.json` (64 товара), `descriptions.json`, `reviews.json`, `news.json`, `buildSeedDb.ts`.
- Любое новое поле в `DbState`: поле в схеме, данные в seed, шаг миграции, подъём версии.

## Тексты и оформление

- Все пользовательские тексты и документация — на русском.
- На витрине нет подписей «учебный», «демо» или «сгенерировано ИИ». Пометка «учебный» допустима только у демо-отзывов.
- Пароль администратора не хранится в репозитории — только SHA-256 хеш в `src/features/auth/adminCredentials.ts`.

## Версия и документация

- Версия проекта — поле `version` в `package.json`; история изменений — `CHANGELOG.md` (Keep a Changelog).
- При выпуске: обновить `CHANGELOG.md` и `package.json`, выполнить `npm run check` и `npm run build`.
- Архитектура и порядок выпуска описаны в `docs/ARCHITECTURE.md`, ассеты — в `docs/ASSETS.md`.

## Правила работы

- Не трогать `FORME_MASTER_TZ_FINAL.md`.
- Изображения в `public/assets/` (`.jpg`, логотип `logo/forme-mark-v2.svg`) сгенерированы скриптом `scripts/generate-photos.mjs`; ключ берётся из `ROUTERAI_API_KEY` и в файлы не записывается.
- Визуальную оценку дизайна делает человек; агент опирается на автоматические проверки.
- Точка входа — только Windows (`.vbs`).
