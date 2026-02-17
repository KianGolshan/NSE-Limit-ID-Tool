import { getDatabase } from './schema';
import type { CircuitHit, PriceBand, DailyPrice, CollectionLog, DateSummary } from '../../shared-types';

// ── Price Bands ──

export function insertPriceBands(bands: PriceBand[]): void {
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO price_bands (symbol, series, band_percentage, date_downloaded)
    VALUES (?, ?, ?, ?)
  `);
  const tx = db.transaction(() => {
    for (const b of bands) {
      stmt.run(b.symbol, b.series, b.bandPercentage, b.dateDownloaded);
    }
  });
  tx();
}

export function getPriceBandsForDate(date: string): PriceBand[] {
  const db = getDatabase();
  const rows = db.prepare(`SELECT * FROM price_bands WHERE date_downloaded = ?`).all(date) as any[];
  return rows.map(r => ({
    symbol: r.symbol,
    series: r.series,
    bandPercentage: r.band_percentage,
    dateDownloaded: r.date_downloaded,
  }));
}

// ── Daily Prices ──

export function insertDailyPrices(prices: DailyPrice[]): void {
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO daily_prices (symbol, company_name, date, prev_close, open, high, low, close, volume)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const tx = db.transaction(() => {
    for (const p of prices) {
      stmt.run(p.symbol, p.companyName, p.date, p.prevClose, p.open, p.high, p.low, p.close, p.volume);
    }
  });
  tx();
}

// ── Circuit Hits ──

export function insertCircuitHits(hits: CircuitHit[]): void {
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO circuit_hits
    (symbol, company_name, date, circuit_type, close_price, prev_close, change_percent, band_percent, volume, upper_circuit_limit, lower_circuit_limit, high_price, low_price)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const tx = db.transaction(() => {
    for (const h of hits) {
      stmt.run(
        h.symbol, h.companyName, h.date, h.circuitType,
        h.closePrice, h.prevClose, h.changePercent, h.bandPercent,
        h.volume, h.upperCircuitLimit, h.lowerCircuitLimit,
        h.highPrice, h.lowPrice
      );
    }
  });
  tx();
}

export function getCircuitHitsForDate(date: string, type?: string): CircuitHit[] {
  const db = getDatabase();
  let query = `SELECT * FROM circuit_hits WHERE date = ?`;
  const params: any[] = [date];
  if (type && type !== 'all') {
    query += ` AND circuit_type = ?`;
    params.push(type.toUpperCase());
  }
  query += ` ORDER BY change_percent DESC`;
  const rows = db.prepare(query).all(...params) as any[];
  return rows.map(mapCircuitHitRow);
}

export function getCircuitHitsForSymbol(symbol: string): CircuitHit[] {
  const db = getDatabase();
  const rows = db.prepare(
    `SELECT * FROM circuit_hits WHERE symbol = ? ORDER BY date DESC`
  ).all(symbol) as any[];
  return rows.map(mapCircuitHitRow);
}

export function searchCircuitHits(query: string): { symbol: string; companyName: string; hits: CircuitHit[] }[] {
  const db = getDatabase();
  const pattern = `%${query}%`;
  const rows = db.prepare(`
    SELECT * FROM circuit_hits
    WHERE symbol LIKE ? OR company_name LIKE ?
    ORDER BY date DESC
    LIMIT 500
  `).all(pattern, pattern) as any[];

  const grouped: Record<string, { companyName: string; hits: CircuitHit[] }> = {};
  for (const row of rows) {
    const hit = mapCircuitHitRow(row);
    if (!grouped[hit.symbol]) {
      grouped[hit.symbol] = { companyName: hit.companyName, hits: [] };
    }
    grouped[hit.symbol].hits.push(hit);
  }

  return Object.entries(grouped).map(([symbol, data]) => ({
    symbol,
    companyName: data.companyName,
    hits: data.hits,
  }));
}

export function getAllSymbols(): { symbol: string; companyName: string }[] {
  const db = getDatabase();
  return db.prepare(`
    SELECT DISTINCT symbol, company_name FROM circuit_hits ORDER BY symbol
  `).all() as any[];
}

// ── Available Dates ──

export function getAvailableDates(): string[] {
  const db = getDatabase();
  const rows = db.prepare(
    `SELECT DISTINCT date FROM data_collection_log WHERE status = 'SUCCESS' ORDER BY date DESC`
  ).all() as any[];
  return rows.map(r => r.date);
}

export function getDateSummaries(from?: string, to?: string): DateSummary[] {
  const db = getDatabase();
  let query = `SELECT date, total_stocks, upper_circuits, lower_circuits FROM data_collection_log WHERE status = 'SUCCESS'`;
  const params: any[] = [];
  if (from) {
    query += ` AND date >= ?`;
    params.push(from);
  }
  if (to) {
    query += ` AND date <= ?`;
    params.push(to);
  }
  query += ` ORDER BY date DESC`;
  const rows = db.prepare(query).all(...params) as any[];
  return rows.map(r => ({
    date: r.date,
    totalStocks: r.total_stocks || 0,
    upperCircuits: r.upper_circuits || 0,
    lowerCircuits: r.lower_circuits || 0,
  }));
}

// ── Stats ──

export function getStats(from?: string, to?: string) {
  const db = getDatabase();
  let dateFilter = '';
  const params: any[] = [];
  if (from) { dateFilter += ` AND date >= ?`; params.push(from); }
  if (to) { dateFilter += ` AND date <= ?`; params.push(to); }

  const totals = db.prepare(`
    SELECT
      COUNT(DISTINCT date) as total_days,
      SUM(CASE WHEN circuit_type = 'UPPER' THEN 1 ELSE 0 END) as upper_total,
      SUM(CASE WHEN circuit_type = 'LOWER' THEN 1 ELSE 0 END) as lower_total
    FROM circuit_hits WHERE 1=1 ${dateFilter}
  `).get(...params) as any;

  const frequent = db.prepare(`
    SELECT symbol, company_name, COUNT(*) as count
    FROM circuit_hits WHERE 1=1 ${dateFilter}
    GROUP BY symbol
    ORDER BY count DESC
    LIMIT 20
  `).all(...params) as any[];

  const byDate = db.prepare(`
    SELECT
      date,
      SUM(CASE WHEN circuit_type = 'UPPER' THEN 1 ELSE 0 END) as upper_circuits,
      SUM(CASE WHEN circuit_type = 'LOWER' THEN 1 ELSE 0 END) as lower_circuits,
      COUNT(*) as total
    FROM circuit_hits WHERE 1=1 ${dateFilter}
    GROUP BY date
    ORDER BY date DESC
  `).all(...params) as any[];

  return {
    totalCircuitDays: totals?.total_days || 0,
    totalUpperCircuits: totals?.upper_total || 0,
    totalLowerCircuits: totals?.lower_total || 0,
    mostFrequentCircuits: frequent.map(f => ({
      symbol: f.symbol,
      companyName: f.company_name,
      count: f.count,
    })),
    byDate: byDate.map(d => ({
      date: d.date,
      totalStocks: d.total,
      upperCircuits: d.upper_circuits,
      lowerCircuits: d.lower_circuits,
    })),
  };
}

// ── Collection Log ──

export function insertCollectionLog(log: CollectionLog): void {
  const db = getDatabase();
  db.prepare(`
    INSERT OR REPLACE INTO data_collection_log
    (date, status, total_stocks, upper_circuits, lower_circuits, started_at, completed_at, error_message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    log.date, log.status, log.totalStocks, log.upperCircuits,
    log.lowerCircuits, log.startedAt, log.completedAt || null, log.errorMessage || null
  );
}

