<div align="center">
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <br/><br/>
  <img src="https://github.com/kikgames18/DashBoardKPI/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
</div>

<br />

<h1 align="center">📊 Service Center KPI Dashboard</h1>

<p align="center">
  <b>Full-stack analytics platform for service center management</b><br />
  KPI tracking · Order management · Inventory · Integrations · Audit
</p>

<p align="center">
  <i>Diploma project — automated KPI calculation and visualization dashboard</i>
</p>

---

## 📋 Table of Contents

- [About the project](#-about-the-project)
- [Screenshots / Pages](#-pages)
- [All features in detail](#-all-features-in-detail)
- [Technology stack](#-technology-stack)
- [Project structure](#-project-structure)
- [How to install and run](#-how-to-install-and-run)
  - [Вариант A — PostgreSQL + Node.js вручную](#вариант-a--postgresql--nodejs-вручную)
  - [Вариант B — Docker](#вариант-b--docker)
  - [Вариант C — Через дамп БД](#вариант-c--через-дамп-бд)
- [Подробная инструкция развёртывания](./HOWTOUSE.md)
- [Default accounts](#-default-accounts)
- [All commands](#-all-commands)
- [API Documentation](#-api-documentation)

---

## 🎯 About the project

This is a **web application for managing a service center** (ремонтная мастерская / сервисный центр).  
It allows you to:

- Track **orders** — who brought what device, what's broken, who's fixing it
- Monitor **technicians** — how many orders each master completed, how much revenue they brought
- Calculate **KPI** — key performance indicators like SLA compliance, average repair time, revenue
- See **analytics** — charts, graphs, comparisons, heatmaps
- Manage **inventory** — spare parts, stock levels, minimum quantities
- Integrate with **1C, Email, Webhooks, Google Sheets**
- Keep an **audit log** — every change in the system is recorded
- Create **backups** and restore data
- Export reports to **CSV, PDF, 1C format**

The interface is in **Russian**, designed for real service centers in Russia/CIS.

---

## 🖥️ Pages

| Page | What it does |
|------|-------------|
| **Dashboard / KPI** | Main screen with key metrics: revenue, average time, SLA, utilization. Comparison with previous period. Radar charts and polar area charts for each technician. |
| **Analytics** | Detailed analytics: plan vs actual by technician, revenue by device type (pie chart), daily activity heatmap (GitHub-style), customer ranking, order priorities, average repair time by device type. |
| **Orders** | Full order management — create, edit, delete, filter by status/priority, file attachments (photos, documents). |
| **Technicians** | Employee management — specialization, hire date, performance metrics, activity toggle. |
| **Customers** | Client database — order history, total revenue, feedback, customer type (individual/business/VIP). |
| **Inventory** | Spare parts warehouse — stock levels, zero-stock alert (red), minimum-stock alert (orange), reserved quantities. |
| **Integrations** | Connect to external systems: 1C export, Email reports, Webhooks, Google Sheets webhook with auto-creation of clients and orders. |
| **KPI Settings** | Configure KPI thresholds — set warning and critical boundaries for each metric, enable inverse metrics (where lower is better). |
| **Audit Log** | Full change history — who changed what and when, filter by entity type. |
| **Backup** | Create and restore full data backups (orders, technicians, audit log, notifications). |
| **Profile** | User profile with phone number, registration date, password change. |
| **Help** | Documentation, FAQ, glossary of terms, usage scenarios. |

---

## ✨ All features in detail

### 📈 KPI & Analytics

- **4 key metrics** displayed as glass-style cards with animated counters
  - Total revenue (₽)
  - Average completion time (hours)
  - SLA compliance (%)
  - Technician utilization (%)
- **Period selection**: 7 days / 30 days / 90 days / 12 months — all data and plans scale proportionally
- **Comparison** with previous period (arrows up/down with percentage)
- **Radar chart** for each technician (revenue, orders, SLA, completion rate, rating)
- **Polar area chart** — overall KPI status overview
- **Plan vs actual** — for each technician (green = revenue, blue = orders)
- **Revenue breakdown** by device type (pie chart)
- **Daily activity heatmap** — GitHub-style contribution graph
- **Top customers by revenue** with drill-down to order history
- **Order priority distribution** (donut chart)
- **Average repair time** by device type (bar chart)
- **KPI settings** — every metric has configurable warning and critical thresholds
- **Inverse metrics** — for metrics where lower is better (e.g., repair time)

### 📋 Orders

- Full CRUD: create, read, update, delete
- Statuses: pending → in_progress → completed / cancelled
- Priorities: low, normal, high, urgent
- Assign to technician
- Upload attachments (images, PDF, DOCX, TXT)
- Leave feedback with rating 1-5
- SLA tracking — on_track, at_risk, overdue
- Filters by status, priority, technician, date range

### 👨‍🔧 Technicians

- Add/edit/delete technicians
- Specialization: computers, household appliances, mobile devices, universal
- Hire date tracking
- Performance: total orders, completed orders, revenue, avg rating
- Activity toggle (active / inactive)

### 👥 Customers

- Customer database with type (individual / business / VIP)
- Order history per customer
- Total revenue and completed orders count
- Last order date
- Quick customer selection when creating orders

### 🤖 CI & Testing

- **GitHub Actions CI** — автоматическая проверка при каждом пуше:
  - Поднимает PostgreSQL в контейнере
  - Накатывает миграции и демо-данные
  - Прогоняет 16 API тестов (auth, profile, orders, customers, technicians)
  - Проверяет TypeScript и сборку фронтенда
  - Статус: ![CI](https://github.com/kikgames18/DashBoardKPI/actions/workflows/ci.yml/badge.svg)
- **16 API тестов** на vitest + supertest. Запуск: `cd server && npm test`
- **Docker-поддержка**: `docker compose up -d` — поднимает PostgreSQL + сервер

### 📦 Inventory

- Spare parts catalog with SKU, name, quantity
- **Visual stock indicators**:
  - 🟢 Normal — no highlight
  - 🟠 Minimum — orange warning (quantity = minimum threshold)
  - 🔴 Zero — red alert (quantity = 0)
- Reserved quantities tracking
- Total warehouse value calculation
- Sort by stock level (lowest first)

### 🔗 Integrations

| Type | Description |
|------|-------------|
| **1C** | Export analytics data in 1C-compatible format |
| **Email** | Send reports via email |
| **Webhook** | HTTP callbacks on order created/updated/deleted |
| **Google Sheets** | Webhook URL that accepts data from Google Apps Script — automatically creates clients and orders |

### 🔐 Security

- JWT-based authentication
- Role-based access (admin / user)
- Admin-only sections: Backup, KPI Settings, Audit Log
- Password hashing with bcryptjs
- Rate limiting on auth endpoints

---

## 🛠 Technology stack

### Frontend (клиентская часть)

| Technology | Purpose |
|-----------|---------|
| **React 19** | UI framework |
| **TypeScript** | Type safety |
| **Vite** | Build tool and dev server |
| **Tailwind CSS** | Styling |
| **Framer Motion** | Animations |
| **ApexCharts + react-apexcharts** | Charts (radar, polar area, radial gauge) |
| **Lucide React** | Icons |
| **React Router** | Navigation |

### Backend (серверная часть)

| Technology | Purpose |
|-----------|---------|
| **Express** | HTTP server |
| **PostgreSQL (node-postgres)** | Database |
| **JWT (jsonwebtoken)** | Authentication |
| **bcryptjs** | Password hashing |
| **multer** | File uploads |
| **Swagger + swagger-jsdoc** | API documentation |
| **helmet** | Security headers |
| **cors** | Cross-origin requests |
| **express-rate-limit** | Rate limiting |
| **pino** | Logging |

### Database

- PostgreSQL with **audit logging** via triggers
- **Full-text search** on customers
- Indexed queries for performance
- Migrations system

---

## 📁 Project structure

```
├── src/                          # Frontend
│   ├── pages/                    # All application pages
│   │   ├── DashboardPage.tsx     # Main KPI dashboard
│   │   ├── AnalyticsPage.tsx     # Detailed analytics
│   │   ├── OrdersPage.tsx        # Order management
│   │   ├── TechniciansPage.tsx   # Technician management
│   │   ├── CustomersPage.tsx     # Customer management
│   │   ├── InventoryPage.tsx     # Warehouse / spare parts
│   │   ├── IntegrationsPage.tsx  # External integrations
│   │   ├── KpiSettingsPage.tsx   # KPI threshold settings
│   │   ├── AuditLogPage.tsx      # Change history
│   │   ├── BackupPage.tsx        # Backup / restore
│   │   ├── ProfilePage.tsx       # User profile
│   │   ├── HelpPage.tsx          # Documentation & FAQ
│   │   ├── FeedbackPage.tsx      # Customer reviews
│   │   ├── MyOrdersPage.tsx      # User's orders
│   │   └── SettingsPage.tsx      # Application settings
│   ├── components/               # Reusable components
│   │   ├── charts/               # Custom chart components
│   │   │   ├── BarChart.tsx
│   │   │   ├── DonutChart.tsx
│   │   │   ├── LineChart.tsx
│   │   │   └── PieChart.tsx
│   │   ├── widgets/              # Dashboard widget components
│   │   ├── GlassCard.tsx         # Glassmorphism card
│   │   ├── EnhancedButton.tsx    # Styled button
│   │   ├── EnhancedTable.tsx     # Data table
│   │   ├── MetricCard.tsx        # KPI metric card
│   │   ├── StatusBadge.tsx       # Status indicator
│   │   └── ...more
│   ├── contexts/                 # React contexts
│   │   ├── AuthContext.tsx       # Authentication state
│   │   ├── ThemeContext.tsx      # Dark/light theme
│   │   └── ToastContext.tsx      # Toast notifications
│   ├── lib/                      # Business logic
│   │   ├── api.ts                # API client (all HTTP calls)
│   │   ├── kpi.ts                # KPI calculation engine
│   │   └── dashboardNavigation.ts
│   ├── hooks/                    # Custom hooks
│   ├── utils/                    # Export utilities (CSV, PDF, 1C)
│   └── routes.tsx                # Route configuration
│
├── server/                       # Backend
│   ├── routes/                   # API route handlers
│   │   ├── orders.js             # Order CRUD
│   │   ├── technicians.js        # Technician CRUD
│   │   ├── customers.js          # Customer CRUD
│   │   ├── feedback.js           # Feedback management
│   │   ├── inventory.js          # Warehouse management
│   │   ├── integrations.js       # Integration endpoints
│   │   ├── kpi.js                # KPI data endpoints
│   │   ├── kpi-targets.js        # KPI threshold management
│   │   ├── audit.js              # Audit log
│   │   ├── backup.js             # Backup / restore
│   │   ├── auth.js               # Login / register / profile
│   │   ├── profile.js            # Profile management
│   │   ├── notifications.js      # Notifications
│   │   ├── files.js              # File upload/download
│   │   └── ...more
│   ├── migrations/               # Database migration SQL files
│   ├── middleware/                # Express middleware
│   ├── uploads/                  # Uploaded files storage
│   ├── server.js                 # Entry point
│   ├── db.js                     # Database connection
│   └── auth.js                   # JWT authentication logic
│
├── public/                       # Static assets (favicon, icons)
├── .gitignore                    # Git ignore rules
├── .prettierrc                   # Code formatter config
├── package.json                  # Frontend dependencies
├── server/package.json           # Backend dependencies
├── vite.config.ts                # Vite configuration
├── tailwind.config.js            # Tailwind CSS configuration
├── tsconfig.json                 # TypeScript configuration
└── eslint.config.js              # ESLint configuration
```

---

## 🚀 How to install and run

Есть три варианта, выбирай под свою ситуацию. Подробная пошаговая инструкция по каждому — в отдельном [HOWTOUSE.md](./HOWTOUSE.md).

### Вариант A — PostgreSQL + Node.js вручную

**Нужно:** установленные PostgreSQL и Node.js

```bash
# 1. Клонировать
git clone https://github.com/kikgames18/DashBoardKPI.git
cd DashBoardKPI/project

# 2. Настроить .env в server/
#    Создать server/.env, вписать пароль от PostgreSQL

# 3. Установить зависимости
cd server && npm install && cd ..
npm install

# 4. Создать БД
psql -U postgres -c "CREATE DATABASE service_kpi;"

# 5. Миграции + демо-данные
cd server
node run-migrations.js
node seed-data.js
cd ..

# 6. Запустить (два терминала)
cd server && npm run dev    # бэкенд :3001
npm run dev                 # фронтенд :5173
#                                                   

### Вариант B — Docker

**Нужно:** только Docker Desktop. PostgreSQL и Node.js НЕ нужны.

```bash
# 1. Клонировать
git clone https://github.com/kikgames18/DashBoardKPI.git
cd DashBoardKPI/project

# 2. Создать .env в корне с DB_PASSWORD=postgres

# 3. Запустить контейнеры
docker compose up -d

# 4. Миграции + демо-данные (внутри контейнера)
docker compose exec server node run-migrations.js
docker compose exec server node seed-data.js

# 5. Фронтенд (локально, НЕ в Docker)
npm install
npm run dev
#                                                                   

### Вариант C — Через дамп БД

**Если на старом ПК уже есть данные** — снять дамп и восстановить на новом.

```bash
# На старом ПК:
pg_dump -U postgres -d service_kpi -F c -f backup.dump

# На новом ПК (после git clone):
psql -U postgres -c "CREATE DATABASE service_kpi;"
pg_restore -U postgres -d service_kpi --clean --if-exists backup.dump
# Миграции и seed НЕ нужны — БД уже готова
```

---

## 👤 Default accounts

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@service.ru | admin123 |
| **User** | user@service.ru | user123 |

---

## 📝 All commands

| Command | What it does |
|---------|-------------|
| `npm run dev` | Start the frontend (website) — go to http://localhost:5173 |
| `npm run dev:server` | Start the backend (server API) — runs on port 3001 |
| `npm run build` | Build the project for production |
| `npm run typecheck` | Check for TypeScript errors |
| `npm run lint` | Check code style with ESLint |
| `npm run test` | Run automated tests |
| `npm run migrate` | Create/update database tables |
| `npm run seed` | Fill database with demo data |
| `npm run test` (в server/) | Run 16 API tests with vitest |
| `docker compose up -d` | Start PostgreSQL + server in containers |
| `docker compose down` | Stop and remove containers |
| `docker compose exec server node run-migrations.js` | Run migrations in Docker |
| `docker compose exec server node seed-data.js` | Seed data in Docker |

---

## 📖 API Documentation

When the backend is running, open:  
**http://localhost:3001/api-docs**

This shows the **Swagger UI** — an interactive documentation where you can see all API endpoints and even test them directly from the browser.

---

## 📄 License

MIT — free to use, modify, and distribute.

---

<div align="center">
  <sub>Built with ❤️ by <b>kikgames18</b> — Diploma project</sub>
</div>
