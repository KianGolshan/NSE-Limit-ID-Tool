import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  databasePath: process.env.DATABASE_PATH || './circuit_tracker.db',
  nseApiDelay: parseInt(process.env.NSE_API_DELAY || '2000', 10),
  cronSchedule: process.env.CRON_SCHEDULE || '0 19 * * 1-5',
  notificationEmail: process.env.NOTIFICATION_EMAIL || '',
  priceBandDir: path.resolve(__dirname, '../data/price-bands'),
  priceBandBaseUrl: 'https://nsearchives.nseindia.com/products/content',
  tolerance: 0.10, // ₹0.10 tolerance for rounding
};
