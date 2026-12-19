# Архитектура FORME

Учебный интернет-магазин без сервера и базы данных: всё состояние хранится в браузере
в `localStorage` под ключом `forme:db`. Пути ниже проверены по фактической структуре проекта.

## Слои

| Слой | Назначение | Ключевые файлы |
|---|---|---|
| `src/app` | Точка входа, маршруты, глобальное хранилище, стили, сведения о приложении | `App.tsx`, `store.ts`, `appInfo.ts`, `styles/index.css` |
| `src/pages` | Страницы маршрутов; могут импортировать любые слои | `HomePage.tsx`, `CatalogPage.tsx`, `AdminLoginPage.tsx`, `admin/` и др. |
| `src/features` | Сценарии и сервисы предметной логики | `cart`, `checkout`, `orders`, `auth`, `captcha`, `catalog`, `admin`, `reviews`, `favorites`, `compare`, `recent`, `mail` |
| `src/entities` | Модели (Zod) и типы сущностей | `product`, `category`, `brand`, `user`, `cart`, `order`, `review`, `news`, `mail`, `contacts.ts` |
| `src/shared` | UI-примитивы, layout, утилиты, результат | `ui/`, `layout/`, `lib/`, `hooks/`, `result/` |
| `src/data` | Схема БД, хранилище, seed, фото в IndexedDB | `db.ts`, `storage/loadDb.ts`, `storage/localStorageAdapter.ts`, `seed/`, `images/` |
| `scripts` | Запуск на Windows и локальный сервер | `start.mjs`, `serve.mjs` |
| `tools` | Инструменты разработчика | `admin-init.mjs`, `generate-photos.mjs` |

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
- Загруженные фото товаров хранятся отдельно от основного состояния — в IndexedDB
  (база `forme-images`, хранилище `images`, `src/data/images/imageStore.ts`).

## Правила слоёв

- Зависимости направлены сверху вниз: `pages → features → entities/shared`, `features → data`.
- `entities` не импортируют `features`, `pages`, `app` и `data`; зависят только от собственных моделей.
- `shared` не содержит бизнес-логику сценариев и не импортирует `pages`/`features` в новом коде.
- Компоненты не работают с `localStorage` и `data/storage` напрямую — только через `app/store.ts`.
- Пароль администратора не хранится в репозитории: только соль и хеш.
- Любое новое поле `DbState` требует: поле в `src/data/db.ts`, данные в `src/data/seed/`, шаг в `migrate` (`src/data/storage/loadDb.ts`) и подъём `DB_SCHEMA_VERSION`.
- Все пользовательские тексты — на русском. На витрине нет подписей «учебный» или «сгенерировано ИИ».

## Админ-панель

Маршруты: `/admin/login` (`src/pages/AdminLoginPage.tsx`) и защищённый раздел `/admin`
(`src/features/admin/AdminLayout.tsx`) со страницами `src/pages/admin/AdminDashboardPage.tsx`,
`AdminProductsPage.tsx`, `AdminCategoriesPage.tsx`, `AdminOrdersPage.tsx`,
`AdminSettingsPage.tsx`, `AdminBackupPage.tsx`.

### Вход и пароль

- Стартовые соль и хеш пароля создаёт команда `npm run admin:init` (`tools/admin-init.mjs`).
  Она пишет открытый пароль и код восстановления в `.secrets/admin.json` (папка в `.gitignore`),
  а в `src/features/auth/adminCredentials.generated.ts` — только соль, хеш и хеш кода восстановления.
- Проверка пароля — в браузере по многоитерационному SHA-256 с солью
  (`src/features/auth/adminCredential.ts`, 20 000 итераций). Это клиентская проверка, не серверная защита.
- Смена пароля: `/admin/settings` (`AdminSettingsPage.tsx`) → `changeAdminPassword`.
  Новый хеш с солью хранится в `localStorage` под ключом `forme:admin-credential`
  и имеет приоритет над стартовыми данными; длина нового пароля — не меньше 8 символов.
- Перед входом нужно пройти текстовую CAPTCHA (`src/features/captcha/`); после неудачной
  попытки задание CAPTCHA сбрасывается.

### Лимит попыток входа

`src/features/auth/loginThrottle.ts` хранит серию неудач в `localStorage`
(ключ `forme:login-throttle`). Пятая подряд неудачная попытка включает паузу 30 секунд;
каждая следующая серия удваивает паузу. Состояние пишется через адаптер хранилища,
успешный вход сбрасывает счётчик.

### Сессия администратора

`src/features/auth/adminSession.ts` хранит сессию в `sessionStorage`
(ключ `forme:admin-session`) с таймаутом 60 минут. `AdminLayout.tsx` проверяет срок
при переходах и продлевает активную сессию; при истечении возвращает на `/admin/login`.

### Заказы и CSV

`src/pages/admin/AdminOrdersPage.tsx` меняет статусы заказов и выгружает список кнопкой
«Скачать CSV». Формат собирает `src/features/admin/ordersCsv.ts`: UTF-8 с BOM,
разделитель `;`, русские заголовки, экранирование по RFC 4180 — файл открывается в Excel.

### Резервная копия

`src/features/admin/backupService.ts` описывает формат `forme-backup` (версия формата 1):
объект с `schemaVersion`, `db` и полем `images`. Страница `AdminBackupPage.tsx` умеет
скачать копию в JSON и восстановить данные из файла; перед заменой проверяются формат
и схема БД, а текущее состояние сохраняется в автокопию в `localStorage`
(хранятся последние 3). Текущая кнопка скачивания сохраняет данные магазина без
загруженных фото — на странице об этом есть предупреждение.

### Загрузка фото товаров

В форме товара используется `src/shared/ui/ImageField.tsx`:
1. `src/shared/lib/imageCompress.ts` принимает JPEG, PNG или WebP, вписывает кадр в 1200 px
   по длинной стороне и сжимает в JPEG с качеством 0.82 (итоговый размер — до 2 МБ).
2. Сжатый файл сохраняется в IndexedDB (`src/data/images/imageStore.ts`,
   `src/data/images/imageStoreSingleton.ts`).
3. В товаре хранится ссылка вида `upload:<id>`; для показа `useImageUrl`
   (`src/shared/hooks/useImageUrl.ts`) читает файл из IndexedDB. При замене или удалении
   фото старый файл удаляется из хранилища.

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
5. Опубликовать содержимое `dist/` (статический хостинг или локально через `scripts/serve.mjs`).
