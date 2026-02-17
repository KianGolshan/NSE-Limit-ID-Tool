import { NseIndia } from 'stock-nse-india';
import { config } from '../config';

const nse = new NseIndia();

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export interface StockQuoteData {
  symbol: string;
  companyName: string;
  prevClose: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export async function fetchStockQuote(symbol: string): Promise<StockQuoteData | null> {
  try {
    const quoteData: any = await nse.getEquityDetails(symbol);

    if (!quoteData || !quoteData.priceInfo) {
      console.warn(`No price data for ${symbol}`);
      return null;
    }

    const priceInfo = quoteData.priceInfo;
    const info = quoteData.info || {};
    const intraDay = priceInfo.intraDayHighLow || {};

    // Use close (official closing price) if available, else lastPrice
    const closePrice = priceInfo.close || priceInfo.lastPrice || 0;
    const prevClose = priceInfo.previousClose || 0;

    if (prevClose <= 0 || closePrice <= 0) {
      console.warn(`${symbol}: Invalid prices (close=${closePrice}, prevClose=${prevClose})`);
      return null;
    }

    // Get volume from trade info
    let volume = 0;
    try {
      const tradeInfo: any = await nse.getEquityTradeInfo(symbol);
      volume = tradeInfo?.securityWiseDP?.quantityTraded || 0;
    } catch {
      // Volume fetch is non-critical
    }

    return {
      symbol,
      companyName: info.companyName || symbol,
      prevClose,
      open: priceInfo.open || 0,
      high: intraDay.max || 0,
      low: intraDay.min || 0,
      close: closePrice,
      volume,
    };
  } catch (error: any) {
    if (error.response?.status === 404 || error.message?.includes('not found')) {
      console.warn(`Stock not found: ${symbol}`);
    } else {
      console.error(`Error fetching ${symbol}:`, error.message);
    }
    return null;
  }
}

export async function fetchStockQuotes(
  symbols: string[],
  onProgress?: (processed: number, total: number, current: string) => void
): Promise<Map<string, StockQuoteData>> {
  const results = new Map<string, StockQuoteData>();
  let processed = 0;

  for (const symbol of symbols) {
    try {
      const data = await fetchStockQuote(symbol);
      if (data) {
        results.set(symbol, data);
      }
    } catch (err: any) {
      console.error(`Failed to fetch ${symbol}:`, err.message);
    }

    processed++;
    if (onProgress) {
      onProgress(processed, symbols.length, symbol);
    }

    // Rate limiting
    if (processed < symbols.length) {
      await delay(config.nseApiDelay);
    }
  }

  return results;
}
