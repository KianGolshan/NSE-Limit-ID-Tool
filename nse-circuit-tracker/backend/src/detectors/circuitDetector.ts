import { config } from '../config';
import type { CircuitHit } from '../../shared-types';
import type { PriceBandMap } from '../parsers/priceBandParser';
import type { BhavCopyRecord } from '../downloaders/bhavCopyDownloader';

export interface CircuitDetectionResult {
  circuitHits: CircuitHit[];
  totalProcessed: number;
  errors: string[];
}

export function detectCircuitsFromBhavCopy(
  bhavData: Map<string, BhavCopyRecord>,
  priceBands: PriceBandMap,
  date: string
): CircuitDetectionResult {
  const circuitHits: CircuitHit[] = [];
  const errors: string[] = [];
  let totalProcessed = 0;

  for (const [symbol, quote] of bhavData) {
    totalProcessed++;

    const band = priceBands[symbol];
    if (!band) continue; // No price band data for this stock

    if (quote.prevClose <= 0 || quote.close <= 0) {
      errors.push(`${symbol}: Invalid price data (prevClose=${quote.prevClose}, close=${quote.close})`);
      continue;
    }

    const bandPercentage = band.bandPercentage;
    const tolerance = config.tolerance;

    // Calculate circuit limits from price band
    const upperCircuitLimit = quote.prevClose * (1 + bandPercentage / 100);
    const lowerCircuitLimit = quote.prevClose * (1 - bandPercentage / 100);

    // Round to 2 decimal places (NSE convention)
    const roundedUpperLimit = Math.round(upperCircuitLimit * 100) / 100;
    const roundedLowerLimit = Math.round(lowerCircuitLimit * 100) / 100;

    const changePercent = ((quote.close - quote.prevClose) / quote.prevClose) * 100;

    // UPPER CIRCUIT: Close is at upper limit AND close equals day's high
    const isUpperCircuit =
      (quote.close >= (roundedUpperLimit - tolerance)) &&
      (Math.abs(quote.close - quote.high) <= tolerance);

    // LOWER CIRCUIT: Close is at lower limit AND close equals day's low
    const isLowerCircuit =
      (quote.close <= (roundedLowerLimit + tolerance)) &&
      (Math.abs(quote.close - quote.low) <= tolerance);

    if (isUpperCircuit) {
      circuitHits.push({
        symbol,
        companyName: '', // filled from bhavcopy (no company name available)
        date,
        circuitType: 'UPPER',
        closePrice: quote.close,
        prevClose: quote.prevClose,
        changePercent: Math.round(changePercent * 100) / 100,
        bandPercent: bandPercentage,
        volume: quote.volume,
        upperCircuitLimit: roundedUpperLimit,
        lowerCircuitLimit: roundedLowerLimit,
        highPrice: quote.high,
        lowPrice: quote.low,
      });
    }

    if (isLowerCircuit) {
      circuitHits.push({
        symbol,
        companyName: '',
        date,
        circuitType: 'LOWER',
        closePrice: quote.close,
        prevClose: quote.prevClose,
        changePercent: Math.round(changePercent * 100) / 100,
        bandPercent: bandPercentage,
        volume: quote.volume,
        upperCircuitLimit: roundedUpperLimit,
        lowerCircuitLimit: roundedLowerLimit,
        highPrice: quote.high,
        lowPrice: quote.low,
      });
    }
  }

  const upperCount = circuitHits.filter(h => h.circuitType === 'UPPER').length;
  const lowerCount = circuitHits.filter(h => h.circuitType === 'LOWER').length;
  console.log(`Circuit detection complete: ${upperCount} upper, ${lowerCount} lower out of ${totalProcessed} stocks`);

  return { circuitHits, totalProcessed, errors };
}
