// Shared types for NSE Circuit Tracker

export interface PriceBand {
  symbol: string;
  series: string;
  bandPercentage: number;
  dateDownloaded: string;
}

export interface DailyPrice {
  symbol: string;
  companyName: string;
  date: string;
  prevClose: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type CircuitType = 'UPPER' | 'LOWER';

export interface CircuitHit {
  id?: number;
  symbol: string;
  companyName: string;
  date: string;
  circuitType: CircuitType;
  closePrice: number;
  prevClose: number;
  changePercent: number;
  bandPercent: number;
  volume: number;
  upperCircuitLimit: number;
  lowerCircuitLimit: number;
  highPrice: number;
  lowPrice: number;
}

export interface CollectionLog {
  id?: number;
  date: string;
  status: 'RUNNING' | 'SUCCESS' | 'FAILED';
  totalStocks: number;
  upperCircuits: number;
  lowerCircuits: number;
  startedAt: string;
  completedAt?: string;
  errorMessage?: string;
}

export interface DateSummary {
  date: string;
  totalStocks: number;
  upperCircuits: number;
  lowerCircuits: number;
}

export interface AvailableDatesResponse {
  dates: string[];
  earliest: string;
  latest: string;
  totalDays: number;
}

export interface CircuitsResponse {
  date: string;
  summary: {
    totalStocks: number;
    upperCircuits: number;
    lowerCircuits: number;
  };
  circuits: CircuitHit[];
}

export interface SearchResult {
  symbol: string;
  companyName: string;
  circuitHits: CircuitHit[];
  datesWithCircuits: string[];
}

export interface TickerHistory {
  symbol: string;
  companyName: string;
  history: CircuitHit[];
}

export interface StatsResponse {
  totalCircuitDays: number;
  totalUpperCircuits: number;
  totalLowerCircuits: number;
  mostFrequentCircuits: { symbol: string; companyName: string; count: number }[];
  byDate: DateSummary[];
}

export interface CollectionProgress {
  status: 'idle' | 'running' | 'completed' | 'failed';
  jobId?: string;
  progress: number;
  totalStocks: number;
  processedStocks: number;
  currentSymbol?: string;
  results?: {
    upperCircuits: number;
    lowerCircuits: number;
    totalProcessed: number;
    errors: number;
  };
  error?: string;
}
