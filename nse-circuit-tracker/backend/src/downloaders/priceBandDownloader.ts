import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { format } from 'date-fns';
import { config } from '../config';

const DATED_URL_BASE = 'https://nsearchives.nseindia.com/content/equities';
const CURRENT_URL = 'https://nsearchives.nseindia.com/content/equities/sec_list.csv';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  'Accept': 'text/csv,text/plain,*/*',
  'Referer': 'https://www.nseindia.com/',
};

export async function downloadPriceBandFile(date: Date): Promise<string> {
  const dateStr = format(date, 'ddMMyyyy');
  const fileName = `sec_list_${dateStr}.csv`;
  const filePath = path.join(config.priceBandDir, fileName);

  // Return cached file if exists
  if (fs.existsSync(filePath)) {
    console.log(`Price band file already exists: ${filePath}`);
    return filePath;
  }

  // Ensure directory exists
  fs.mkdirSync(config.priceBandDir, { recursive: true });

  // Try dated URL first, then fall back to current (undated) file
  const datedUrl = `${DATED_URL_BASE}/sec_list_${dateStr}.csv`;
  const urls = [datedUrl, CURRENT_URL];

  for (const url of urls) {
    try {
      console.log(`Downloading price band file from: ${url}`);
      const response = await axios.get(url, {
        responseType: 'text',
        headers: HEADERS,
        timeout: 30000,
        validateStatus: (status) => status < 400,
      });

      fs.writeFileSync(filePath, response.data, 'utf-8');
      console.log(`Price band file saved to: ${filePath}`);
      return filePath;
    } catch (error: any) {
      const status = error.response?.status;
      console.warn(`Failed to download from ${url}: ${status || error.message}`);
    }
  }

  throw new Error(`Could not download price band file for ${dateStr} from any source`);
}
