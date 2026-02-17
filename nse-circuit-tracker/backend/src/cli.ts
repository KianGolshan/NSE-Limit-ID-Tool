import { parse, format, eachDayOfInterval, isWeekend } from 'date-fns';
import { initializeDatabase, resetDatabase, getDatabase } from './database/schema';
import { collectDataForDate } from './scheduler/dailyCollector';

const args = process.argv.slice(2);
const command = args[0];

async function main() {
  switch (command) {
    case 'collect': {
      initializeDatabase();
      const dateArg = args.find(a => a.startsWith('--date'))?.split('=')[1];
      const date = dateArg ? parse(dateArg, 'yyyy-MM-dd', new Date()) : new Date();
      console.log(`Collecting data for ${format(date, 'yyyy-MM-dd')}...`);
      const { jobId } = await collectDataForDate(date);
      console.log(`Collection started with job ID: ${jobId}`);
      // Wait for completion
      await new Promise<void>(resolve => {
        const check = setInterval(() => {
          const { getJobProgress } = require('./scheduler/dailyCollector');
          const progress = getJobProgress(jobId);
          if (progress && (progress.status === 'completed' || progress.status === 'failed')) {
            clearInterval(check);
            console.log('Results:', JSON.stringify(progress, null, 2));
            resolve();
          }
        }, 1000);
      });
      break;
    }

    case 'backfill': {
      initializeDatabase();
      const fromArg = args.find(a => a.startsWith('--from'))?.split('=')[1];
      const toArg = args.find(a => a.startsWith('--to'))?.split('=')[1];
      if (!fromArg || !toArg) {
        console.error('Usage: backfill --from=YYYY-MM-DD --to=YYYY-MM-DD');
        process.exit(1);
      }
      const fromDate = parse(fromArg, 'yyyy-MM-dd', new Date());
      const toDate = parse(toArg, 'yyyy-MM-dd', new Date());
      const days = eachDayOfInterval({ start: fromDate, end: toDate });
      const tradingDays = days.filter(d => !isWeekend(d));
      console.log(`Backfilling ${tradingDays.length} trading days...`);
      for (const day of tradingDays) {
        console.log(`\n--- ${format(day, 'yyyy-MM-dd')} ---`);
        try {
          await collectDataForDate(day);
        } catch (err: any) {
          console.error(`Failed for ${format(day, 'yyyy-MM-dd')}: ${err.message}`);
        }
      }
      break;
    }

    case 'db-init':
      initializeDatabase();
      console.log('Database initialized.');
      break;

    case 'db-reset':
      resetDatabase();
      console.log('Database reset.');
      break;

    case 'db-export': {
      initializeDatabase();
      const db = getDatabase();
      const circuits = db.prepare('SELECT * FROM circuit_hits ORDER BY date DESC').all();
      const logs = db.prepare('SELECT * FROM data_collection_log ORDER BY date DESC').all();
      const output = { circuits, logs, exportedAt: new Date().toISOString() };
      const fs = require('fs');
      fs.writeFileSync('db_export.json', JSON.stringify(output, null, 2));
      console.log(`Exported ${circuits.length} circuit hits and ${logs.length} logs to db_export.json`);
      break;
    }

    default:
      console.log('Available commands: collect, backfill, db-init, db-reset, db-export');
      console.log('  collect [--date=YYYY-MM-DD]');
      console.log('  backfill --from=YYYY-MM-DD --to=YYYY-MM-DD');
      break;
  }
}

main().catch(err => {
  console.error('CLI Error:', err);
  process.exit(1);
});