export function getCollectionLogs(): CollectionLog[] {
  const db = getDatabase();
  const rows = db.prepare(
    `SELECT * FROM data_collection_log ORDER BY date DESC LIMIT 30`
  ).all() as any[];
  return rows.map(r => ({
    id: r.id,
    date: r.date,
    status: r.status,
    totalStocks: r.total_stocks,
    upperCircuits: r.upper_circuits,
    lowerCircuits: r.lower_circuits,
    startedAt: r.started_at,
    completedAt: r.completed_at,
    errorMessage: r.error_message,
  }));
}

export function getCollectionLogForDate(date: string): CollectionLog | undefined {
  const db = getDatabase();
  const row = db.prepare(`SELECT * FROM data_collection_log WHERE date = ?`).get(date) as any;
  if (!row) return undefined;
  return {
    id: row.id,
    date: row.date,
    status: row.status,
    totalStocks: row.total_stocks,
    upperCircuits: row.upper_circuits,
    lowerCircuits: row.lower_circuits,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    errorMessage: row.error_message,
  };
}

// ── Helpers ──

function mapCircuitHitRow(row: any): CircuitHit {
  return {
    id: row.id,
    symbol: row.symbol,
    companyName: row.company_name,
    date: row.date,
    circuitType: row.circuit_type,
    closePrice: row.close_price,
    prevClose: row.prev_close,
    changePercent: row.change_percent,
    bandPercent: row.band_percent,
    volume: row.volume,
    upperCircuitLimit: row.upper_circuit_limit,
    lowerCircuitLimit: row.lower_circuit_limit,
    highPrice: row.high_price,
    lowPrice: row.low_price,
  };
}
