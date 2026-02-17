# NSE Circuit Tracker

A full-stack web application that automatically tracks Indian stocks closing at their upper or lower circuit limits on the National Stock Exchange (NSE). It downloads official NSE data daily, detects which stocks hit their regulatory price band limits at market close, and presents everything through an interactive analytics dashboard.

**Created by [Kian Golshan](https://github.com/kiangolshan)**

---

## What Are Circuit Limits?

NSE imposes mandatory daily price band limits on every listed stock to curb excessive volatility. Each stock is assigned a band of **2%, 5%, 10%, or 20%** based on criteria set by SEBI. The stock's price cannot move beyond this percentage from the previous day's close.

When a stock **closes at its maximum allowed price** for the day, it has hit an **upper circuit** — typically a sign of extreme bullish demand with no sellers. When it **closes at its minimum**, it has hit a **lower circuit** — indicating panic selling with no buyers.

This tool identifies exactly which stocks closed at these limits each trading day, stores the data historically, and lets you analyze patterns over time.

## How It Works

The system runs a **5-step automated pipeline** that completes in under 10 seconds:

1. **Download Price Bands** — Fetches the official `sec_list` CSV from NSE Archives containing each stock's assigned band percentage (2%, 5%, 10%, or 20%)
2. **Download Bhavcopy** — Fetches the daily `sec_bhavdata_full` CSV containing OHLCV (Open, High, Low, Close, Volume) data for every traded stock in a single file
3. **Cross-Reference** — Matches each EQ-series stock with its price band and calculates the upper/lower circuit limits: `prevClose * (1 +/- band%/100)`
4. **Detect Circuit Hits** — A stock is flagged as hitting a circuit only if **both conditions** are met:
   - Its close price equals the calculated circuit limit (within ₹0.10 tolerance for rounding)
   - Its close price equals the day's high (upper circuit) or the day's low (lower circuit), confirming it stayed locked at the limit through close
5. **Store & Serve** — Results are persisted in SQLite and instantly available through the REST API and dashboard

The bhavcopy approach processes all ~2,400 EQ stocks from a single CSV download rather than making thousands of individual API calls, making collection nearly instant.

## Features

### Interactive Dashboard
- **Date selector** with all available data dates highlighted
- **Summary cards** showing upper circuits, lower circuits, total stocks analyzed
- **Sortable, paginated data table** with inline quick-filter
- **Filter controls** — filter by circuit type (upper/lower/both), band percentage (2%, 5%, 10%, 20%), and minimum volume
- **CSV export** of any filtered view

### Search
- **Live search bar** with autocomplete — type a ticker symbol (e.g., `RELIANCE`) or company name
- Results show all historical circuit hits for matching stocks
- Click through to detailed ticker pages

### Ticker Detail Pages
- Per-stock view showing every date that stock hit a circuit
- **Bar chart timeline** of circuit hits color-coded by type (green = upper, red = lower)
- Statistics: total hits, upper vs lower breakdown, date range

### Analytics
- **Daily circuit count line chart** — trend of upper vs lower circuits over time
- **Pie chart** — overall upper vs lower ratio
- **Top circuit hitters** — horizontal bar chart of stocks hitting circuits most frequently
- **Date range filtering** for all analytics

### Data Collection Monitor
- **Manual trigger** — pick any trading date and collect data on demand
- **Real-time progress bar** with WebSocket updates during collection
- **Collection history log** — status, stock counts, and timestamps for every run
- **Automated scheduling** — cron job runs at 7:00 PM IST every weekday (after NSE publishes daily data)

### CLI Tools
- `npm run collect` — run collection for today (or a specific date)
- `npm run backfill -- --from=2026-01-01 --to=2026-02-13` — bulk-collect a date range
- `npm run db:export` — export all data to JSON
- `npm run db:reset` — wipe and reinitialize the database

## Use Cases

- **Momentum traders** — Identify stocks consistently hitting upper circuits as potential breakout candidates
- **Risk management** — Spot stocks repeatedly hitting lower circuits that may be in distress
- **Pattern recognition** — Find stocks that cycle between upper and lower circuits (volatile small-caps)
- **Market sentiment** — Track daily upper vs lower circuit counts as a broad market health indicator
- **Backtesting** — Build historical datasets of circuit hits for quantitative strategies
- **Regulatory research** — Analyze how different band percentages affect circuit frequency across sectors

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js, TypeScript, Express.js |
| **Database** | SQLite via better-sqlite3 |
| **Data Sources** | NSE Archives (sec_list CSV, bhavcopy CSV) |
| **Scheduler** | node-cron (7 PM IST, Mon-Fri) |
| **Real-time** | WebSocket (ws) |
| **Frontend** | Next.js 14 (App Router), React 18 |
| **Styling** | Tailwind CSS |
| **Tables** | TanStack Table v8 |
| **Charts** | Recharts |
| **Data Fetching** | TanStack Query v5 |
| **Date Handling** | date-fns |

## Getting Started

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
cd nse-circuit-tracker

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### Running

```bash
# Terminal 1 — Backend API (port 3001)
cd backend && npm run dev

# Terminal 2 — Frontend Dashboard (port 3000)
cd frontend && npm run dev
```

Open **http://localhost:3000** in your browser.

To populate data, go to the **Analytics** page, scroll to **Data Collection**, pick a recent trading date, and click **Collect Data**. It takes about 5 seconds.

### Docker

```bash
docker-compose up
```

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/dates` | All dates with collected data |
| `GET` | `/api/circuits?date=YYYY-MM-DD&type=upper\|lower\|all` | Circuit hits for a specific date |
| `GET` | `/api/search?q=QUERY` | Search stocks by ticker or company name |
| `GET` | `/api/ticker/:symbol` | Full circuit history for a specific stock |
| `GET` | `/api/stats?from=&to=` | Aggregate statistics and trends |
| `POST` | `/api/collect?date=YYYY-MM-DD` | Trigger data collection for a date |
| `GET` | `/api/status/:jobId` | Poll collection job progress |
| `GET` | `/api/collection-logs` | History of all collection runs |
| `GET` | `/api/symbols` | All symbols that have hit circuits |
| `WS` | `/ws` | WebSocket for real-time collection progress |

## Circuit Detection Logic

```
Given:
  bandPercentage = price band from sec_list (2, 5, 10, or 20)
  prevClose      = previous trading day's closing price
  close          = today's closing price
  high           = today's intraday high
  low            = today's intraday low
  tolerance      = ₹0.10 (for tick-size rounding)

Calculate limits:
  upperLimit = round(prevClose * (1 + bandPercentage / 100), 2)
  lowerLimit = round(prevClose * (1 - bandPercentage / 100), 2)

Upper circuit hit:
  close >= (upperLimit - tolerance)  AND  |close - high| <= tolerance

Lower circuit hit:
  close <= (lowerLimit + tolerance)  AND  |close - low| <= tolerance
```

Both conditions are required. The first confirms the stock reached the regulatory limit. The second confirms it **stayed locked at that limit through market close** (not just an intraday touch).

## Environment Variables

**Backend** (`backend/.env`):
```env
PORT=3001                    # API server port
DATABASE_PATH=./circuit_tracker.db  # SQLite database path
CRON_SCHEDULE=0 19 * * 1-5  # Daily collection schedule (7 PM IST, weekdays)
```

**Frontend** (`frontend/.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:3001  # Backend API URL
```

## Project Structure

```
nse-circuit-tracker/
├── backend/
│   ├── src/
│   │   ├── index.ts                 # Express server, cron scheduler, WebSocket
│   │   ├── cli.ts                   # CLI commands (collect, backfill, db-init, etc.)
│   │   ├── config.ts                # Environment configuration
│   │   ├── scheduler/
│   │   │   └── dailyCollector.ts    # Collection orchestrator with progress tracking
│   │   ├── downloaders/
│   │   │   ├── priceBandDownloader.ts  # Downloads sec_list CSV from NSE
│   │   │   └── bhavCopyDownloader.ts   # Downloads bhavcopy CSV (all stock OHLCV)
│   │   ├── parsers/
│   │   │   └── priceBandParser.ts   # Parses price band CSV into symbol-band map
│   │   ├── detectors/
│   │   │   └── circuitDetector.ts   # Core circuit detection algorithm
│   │   ├── database/
│   │   │   ├── schema.ts           # SQLite table definitions and initialization
│   │   │   └── repository.ts       # Data access layer (queries, inserts, search)
│   │   ├── api/routes/
│   │   │   ├── circuits.ts         # /api/dates, /api/circuits
│   │   │   ├── search.ts           # /api/search, /api/symbols
│   │   │   ├── ticker.ts           # /api/ticker/:symbol
│   │   │   ├── stats.ts            # /api/stats
│   │   │   └── collect.ts          # /api/collect, /api/status, /api/collection-logs
│   │   └── reporters/
│   │       └── reportGenerator.ts  # CSV/text report generation
│   ├── data/price-bands/           # Downloaded CSV cache
│   └── circuit_tracker.db          # SQLite database (auto-created)
├── frontend/
│   ├── app/
│   │   ├── layout.tsx              # App shell with navigation
│   │   ├── page.tsx                # Main dashboard (date selector, filters, table)
│   │   ├── search/page.tsx         # Search page with live autocomplete
│   │   ├── ticker/[symbol]/page.tsx # Per-stock detail with chart and history
│   │   └── analytics/page.tsx      # Analytics charts + data collection monitor
│   ├── components/
│   │   ├── SummaryCards.tsx         # Stat cards (upper, lower, total)
│   │   ├── DateSelector.tsx        # Date dropdown with available dates
│   │   ├── CircuitTable.tsx        # Sortable/paginated TanStack Table
│   │   ├── SearchBar.tsx           # Live search with autocomplete dropdown
│   │   ├── Filters/FilterBar.tsx   # Circuit type, band %, volume filters
│   │   └── Charts/
│   │       └── TickerHistoryChart.tsx  # Bar chart for per-stock circuit timeline
│   └── lib/
│       ├── api.ts                  # API client functions + WebSocket helper
│       └── utils.ts                # Formatting (currency, percent, volume)
├── shared/types/index.ts           # Shared TypeScript interfaces
├── docker-compose.yml
└── README.md
```

## Database Schema

Four tables in SQLite:

- **`price_bands`** — Daily band percentages per symbol from NSE sec_list
- **`daily_prices`** — OHLCV data from bhavcopy for every EQ stock
- **`circuit_hits`** — Detected circuit events with prices, limits, and change percentages
- **`data_collection_log`** — Audit trail of every collection run (status, counts, timestamps)

## License

MIT

## Author

**Kian Golshan** — Design, development, and architecture.
