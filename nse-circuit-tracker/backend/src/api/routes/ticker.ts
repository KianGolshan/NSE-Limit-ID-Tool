import { Router, Request, Response } from 'express';
import { getCircuitHitsForSymbol } from '../../database/repository';

const router = Router();

// GET /api/ticker/:symbol - Get circuit history for specific ticker
router.get('/ticker/:symbol', (req: Request, res: Response) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const hits = getCircuitHitsForSymbol(symbol);

    if (hits.length === 0) {
      return res.json({
        symbol,
        companyName: '',
        history: [],
        totalHits: 0,
      });
    }

    res.json({
      symbol,
      companyName: hits[0].companyName,
      history: hits,
      totalHits: hits.length,
      upperCircuits: hits.filter(h => h.circuitType === 'UPPER').length,
      lowerCircuits: hits.filter(h => h.circuitType === 'LOWER').length,
      firstDate: hits[hits.length - 1].date,
      lastDate: hits[0].date,
    });
  } catch (error: any) {
    console.error('Error fetching ticker:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
