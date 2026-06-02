<div align="center">
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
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
  - [Step 1: Install Node.js](#step-1-install-nodejs)
  - [Step 2: Install PostgreSQL](#step-2-install-postgresql)
  - [Step 3: Set up the database](#step-3-set-up-the-database)
  - [Step 4: Configure the project](#step-4-configure-the-project)
  - [Step 5: Install dependencies](#step-5-install-dependencies)
  - [Step 6: Run migrations](#step-6-run-migrations)
  - [Step 7: Load demo data](#step-7-load-demo-data-optional)
  - [Step 8: Start the application](#step-8-start-the-application)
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

### Step 1: Install Node.js

This project requires **Node.js version 20 or higher**.

1. Go to [nodejs.org](https://nodejs.org)
2. Download the **LTS** version (20.x or higher)
3. Run the installer — just click "Next" all the way
4. After installation, open **Command Prompt** (cmd) or **PowerShell** and type:
   ```bash
   node --version
   ```
   You should see something like `v20.x.x`

### Step 2: Install PostgreSQL

This project requires **PostgreSQL 15 or higher**.

1. Go to [postgresql.org/download](https://www.postgresql.org/download/)
2. Download the installer for Windows
3. During installation:
   - Set password for the `postgres` user (remember it!)
   - Leave default port **5432**
   - Make sure to install **pgAdmin** (GUI tool)
4. After installation, search for **pgAdmin** and open it
5. Connect to the server using the password you set

### Step 3: Set up the database

1. Open **pgAdmin**
2. Right-click on **Databases** → **Create** → **Database**
3. Name: `service_kpi`
4. Save

Or via command line (if you know how):
```bash
createdb -U postgres service_kpi
```

### Step 4: Configure the project

1. Open the project folder (`DashBoardKPI`)
2. Navigate to `server` folder
3. Find the file `.env.example`
4. **Make a copy** and rename it to `.env`
5. Open `.env` in any text editor (Notepad, VS Code)
6. It should look like this:

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=service_kpi
DB_USER=postgres
DB_PASSWORD=123
JWT_SECRET=your-secret-key-change-in-production
PORT=3001
```

7. Change `DB_PASSWORD` to the password you set during PostgreSQL installation
8. Save the file

### Step 5: Install dependencies

Open **Command Prompt** (cmd) or **PowerShell** in the project folder and run:

```bash
# Install frontend dependencies
npm install

# Go to server folder and install backend dependencies
cd server
npm install
cd ..
```

This will download all required libraries. Wait for it to finish (may take 1-2 minutes).

### Step 6: Run migrations

Migrations create all the necessary tables in the database:

```bash
npm run migrate
```

You should see something like:
```
Starting database migrations...
Connected to database: service_kpi

Running migration: Consolidated final schema...
OK: Consolidated final schema

Running migration: Add phone column to profiles...
OK: Add phone column to profiles

...and so on

All migrations completed successfully.
Default admin: admin@service.ru / admin123
```

If you see errors like "already exists" — that's fine, it means the tables are already there.

### Step 7: Load demo data (optional)

To fill the database with sample data (orders, technicians, customers, etc.):

```bash
npm run seed
```

This creates:
- 8 technicians with Russian names
- 50+ orders with realistic data
- Customers with order history
- KPI targets with thresholds
- Revenue plan for the current year

### Step 8: Start the application

You need to run **two terminals** (two command prompts):

**Terminal 1 — Backend (server):**
```bash
npm run dev:server
```
Wait until you see: `Server running on port 3001`

**Terminal 2 — Frontend (client):**
```bash
npm run dev
```
This will open `http://localhost:5173` in your browser automatically.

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
