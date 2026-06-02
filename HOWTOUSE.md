# HOW TO USE — Инструкция по развёртыванию

Три способа запустить проект на любом компьютере: **ручной**, **Docker**, **через дамп БД**.

---

## Содержание

1. [Вариант A — PostgreSQL вручную + Node.js](#вариант-a--postgresql-вручную--nodejs)
2. [Вариант B — Через Docker](#вариант-b--через-docker)
3. [Вариант C — Перенос существующей БД через дамп](#вариант-c--перенос-существующей-бд-через-дамп)
4. [После запуска — что проверять](#после-запуска--что-проверять)
5. [Частые проблемы](#частые-проблемы)

---

## Вариант A — PostgreSQL вручную + Node.js

**Подходит если** на компьютере уже есть PostgreSQL или готовы его установить.

### Шаг 1. Установить PostgreSQL

**Windows:**
1. Скачать установщик https://www.postgresql.org/download/windows/ (версия 16)
2. Запустить, в мастере установки:
   - Порт: `5432` (по умолчанию)
   - Пароль суперпользователя: придумать (например `123`)
   - Остальное — галочки по умолчанию
3. После установки PostgreSQL работает как служба Windows (автозапуск)

**macOS:**
```bash
brew install postgresql@16
brew services start postgresql@16
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install postgresql postgresql-client
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### Шаг 2. Создать базу данных

```bash
psql -U postgres -c "CREATE DATABASE service_kpi;"
```

Если `psql` не найден — добавить в PATH:
- **Windows**: `C:\Program Files\PostgreSQL\16\bin`
- **Linux**: обычно `/usr/bin/psql`

Либо через pgAdmin:
- Правый клик на **Databases** → **Create** → **Database**
- Имя: `service_kpi`
- Сохранить

### Шаг 3. Установить Node.js

- Скачать https://nodejs.org (LTS версия 20.x)
- Установить (все галочки по умолчанию)
- Проверить: `node -v` → `v20.xx.x`

### Шаг 4. Скачать проект

```bash
git clone https://github.com/kikgames18/DashBoardKPI.git
cd DashBoardKPI/project
```

Если нет `git` — скачать ZIP с GitHub (Code → Download ZIP), распаковать, войти в папку `DashBoardKPI-main` (или как назовётся), внутри папка `project`.

### Шаг 5. Настроить .env

Создать файл `project/server/.env`:

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=service_kpi
DB_USER=postgres
DB_PASSWORD=123
PORT=3001
NODE_ENV=development
JWT_SECRET=rATHinPcMlUztSZLGbIQeOFDC1V0f5gRu9dXhpy872oBamvY34jqEkNJsxw6WK
```

`DB_PASSWORD` заменить на пароль, который задали при установке PostgreSQL.

### Шаг 6. Установить зависимости

Открыть **два терминала** (cmd или PowerShell) в папке `project`:

```bash
# Терминал 1 — фронтенд
cd project         # если не в project
npm install
```

```bash
# Терминал 2 — бэкенд
cd project/server  # если не в server
npm install
```

### Шаг 7. Накатить миграции

```bash
cd project/server
node run-migrations.js
```

**Что будет:** создадутся все таблицы в БД:

| Таблица | Назначение |
|---------|-----------|
| `profiles` | Пользователи и админы |
| `service_orders` | Заказы на ремонт |
| `customers` | Клиенты |
| `technicians` | Мастера |
| `parts` | Запчасти (склад) |
| `customer_feedback` | Отзывы клиентов |
| `kpi_metrics` | Собранные KPI метрики |
| `kpi_targets` | Настройки KPI-целей |
| `audit_log` | История изменений |
| `notifications` | Уведомления |
| `backup_history` | История бекапов |
| `api_keys` | API-ключи |
| `integrations` | Подключения (1C, Email...) |
| `integration_logs` | Логи интеграций |
| `webhook_events` | События вебхуков |
| `reference_groups` и `reference_items` | Справочники |
| `business_rules` | Бизнес-правила |
| `order_parts` | Связь заказов с запчастями |
| `stock_movements` | Движение товаров на складе |
| `files` | Загруженные файлы |

Если видите `Skip existing objects` — это нормально, таблицы уже существуют.

**Ожидаемый вывод:**
```
Starting database migrations...
Connected to database: service_kpi

Running migration: Consolidated final schema...
OK: Consolidated final schema

Running migration: Add phone column to profiles...
OK: Add phone column to profiles

... (все 7 миграций)

All migrations completed successfully.
Default admin: admin@service.ru / admin123
```

### Шаг 8. Заполнить демо-данными

```bash
cd project/server
node seed-data.js
```

**Что создаётся в БД:**

- **Администратор:** `admin@service.ru` / `admin123` (роль admin)
- **Мастера:** Иван Петров (компьютеры), Алексей Смирнов (бытовая техника), Дмитрий Кузнецов (мобильные), Елена Попова (универсал)
- **Клиенты:** 8 человек с телефонами, адресами, часть с заказами
- **Заказы:** 15-20 штук разных статусов (new, in_progress, completed, cancelled), приоритетов, с SLA и стоимостью
- **Запчасти:** 10 позиций на складе — часть с нулевым остатком (будут красные), часть с min_quantity (будут оранжевые)
- **Складские движения:** начальные остатки и расход по заказам
- **Отзывы:** 3-5 отзывов с оценками 3-5
- **План выручки:** по месяцам текущего года
- **KPI-цели:** лимиты для SLA (95%), времени ремонта, рейтинга
- **Аудит:** тестовые записи изменений
- **Уведомления:** тестовые
- **Интеграции:** тестовые (1C, Email, Webhook, Google Sheets)
- **Справочники:** типы устройств, категории неисправностей
- **Бизнес-правила:** примеры

### Шаг 9. Запустить приложение

Два терминала:

```bash
# Терминал 1 (бэкенд)
cd project/server
npm run dev
# Сервер на http://localhost:3001
```

```bash
# Терминал 2 (фронтенд)
cd project
npm run dev
# Сайт на http://localhost:5173
```

### Шаг 10. Открыть в браузере

**http://localhost:5173**

Логин: `admin@service.ru`
Пароль: `admin123`

---

## Вариант B — Через Docker

**Подходит если** на компьютере нет PostgreSQL и Node.js, но есть/можно установить Docker. PostgreSQL и Node.js ставятся автоматически внутри контейнеров.

### Шаг 1. Установить Docker Desktop

- Скачать https://www.docker.com/products/docker-desktop/
- Установить (Windows: потребуется WSL2, установщик предложит)
- После установки перезагрузить компьютер
- Запустить Docker Desktop, дождаться зелёного индикатора внизу слева

### Шаг 2. Скачать проект

```bash
git clone https://github.com/kikgames18/DashBoardKPI.git
cd DashBoardKPI/project
```

Или ZIP с GitHub.

### Шаг 3. Создать `.env` в корне `project`

```
DB_PASSWORD=postgres
JWT_SECRET=rATHinPcMlUztSZLGbIQeOFDC1V0f5gRu9dXhpy872oBamvY34jqEkNJsxw6WK
```

### Шаг 4. Запустить контейнеры

```bash
docker compose up -d
```

Docker скачает образы (postgres:16-alpine + node:20-alpine), создаст и запустит контейнеры.

Проверить:
```bash
docker compose ps
```

Должны быть оба контейнера: `db` (статус healthy) и `server` (статус up).

### Шаг 5. Накатить миграции

```bash
docker compose exec server node run-migrations.js
```

### Шаг 6. Засеять демо-данные

```bash
docker compose exec server node seed-data.js
```

### Шаг 7. Запустить фронтенд (локально, НЕ в Docker)

Фронтенд запускается отдельно, потому что Vite dev server не в контейнере:

```bash
cd project
npm install
npm run dev
```

### Шаг 8. Открыть в браузере

**http://localhost:5173** — admin@service.ru / admin123

---

### Остановка Docker

```bash
docker compose down
```

### Частые Docker-команды

| Команда | Что делает |
|---------|-----------|
| `docker compose up -d` | Запустить контейнеры |
| `docker compose down` | Остановить и удалить контейнеры |
| `docker compose logs server` | Посмотреть логи сервера |
| `docker compose logs db` | Посмотреть логи БД |
| `docker compose exec server sh` | Зайти в контейнер сервера (shell) |
| `docker compose exec db psql -U postgres -d service_kpi` | Зайти в psql внутри контейнера |

---

## Вариант C — Перенос существующей БД через дамп

**Подходит если** на старом ПК уже есть данные (заказы, клиенты, настройки) и нужно перенести их на новый компьютер.

### Шаг 1. На старом ПК — создать дамп

```bash
cd project/server

# Если psql не требует пароль:
pg_dump -U postgres -d service_kpi -F c -f backup.dump

# Если psql требует пароль (Windows PowerShell):
$env:PGPASSWORD="123"
pg_dump -U postgres -d service_kpi -F c -f backup.dump

# Или cmd:
set PGPASSWORD=123
pg_dump -U postgres -d service_kpi -F c -f backup.dump
```

Файл `backup.dump` появится в папке `server`. Скопировать на новый ПК.

### Шаг 2. На новом ПК — подготовить БД

**Вариант A (ручной PostgreSQL):**
```bash
# Создать пустую БД
psql -U postgres -c "CREATE DATABASE service_kpi;"

# Восстановить данные
pg_restore -U postgres -d service_kpi --clean --if-exists backup.dump
```

**Вариант B (Docker):**
```bash
# Скопировать дамп в контейнер
docker compose cp backup.dump server:/app/backup.dump

# Восстановить через pg_restore внутри контейнера
docker compose exec server pg_restore -U postgres -d service_kpi --clean --if-exists /app/backup.dump
```

### Шаг 3. Запустить приложение

Миграции и seed **пропускаются** — БД уже готова.

```bash
# Запустить бэкенд
cd project/server && npm run dev

# В другом терминале — фронтенд
cd project && npm run dev
```

Открыть **http://localhost:5173** — те же логин/пароль, что были на старом ПК.

---

## После запуска — что проверять

| Что проверять | Страница | Ожидаемый результат |
|--------------|----------|-------------------|
| Логин | /login | admin@service.ru / admin123 |
| Дашборд с метриками | Главная | 4 карточки с цифрами, графики |
| Заказы | /orders | Список заказов, можно создать/редактировать |
| Мастера | /technicians | 4 мастера с показателями |
| Склад | /inventory | Запчасти, нулевые — красные, мин — оранжевые |
| Отзывы | /feedback | Отзывы с оценками |
| Аналитика | /analytics | План/факт, тепловая карта, графики |
| KPI настройки | /kpi-settings | Пороги для метрик |
| Аудит | /audit-log | История изменений |
| Интеграции | /integrations | 1C, Email, Webhook, Google Sheets |
| Бекапы | /backup | Создание бэкапа, просмотр, скачивание |
| Профиль | /profile | Профиль пользователя, смена пароля |
| API документация | http://localhost:3001/api/docs | Swagger UI |
| Экспорт CSV/PDF | Почти везде | Кнопки экспорта |

---

## Частые проблемы

### `psql` не найден (command not found)

**Windows:** Добавить в PATH папку `C:\Program Files\PostgreSQL\16\bin`

**macOS:** Переустановить: `brew reinstall postgresql@16`

### `Cannot connect to database` / `ECONNREFUSED`

1. Проверить что PostgreSQL запущен
2. Проверить что порт 5432 (по умолчанию)
3. Проверить пароль в `server/.env`
4. Создать БД: `psql -U postgres -c "CREATE DATABASE service_kpi;"`

### `relation "profiles" does not exist`

Не накатили миграции. Запустить:
```bash
cd server
node run-migrations.js
```

### Порт 3001 или 5173 занят

- 3001 — бэкенд. Проверить: `netstat -ano | findstr :3001`
- 5173 — фронтенд. Если занят, Vite предложит 5174

### Docker: `Cannot connect to the Docker daemon`

Docker Desktop не запущен. Запустить Docker Desktop и подождать индикатора.

### Docker: порт 5432 занят (на Windows уже стоит PostgreSQL)

Остановить локальный PostgreSQL перед `docker compose up`:
```bash
net stop postgresql-16
```
Или изменить порт в docker-compose.yml с `5432:5432` на `5433:5432`.

### Tailwind CSS не применяет новые классы

Перезапустить `npm run dev` (Vite иногда не подхватывает новые классы без перезапуска).

### TypeScript ошибки при сборке

```bash
npm run typecheck
```
Посмотреть какие файлы проблемные, исправить.

### Seed-data.js: `relation already exists`

Это нормально, seed пропускает уже существующие данные. Если нужно перезалить:
```bash
# Очистить таблицы и перезалить
psql -U postgres -d service_kpi -c "TRUNCATE service_orders CASCADE;"
node seed-data.js
```

### При восстановлении дампа ошибка `must be owner of`

Пропустить ошибки pg_restore флагом `--no-owner`:
```bash
pg_restore -U postgres -d service_kpi --clean --if-exists --no-owner backup.dump
```
