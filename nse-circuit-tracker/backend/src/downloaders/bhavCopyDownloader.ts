import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { format } from 'date-fns';
import { parse as csvParse } from 'csv-parse/sync';
import { config } from '../config';

const BHAV_URL_BASE = 'https://nsearchives.nseindia.com/products/content';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  'Accept': 'text/csv,text/plain,*/*',
  'Referer': 'https://www.nseindia.com/',
};

export interface BhavCopyRecord {
  symbol: string;
  series: string;
  date: string;
  prevClose: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export async function downloadAndParseBhavCopy(date: Date): Promise<Map<string, BhavCopyRecord>> {
  const dateStr = format(date, 'ddMMyyyy');
  const fileName = `sec_bhavdata_full_${dateStr}.csv`;
  const filePath = path.join(config.priceBandDir, fileName);
  const url = `${BHAV_URL_BASE}/${fileName}`;

  // Download if not cached
  if (!fs.existsSync(filePath)) {
    fs.mkdirSync(config.priceBandDir, { recursive: true });
    console.log(`Downloading bhavcopy from: ${url}`);

    const response = await axios.get(url, {
      responseType: 'text',
      headers: HEADERS,
      timeout: 30000,
      validateStatus: (status) => status < 400,
    });

    fs.writeFileSync(filePath, response.data, 'utf-8');
    console.log(`Bhavcopy saved to: ${filePath}`);
  } else {
    console.log(`Bhavcopy already cached: ${filePath}`);
  }

  // Parse
  const content = fs.readFileSync(filePath, 'utf-8');
  const records = csvParse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });

  const result = new Map<string, BhavCopyRecord>();
  const isoDate = format(date, 'yyyy-MM-dd');

  for (const row of records) {
    // Columns have leading spaces: " SERIES", " DATE1", etc.
    const symbol = (row['SYMBOL'] || '').trim();
    const series = (row[' SERIES'] || row['SERIES'] || '').trim();

    // Only EQ series
    if (series !== 'EQ') continue;

    const prevClose = parseFloat((row[' PREV_CLOSE'] || row['PREV_CLOSE'] || '0').trim());
    const open = parseFloat((row[' OPEN_PRICE'] || row['OPEN_PRICE'] || '0').trim());
    const high = parseFloat((row[' HIGH_PRICE'] || row['HIGH_PRICE'] || '0').trim());
    const low = parseFloat((row[' LOW_PRICE'] || row['LOW_PRICE'] || '0').trim());
    const close = parseFloat((row[' CLOSE_PRICE'] || row['CLOSE_PRICE'] || '0').trim());
    const volume = parseInt((row[' TTL_TRD_QNTY'] || row['TTL_TRD_QNTY'] || '0').trim(), 10);

    if (!symbol || prevClose <= 0 || close <= 0) continue;

    result.set(symbol, {
      symbol,
      series,
      date: isoDate,
      prevClose,
      open,
      high,
      low,
      close,
      volume,
    });
  }

  console.log(`Parsed ${result.size} EQ stocks from bhavcopy`);
  return result;
}
