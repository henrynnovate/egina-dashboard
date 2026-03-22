# Egina Wells Dashboard

A Next.js dashboard for monitoring well performance across three operational views:

- Production KPI View
- Well Health View
- Well Integrity View

## Highlights

- Shared dashboard UI component to avoid duplicated page logic
- Typed CSV data access layer with server-side in-memory caching
- Keyboard-accessible well cards and modal dialog behavior
- Loading, empty, and error states with retry actions
- Search/filter by well ID and in-page metric help definitions
- Baseline telemetry helpers for analytics and error tracking

## Run Locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Quality Commands

```bash
npm run lint
npx tsc --noEmit
npm run build
npm run test:e2e
```

## API Endpoints

- `GET /api/wells`
  - Returns summarized well cards and color-coded status fields
- `GET /api/well-metrics?wellId=<id>`
  - Returns detailed metrics for a selected well

Both endpoints use cache headers and read through a shared data access layer in `lib/well-data.ts`.

## Project Structure

- `app/`: routes and API handlers
- `components/`: reusable UI building blocks
- `lib/`: constants, telemetry, data access helpers
- `tests/e2e/`: Playwright end-to-end tests
- `.github/workflows/ci.yml`: CI checks for lint, typecheck, build, and e2e tests

## Notes

- Source data is currently CSV (`data.csv`).
- Database libraries exist in dependencies but are not yet used by runtime routes.
- Telemetry in `lib/telemetry.ts` is a lightweight baseline and can be connected to GA/Sentry providers.
