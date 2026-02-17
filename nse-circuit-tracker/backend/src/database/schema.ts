import Database from 'better-sqlite3';
import path from 'path';
import { config } from '../config';

let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!db) {
    const dbPath = path.resolve(config.databasePath);
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function initializeDatabase(): void {
  const db = getDatabase();

  db.exec(`
    CREATE TABLE IF NOT EXISTS price_bands (
      symbol TEXT NOT NULL,
      series TEXT NOT NULL,
      band_percentage REAL NOT NULL,
      date_downloaded DATE NOT NULL,
      PRIMARY KEY (symbol, date_downloaded)
    );

    CREATE TABLE IF NOT EXISTS daily_prices (
      symbol TEXT NOT NULL,
      company_name TEXT,
      date DATE NOT NULL,
      prev_close REAL NOT NULL,
      open REAL NOT NULL,
      high REAL NOT NULL,
      low REAL NOT NULL,
      close REAL NOT NULL,
      volume INTEGER NOT NULL,
      PRIMARY KEY (symbol, date)
    );

    CREATE TABLE IF NOT EXISTS circuit_hits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      symbol TEXT NOT NULL,
      company_name TEXT,
      date DATE NOT NULL,
      circuit_type TEXT NOT NULL,
      close_price REAL NOT NULL,
      prev_close REAL NOT NULL,
      change_percent REAL NOT NULL,
      band_percent REAL NOT NULL,
      volume INTEGER NOT NULL,
      upper_circuit_limit REAL,
      lower_circuit_limit REAL,
      high_price REAL,
      low_price REAL,
      UNIQUE(symbol, date, circuit_type)
    );

    CREATE TABLE IF NOT EXISTS data_collection_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date DATE NOT NULL UNIQUE,
      status TEXT NOT NULL,
      total_stocks INTEGER,
      upper_circuits INTEGER,
      lower_circuits INTEGER,
      started_at TIMESTAMP,
      completed_at TIMESTAMP,
      error_message TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_circuit_hits_date ON circuit_hits(date);
    CREATE INDEX IF NOT EXISTS idx_circuit_hits_symbol ON circuit_hits(symbol);
    CREATE INDEX IF NOT EXISTS idx_circuit_hits_type ON circuit_hits(circuit_type);
    CREATE INDEX IF NOT EXISTS idx_daily_prices_date ON daily_prices(date);
  `);

  console.log('Database initialized successfully');
}

export function resetDatabase(): void {
  const db = getDatabase();
  db.exec(`
    DROP TABLE IF EXISTS circuit_hits;
    DROP TABLE IF EXISTS daily_prices;
    DROP TABLE IF EXISTS price_bands;
    DROP TABLE IF EXISTS data_collection_log;
  `);
  initializeDatabase();
  console.log('Database reset successfully');
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}
