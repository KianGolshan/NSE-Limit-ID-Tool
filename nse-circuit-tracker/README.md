# NSE Circuit Tracker

Automated daily data collection and interactive dashboard for tracking Indian stocks closing at their upper or lower circuit limits (price bands) on NSE.

## Features

- **Automated Daily Collection**: Cron job runs at 7 PM IST (Monday-Friday) to download NSE price band data, fetch stock prices, and detect circuit hits
- **Circuit Detection**: Identifies stocks closing at upper/lower circuit limits using price band percentages (2%, 5%, 10%, 20%)
- **Interactive Dashboard**: Date selector, summary cards, sortable/filterable table with pagination
- **Search**: Live search by ticker symbol or company name with autocomplete
- **Ticker Detail Pages**: Historical circuit hit timeline, charts, and statistics for individual stocks
- **Analytics**: Daily circuit count trends, upper vs lower breakdown, most frequent circuit hitters
- **Data Collection Monitor**: Real-time progress tracking, manual trigger, collection history
- **Export**: CSV export of filtered circuit data
- **WebSocket Updates**: Real-time progress during data collection

## Tech Stack

**Backend**: Node.js, TypeScript, Express, SQLite (better-sqlite3), stock-nse-india, node-cron
**Frontend**: Next.js 14, React 18, Tailwind CSS, TanStack Table, TanStack Query, Recharts, Fuse.js

## Quick Start

### Prerequisites
- Node.js 18+
- npm

### Setup

```bash
# Install all dependencies
cd backend && npm install
cd ../frontend && npm install

# Initialize the database
cd ../backend && npm run db:init
```

### Development

```bash
# Terminal 1 - Backend (port 3001)
cd backend && npm run dev

# Terminal 2 - Frontend (port 3000)
cd frontend && npm run dev
```

Open http://localhost:3000

### CLI Commands

```bash
# Manual data collection for today
cd backend && npm run collect

# Collection for specific date
npm run collect -- --date=2026-01-28

# Backfill date range
npm run backfill -- --from=2026-01-01 --to=2026-01-28

# Database management
npm run db:init      # Initialize tables
npm run db:reset     # Drop and recreate tables
npm run db:export    # Export to JSON
```

### Docker

```bash
docker-compose up
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/dates` | Available dates with data |
| GET | `/api/circuits?date=YYYY-MM-DD&type=upper\|lower\|all` | Circuit hits for date |
| GET | `/api/search?q=QUERY` | Search tickers/companies |
| GET | `/api/ticker/:symbol` | Circuit history for ticker |
| GET | `/api/stats?from=&to=` | Statistics and trends |
| POST | `/api/collect?date=YYYY-MM-DD` | Trigger manual collection |
| GET | `/api/status/:jobId` | Collection job status |
| GET | `/api/collection-logs` | Collection history |
| GET | `/api/symbols` | All symbols with circuit hits |

## Circuit Detection Logic

1. Download `sec_list_DDMMYYYY.csv` from NSE containing price band percentages
2. For each EQ stock, fetch previous close, OHLCV data
3. Calculate limits: `upperLimit = prevClose * (1 + band%/100)`, `lowerLimit = prevClose * (1 - band%/100)`
4. Detect upper circuit: close >= upperLimit (within ₹0.10 tolerance) AND close == high
5. Detect lower circuit: close <= lowerLimit (within ₹0.10 tolerance) AND close == low

## Environment Variables

**Backend** (`backend/.env`):
```
PORT=3001
DATABASE_PATH=./circuit_tracker.db
NSE_API_DELAY=2000
CRON_SCHEDULE=0 19 * * 1-5
```

**Frontend** (`frontend/.env.local`):
```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Project Structure

```
nse-circuit-tracker/
├── backend/
│   ├── src/
│   │   ├── index.ts              # Express server + cron + WebSocket
│   │   ├── cli.ts                # CLI commands
│   │   ├── config.ts             # Configuration
│   │   ├── scheduler/            # Daily collection orchestrator
│   │   ├── downloaders/          # NSE file downloader
│   │   ├── parsers/              # Price band CSV parser
│   │   ├── api/                  # NSE client + REST routes
│   │   ├── detectors/            # Circuit detection engine
│   │   ├── database/             # SQLite schema + repository
│   │   └── reporters/            # Report/export generators
│   └── data/price-bands/         # Downloaded CSV files
├── frontend/
│   ├── app/
│   │   ├── page.tsx              # Main dashboard
│   │   ├── search/page.tsx       # Search page
│   │   ├── ticker/[symbol]/      # Ticker detail page
│   │   └── analytics/page.tsx    # Analytics + collection monitor
│   ├── components/               # React components
│   └── lib/                      # API client + utilities
├── shared/types/                 # Shared TypeScript types
├── docker-compose.yml
└── README.md
```
