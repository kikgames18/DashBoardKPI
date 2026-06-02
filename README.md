# Service Center KPI Dashboard

Full-stack analytics platform for managing and visualizing key performance indicators of a service center. Built with React + Vite + TypeScript frontend and Express + PostgreSQL backend.

## Features

- **KPI Dashboard** — revenue, average completion time, SLA compliance, technician utilization with period comparison (7d / 30d / 90d / 365d)
- **Detailed Analytics** — plan vs. actual by technician, revenue breakdown by device type, daily activity heatmap, customer ranking, order priority distribution
- **KPI Settings** — editable thresholds with inverse metric support, warning and critical boundaries
- **Order Management** — full CRUD with status tracking, attachments, feedback, SLA monitoring
- **Inventory Management** — stock tracking with zero-stock and minimum-stock highlighting
- **Technician Management** — specialization, hire date, performance metrics
- **Customer Management** — history, revenue, feedback
- **Integrations** — 1C export, Email reports, Webhooks, Google Sheets webhook
- **Backup & Restore** — full data export/import (orders, technicians, audit log, notifications)
- **Audit Log** — full change history with entity filtering
- **Export** — CSV, PDF, 1C formats
- **Role-based access** — admin and user roles

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, ApexCharts, Lucide Icons |
| Backend | Express, PostgreSQL (node-postgres), JWT auth, Swagger/OpenAPI |
| Testing | Vitest, React Testing Library, jsdom |

## Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- npm

### Setup

```bash
# 1. Install frontend dependencies
npm install

# 2. Install backend dependencies
cd server && npm install && cd ..

# 3. Configure database
cp server/.env.example server/.env
# Edit server/.env with your PostgreSQL connection settings

# 4. Run database migrations
npm run migrate

# 5. Seed demo data (optional)
npm run seed

# 6. Start development servers
npm run dev        # Frontend on :5173
npm run dev:server # Backend on :3001
```

### Default Credentials

- **Admin:** admin@service.ru / admin123
- **User:** user@service.ru / user123

## Project Structure

```
├── src/                 # Frontend source
│   ├── pages/           # Route pages (Dashboard, Analytics, Orders, etc.)
│   ├── components/      # Reusable UI components
│   │   ├── charts/      # Custom chart components (Bar, Donut, Pie, Line)
│   │   └── widgets/     # Dashboard widget components
│   ├── contexts/        # Auth, Theme, Toast providers
│   ├── lib/             # API client, KPI calculations, helpers
│   ├── hooks/           # Custom React hooks
│   ├── utils/           # Export utilities (CSV, PDF, 1C)
│   └── routes.tsx       # Application routing
├── server/              # Backend source
│   ├── routes/          # API route handlers
│   ├── middleware/       # Auth, file upload middleware
│   ├── migrations/      # Database migration scripts
│   ├── server.js        # Entry point
│   ├── db.js            # Database connection pool
│   └── auth.js          # JWT authentication logic
└── config files         # Vite, Tailwind, TypeScript, ESLint
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start frontend dev server |
| `npm run dev:server` | Start backend dev server |
| `npm run build` | Build for production |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run lint` | Run ESLint |
| `npm run test` | Run tests |
| `npm run migrate` | Run database migrations |
| `npm run seed` | Seed demo data |

## API Documentation

Swagger UI is available at `http://localhost:3001/api-docs` when the backend is running.

## License

MIT
