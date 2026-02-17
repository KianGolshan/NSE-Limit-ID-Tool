import { getCircuitHitsForDate, getStats, getAvailableDates } from '../database/repository';

export function generateDailySummary(date: string): string {
  const circuits = getCircuitHitsForDate(date);
  const upper = circuits.filter(c => c.circuitType === 'UPPER');
  const lower = circuits.filter(c => c.circuitType === 'LOWER');

  let report = `NSE Circuit Tracker - Daily Summary (${date})\n`;
  report += `${'='.repeat(50)}\n\n`;
  report += `Upper Circuits: ${upper.length}\n`;
  report += `Lower Circuits: ${lower.length}\n`;
  report += `Total: ${circuits.length}\n\n`;

  if (upper.length > 0) {
    report += `--- Upper Circuits ---\n`;
    for (const c of upper) {
      report += `  ${c.symbol} | Close: ₹${c.closePrice} | Change: ${c.changePercent}% | Band: ${c.bandPercent}%\n`;
    }
    report += '\n';
  }

  if (lower.length > 0) {
    report += `--- Lower Circuits ---\n`;
    for (const c of lower) {
      report += `  ${c.symbol} | Close: ₹${c.closePrice} | Change: ${c.changePercent}% | Band: ${c.bandPercent}%\n`;
    }
  }

  return report;
}

export function generateCSVExport(date: string): string {
  const circuits = getCircuitHitsForDate(date);
  const headers = [
    'Symbol', 'Company Name', 'Date', 'Circuit Type', 'Close Price',
    'Prev Close', 'Change %', 'Band %', 'Volume',
    'Upper Limit', 'Lower Limit', 'High', 'Low'
  ].join(',');

  const rows = circuits.map(c => [
    c.symbol, `"${c.companyName}"`, c.date, c.circuitType,
    c.closePrice, c.prevClose, c.changePercent, c.bandPercent,
    c.volume, c.upperCircuitLimit, c.lowerCircuitLimit,
    c.highPrice, c.lowPrice
  ].join(','));

  return [headers, ...rows].join('\n');
}
