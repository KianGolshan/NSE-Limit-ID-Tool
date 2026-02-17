import { Router, Request, Response } from 'express';
import {
  getCircuitHitsForDate,
  getAvailableDates,
  getDateSummaries,
  getCollectionLogForDate,
} from '../../database/repository';

const router = Router();

// GET /api/dates - Get available dates with data
router.get('/dates', (_req: Request, res: Response) => {
  try {
    const dates = getAvailableDates();
    const summaries = getDateSummaries();

    res.json({
      dates,
      earliest: dates.length > 0 ? dates[dates.length - 1] : null,
      latest: dates.length > 0 ? dates[0] : null,
      totalDays: dates.length,
      summaries,
    });
  } catch (error: any) {
    console.error('Error fetching dates:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/circuits - Get circuit hits for specific date
router.get('/circuits', (req: Request, res: Response) => {
  try {
    const date = req.query.date as string;
    const type = (req.query.type as string) || 'all';
    const bandPercent = req.query.bandPercent as string;
    const minVolume = req.query.minVolume ? parseInt(req.query.minVolume as string, 10) : undefined;

    if (!date) {
      return res.status(400).json({ error: 'date parameter is required' });
    }

    let circuits = getCircuitHitsForDate(date, type);

    // Filter by band percentage
    if (bandPercent) {
      const bands = bandPercent.split(',').map(Number);
      circuits = circuits.filter(c => bands.includes(c.bandPercent));
    }

    // Filter by minimum volume
    if (minVolume) {
      circuits = circuits.filter(c => c.volume >= minVolume);
    }

    const log = getCollectionLogForDate(date);

    res.json({
      date,
      summary: {
        totalStocks: log?.totalStocks || 0,
        upperCircuits: circuits.filter(c => c.circuitType === 'UPPER').length,
        lowerCircuits: circuits.filter(c => c.circuitType === 'LOWER').length,
      },
      circuits,
    });
  } catch (error: any) {
    console.error('Error fetching circuits:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
