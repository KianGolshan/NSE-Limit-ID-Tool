import { format } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import { downloadPriceBandFile } from '../downloaders/priceBandDownloader';
import { downloadAndParseBhavCopy, type BhavCopyRecord } from '../downloaders/bhavCopyDownloader';
import { parsePriceBandFile } from '../parsers/priceBandParser';
import { detectCircuitsFromBhavCopy } from '../detectors/circuitDetector';
import {
  insertPriceBands,
  insertDailyPrices,
  insertCircuitHits,
  insertCollectionLog,
  getCollectionLogForDate,
} from '../database/repository';
import type { CollectionProgress, DailyPrice } from '../../shared-types';

// Active collection jobs
const activeJobs = new Map<string, CollectionProgress>();

export function getJobProgress(jobId: string): CollectionProgress | undefined {
  return activeJobs.get(jobId);
}

// Broadcast function for WebSocket updates
let broadcastFn: ((data: any) => void) | null = null;
export function setBroadcast(fn: (data: any) => void) {
  broadcastFn = fn;
}

function broadcast(data: any) {
  if (broadcastFn) broadcastFn(data);
}

export async function collectDataForDate(date: Date): Promise<{ jobId: string; progress: CollectionProgress }> {
  const dateStr = format(date, 'yyyy-MM-dd');
  const jobId = uuidv4();

  // Check if already collected
  const existing = getCollectionLogForDate(dateStr);
  if (existing && existing.status === 'SUCCESS') {
    console.log(`Data already collected for ${dateStr}`);
    const progress: CollectionProgress = {
      status: 'completed',
      jobId,
      progress: 100,
      totalStocks: existing.totalStocks,
      processedStocks: existing.totalStocks,
      results: {
        upperCircuits: existing.upperCircuits,
        lowerCircuits: existing.lowerCircuits,
        totalProcessed: existing.totalStocks,
        errors: 0,
      },
    };
    activeJobs.set(jobId, progress);
    return { jobId, progress };
  }

  const progress: CollectionProgress = {
    status: 'running',
    jobId,
    progress: 0,
    totalStocks: 0,
    processedStocks: 0,
  };
  activeJobs.set(jobId, progress);
  broadcast({ type: 'collection:start', jobId, date: dateStr });

  // Log start
  insertCollectionLog({
    date: dateStr,
    status: 'RUNNING',
    totalStocks: 0,
    upperCircuits: 0,
    lowerCircuits: 0,
    startedAt: new Date().toISOString(),
  });

  // Run collection (fast now - just 2 CSV downloads + in-memory processing)
  runCollection(date, dateStr, jobId, progress).catch(err => {
    console.error('Collection failed:', err);
    progress.status = 'failed';
    progress.error = err.message;
    activeJobs.set(jobId, progress);
    broadcast({ type: 'collection:error', jobId, error: err.message });
  });

  return { jobId, progress };
}

async function runCollection(
  date: Date,
  dateStr: string,
  jobId: string,
  progress: CollectionProgress
): Promise<void> {
  try {
    // Step 1: Download price band file (~1-2s)
    console.log(`[${dateStr}] Step 1: Downloading price band file...`);
    progress.progress = 10;
    broadcast({ type: 'collection:progress', jobId, progress: 10, step: 'Downloading price bands' });

    const filePath = await downloadPriceBandFile(date);

    // Step 2: Parse price bands
    console.log(`[${dateStr}] Step 2: Parsing price band file...`);
    progress.progress = 20;
    const priceBands = parsePriceBandFile(filePath, dateStr);

    // Store price bands
    insertPriceBands(Object.values(priceBands));

    // Step 3: Download bhavcopy (single CSV with ALL stock OHLCV data, ~2-3s)
    console.log(`[${dateStr}] Step 3: Downloading bhavcopy...`);
    progress.progress = 30;
    broadcast({ type: 'collection:progress', jobId, progress: 30, step: 'Downloading bhavcopy (all stock data)' });

    const bhavData = await downloadAndParseBhavCopy(date);
    progress.totalStocks = bhavData.size;
    progress.progress = 70;
    broadcast({ type: 'collection:progress', jobId, progress: 70, step: `Processing ${bhavData.size} stocks` });

    // Store daily prices
    const dailyPrices: DailyPrice[] = [];
    for (const [symbol, record] of bhavData) {
      dailyPrices.push({
        symbol: record.symbol,
        companyName: '', // bhavcopy doesn't have company names
        date: dateStr,
        prevClose: record.prevClose,
        open: record.open,
        high: record.high,
        low: record.low,
        close: record.close,
        volume: record.volume,
      });
    }
    if (dailyPrices.length > 0) {
      insertDailyPrices(dailyPrices);
    }

    // Step 4: Detect circuits (in-memory, instant)
    console.log(`[${dateStr}] Step 4: Detecting circuit hits...`);
    progress.progress = 85;
    broadcast({ type: 'collection:progress', jobId, progress: 85, step: 'Detecting circuits' });

    const result = detectCircuitsFromBhavCopy(bhavData, priceBands, dateStr);

    // Step 5: Store results
    console.log(`[${dateStr}] Step 5: Storing results...`);
    progress.progress = 95;
    if (result.circuitHits.length > 0) {
      insertCircuitHits(result.circuitHits);
    }

    const upperCount = result.circuitHits.filter(h => h.circuitType === 'UPPER').length;
    const lowerCount = result.circuitHits.filter(h => h.circuitType === 'LOWER').length;

    // Update collection log
    insertCollectionLog({
      date: dateStr,
      status: 'SUCCESS',
      totalStocks: result.totalProcessed,
      upperCircuits: upperCount,
      lowerCircuits: lowerCount,
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    });

    // Final progress
    progress.status = 'completed';
    progress.progress = 100;
    progress.processedStocks = result.totalProcessed;
    progress.results = {
      upperCircuits: upperCount,
      lowerCircuits: lowerCount,
      totalProcessed: result.totalProcessed,
      errors: result.errors.length,
    };
    activeJobs.set(jobId, progress);

    console.log(`[${dateStr}] Collection complete in seconds: ${upperCount} upper, ${lowerCount} lower circuits out of ${result.totalProcessed} stocks`);
    broadcast({ type: 'collection:complete', jobId, results: progress.results });

  } catch (error: any) {
    progress.status = 'failed';
    progress.error = error.message;
    activeJobs.set(jobId, progress);

    insertCollectionLog({
      date: dateStr,
      status: 'FAILED',
      totalStocks: 0,
      upperCircuits: 0,
      lowerCircuits: 0,
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      errorMessage: error.message,
    });

    broadcast({ type: 'collection:error', jobId, error: error.message });
    throw error;
  }
}
