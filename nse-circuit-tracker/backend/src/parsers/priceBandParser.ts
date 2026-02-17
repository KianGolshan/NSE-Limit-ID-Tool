import fs from 'fs';
import { parse } from 'csv-parse/sync';
import type { PriceBand } from '../../shared-types';

export interface PriceBandMap {
  [symbol: string]: PriceBand;
}

export function parsePriceBandFile(filePath: string, dateStr: string): PriceBandMap {
  const content = fs.readFileSync(filePath, 'utf-8');
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  const bandMap: PriceBandMap = {};

  for (const record of records) {
    // NSE columns: Symbol, Series, Security Name, Band, Remarks
    // May have leading spaces - try multiple key patterns
    const symbol = (
      record['Symbol'] || record['SYMBOL'] || record[' Symbol'] || record[' SYMBOL'] || ''
    ).trim();

    const series = (
      record['Series'] || record['SERIES'] || record[' Series'] || record[' SERIES'] || ''
    ).trim();

    // Only process EQ series
    if (series !== 'EQ') continue;

    // Parse band percentage from "Band" column (or various other names NSE uses)
    let bandStr = '';
    for (const key of Object.keys(record)) {
      const trimmedKey = key.trim().toUpperCase();
      if (
        trimmedKey === 'BAND' ||
        trimmedKey.includes('APPLICABLE') ||
        trimmedKey.includes('PRICE BAND')
      ) {
        bandStr = record[key];
        break;
      }
    }

    if (!bandStr || !symbol) continue;

    // Parse percentage: could be "10", "10%", "No Band", "+/- 10%", etc.
    const cleaned = bandStr.replace(/[+\-/%\s]/g, '').trim();
    const bandPercentage = parseFloat(cleaned);

    if (isNaN(bandPercentage) || bandPercentage <= 0) continue;

    bandMap[symbol] = {
      symbol,
      series,
      bandPercentage,
      dateDownloaded: dateStr,
    };
  }

  console.log(`Parsed ${Object.keys(bandMap).length} EQ stocks from price band file`);
  return bandMap;
}
