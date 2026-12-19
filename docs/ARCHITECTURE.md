# Архитектура FORME

Учебный интернет-магазин без сервера и базы данных: всё состояние хранится в браузере
в `localStorage` под ключом `forme:db`. Пути ниже проверены по фактической структуре проекта.

## Слои

| Слой | Назначение | Ключевые файлы |
|---|---|---|
| `src/app` | Точка входа, маршруты, глобальное хранилище, стили | `App.tsx`, `store.ts`, `styles/index.css` |
| `src/pages` | Страницы маршрутов; могут импортировать любые слои | `HomePage.tsx`, `CatalogPage.tsx`, `admin/` и др. |
| `src/features` | Сценарии и сервисы предметной логики | `cart`, `checkout`, `orders`, `auth`, `captcha`, `catalog`, `admin`, `reviews`, `favorites`, `compare`, `recent`, `mail` |
| `src/entities` | Модели (Zod) и типы сущностей | `product`, `category`, `brand`, `user`, `cart`, `order`, `review`, `news`, `mail` |
| `src/shared` | UI-примитивы, layout, утилиты, результат | `ui/`, `layout/`, `lib/`, `hooks/`, `result/` |
| `src/data` | Схема БД, хранилище, seed | `db.ts`, `storage/loadDb.ts`, `storage/localStorageAdapter.ts`, `seed/` |
| `scripts` | Запуск, локальный сервер, офлайн-сборка, генерация фото | `start.mjs`, `serve.mjs`, `build-offline.mjs`, `generate-photos.mjs` |

## Поток данных

```text
страница (src/pages)
  → сервис сценария (src/features/*)
  → commitDb / updateDb (src/app/store.ts)
  → load/save и миграции (src/data/storage)
  → localStorage["forme:db"]
```

- При старте `store.ts` вызывает `loadDb()`: пустое хранилище → seed, старая версия → миграция,
  повреждённые данные → резервная копия и seed.
- Изменения применяются только через `commitDb` / `updateDb` в `src/app/store.ts`.
- Сервисы в `features` — чистые функции над `DbState`, возвращающие `Result`.
- Компоненты читают данные через `useStore()` и не обращаются к `localStorage` напрямую.

## Правила слоёв

- Зависимости направлены сверху вниз: `pages → features → entities/shared`, `features → data`.
- `entities` не импортируют `features`, `pages`, `app` и `data`; зависят только от собственных моделей.
- `shared` не содержит бизнес-логику сценариев и не импортирует `pages`/`features` в новом коде.
- Компоненты не работают с `localStorage` и `data/storage` напрямую — только через `app/store.ts`.
- Пароль администратора не хранится в репозитории: только SHA-256 хеш в `src/features/auth/adminCredentials.ts`.
- Любое новое поле `DbState` требует: поле в `src/data/db.ts`, данные в `src/data/seed/`, шаг в `migrate` (`src/data/storage/loadDb.ts`) и подъём `DB_SCHEMA_VERSION`.
- Все пользовательские тексты — на русском. На витрине нет подписей «учебный/демо/ИИ».

## Как добавить функцию

1. Добавить или расширить модель в `src/entities/<сущность>/model.ts` (Zod-схема и типы).
2. Написать сервис в `src/features/<сценарий>/`: чистые функции `(db, ...) => Result`, без React и без `localStorage`.
3. Сделать UI на странице в `src/pages` (или компонент сценария в `features`): чтение через `useStore()`, запись — только через `commitDb` / `updateDb`.
4. Если меняется `DbState`: обновить `src/data/db.ts`, `src/data/seed/buildSeedDb.ts`, добавить шаг миграции и поднять `DB_SCHEMA_VERSION`.
5. Покрыть сервис unit-тестом в `tests/`, при необходимости добавить E2E в `e2e/`, затем выполнить `npm run check`.

## Как выпустить версию

1. Обновить `CHANGELOG.md`: перенести пункты из `[Unreleased]` в новую версию с датой (формат Keep a Changelog).
2. Поднять версию в `package.json` (поле `version`).
3. Выполнить `npm run check` — typecheck, lint, unit-тесты, сборка и E2E.
4. Выполнить `npm run build` и убедиться, что `dist/` собирается без ошибок.
5. Опубликовать содержимое `dist/` (статический хостинг или `scripts/serve.mjs`); при необходимости пересобрать офлайн-версию: `node scripts/build-offline.mjs`.
