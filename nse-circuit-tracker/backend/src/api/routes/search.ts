import { Router, Request, Response } from 'express';
import { searchCircuitHits, getAllSymbols } from '../../database/repository';

const router = Router();

// GET /api/search - Search for tickers/companies
router.get('/search', (req: Request, res: Response) => {
  try {
    const query = (req.query.q as string) || '';
    if (!query || query.length < 1) {
      return res.json({ results: [] });
    }

    const results = searchCircuitHits(query);
    res.json({
      results: results.map(r => ({
        symbol: r.symbol,
        companyName: r.companyName,
        circuitHits: r.hits,
        datesWithCircuits: [...new Set(r.hits.map(h => h.date))],
        totalHits: r.hits.length,
      })),
    });
  } catch (error: any) {
    console.error('Error searching:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/symbols - Get all symbols with circuit hits
router.get('/symbols', (_req: Request, res: Response) => {
  try {
    const symbols = getAllSymbols();
    res.json({ symbols });
  } catch (error: any) {
    console.error('Error fetching symbols:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
