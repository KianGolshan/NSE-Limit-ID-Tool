import { Router, Request, Response } from 'express';
import { getStats } from '../../database/repository';

const router = Router();

// GET /api/stats - Get statistics
router.get('/stats', (req: Request, res: Response) => {
  try {
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;
    const stats = getStats(from, to);
    res.json(stats);
  } catch (error: any) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
