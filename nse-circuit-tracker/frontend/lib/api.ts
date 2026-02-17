const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function fetchAPI<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || `API Error: ${res.status}`);
  }
  return res.json();
}

// Types
export interface CircuitHit {
  id?: number;
  symbol: string;
  companyName: string;
  date: string;
  circuitType: 'UPPER' | 'LOWER';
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

export interface DateSummary {
  date: string;
  totalStocks: number;
  upperCircuits: number;
  lowerCircuits: number;
}

// API functions
export async function fetchAvailableDates() {
  return fetchAPI<{
    dates: string[];
    earliest: string | null;
    latest: string | null;
    totalDays: number;
    summaries: DateSummary[];
  }>('/api/dates');
}

export async function fetchCircuits(date: string, type?: string, bandPercent?: number[], minVolume?: number) {
  const params = new URLSearchParams({ date });
  if (type && type !== 'all') params.set('type', type);
  if (bandPercent?.length) params.set('bandPercent', bandPercent.join(','));
  if (minVolume) params.set('minVolume', String(minVolume));
  return fetchAPI<{
    date: string;
    summary: { totalStocks: number; upperCircuits: number; lowerCircuits: number };
    circuits: CircuitHit[];
  }>(`/api/circuits?${params}`);
}

export async function searchTickers(query: string) {
  return fetchAPI<{
    results: {
      symbol: string;
      companyName: string;
      circuitHits: CircuitHit[];
      datesWithCircuits: string[];
      totalHits: number;
    }[];
  }>(`/api/search?q=${encodeURIComponent(query)}`);
}

export async function fetchTickerHistory(symbol: string) {
  return fetchAPI<{
    symbol: string;
    companyName: string;
    history: CircuitHit[];
    totalHits: number;
    upperCircuits: number;
    lowerCircuits: number;
    firstDate: string;
    lastDate: string;
  }>(`/api/ticker/${encodeURIComponent(symbol)}`);
}

export async function fetchStats(from?: string, to?: string) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const qs = params.toString();
  return fetchAPI<{
    totalCircuitDays: number;
    totalUpperCircuits: number;
    totalLowerCircuits: number;
    mostFrequentCircuits: { symbol: string; companyName: string; count: number }[];
    byDate: DateSummary[];
  }>(`/api/stats${qs ? `?${qs}` : ''}`);
}

export async function triggerCollection(date?: string) {
  const params = date ? `?date=${date}` : '';
  return fetchAPI<{ status: string; jobId: string }>(`/api/collect${params}`, { method: 'POST' });
}

export async function fetchJobStatus(jobId: string) {
  return fetchAPI<{
    status: string;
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
  }>(`/api/status/${jobId}`);
}

export async function fetchCollectionLogs() {
  return fetchAPI<{
    logs: {
      id: number;
      date: string;
      status: string;
      totalStocks: number;
      upperCircuits: number;
      lowerCircuits: number;
      startedAt: string;
      completedAt?: string;
      errorMessage?: string;
    }[];
  }>('/api/collection-logs');
}

export async function fetchAllSymbols() {
  return fetchAPI<{ symbols: { symbol: string; company_name: string }[] }>('/api/symbols');
}

export function createWebSocket(): WebSocket | null {
  const wsUrl = (API_BASE || 'http://localhost:3001').replace(/^http/, 'ws') + '/ws';
  try {
    return new WebSocket(wsUrl);
  } catch {
    return null;
  }
}
