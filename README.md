# Dengue Outbreak Forecasting Dashboard — 64 Districts (Client)

Next.js + React + Tailwind CSS + Leaflet dashboard for 1-week-ahead district dengue forecasting across all 64 districts of Bangladesh.

## Features

- **Interactive 64-District Map (`BangladeshMap.tsx`):** Leaflet + Esri Dark Gray / Satellite / Minimal modes, 6-step choropleth heat scale, Forecast vs Observed switcher, division-to-district drill-down, and zoom-aware district labels.
- **District Card & Explainability:** Fixed 50/50 Blend split (`GBM-log (+transfer): 50%` + `Persistence: 50%`), top-7 TreeSHAP feature drivers (`GET /shap`) with causality disclaimer, 1-page printable PDF report, 2025/2026 trend chart switcher (`TimeseriesChart.tsx`), and sensitivity What-if simulator (`WhatIfSimulator.tsx`).
- **64-District Explorer & Model Benchmarks:** Filterable/sortable 64-district comparison table (`DistrictExplorer.tsx`) and 2025 held-out model benchmark comparison + honest caveats (`ModelIntelligence.tsx`).
- **Authentication & Web Push Alerts:** Better Auth + Prisma 7 (PostgreSQL) user accounts (`/login`), saved user district, and PWA Web Push notifications (`/api/push/subscribe`, `/api/push/notify`).
- **Offline Snapshot Fallback:** Loads `public/offline-snapshot.json` automatically if the FastAPI backend is unreachable.

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/dengue_db?schema=public
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-vapid-public-key
VAPID_PRIVATE_KEY=your-vapid-private-key
VAPID_SUBJECT=mailto:admin@example.com
PUSH_CRON_SECRET=replace-with-a-random-cron-secret
```

## Run Locally

```bash
npm install
npx prisma generate --config prisma7.config.ts
npx prisma db push --config prisma7.config.ts
npm run dev
```

Open `http://localhost:3000` (with `Dengue-prediction-server` running on port `8000`, or offline using `public/offline-snapshot.json`).
