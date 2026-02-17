import { Router, Request, Response } from 'express';
import { parse, isValid } from 'date-fns';
import { collectDataForDate, getJobProgress } from '../../scheduler/dailyCollector';
import { getCollectionLogs } from '../../database/repository';

const router = Router();

// POST /api/collect - Trigger manual data collection
router.post('/collect', async (req: Request, res: Response) => {
  try {
    const dateParam = (req.query.date as string) || (req.body?.date as string);
    let date: Date;

    if (dateParam) {
      date = parse(dateParam, 'yyyy-MM-dd', new Date());
      if (!isValid(date)) {
        return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
      }
    } else {
      date = new Date();
    }

    const { jobId, progress } = await collectDataForDate(date);
    res.json({ status: 'started', jobId, progress });
  } catch (error: any) {
    console.error('Error starting collection:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/status/:jobId - Get collection job status
router.get('/status/:jobId', (req: Request, res: Response) => {
  try {
    const jobId = req.params.jobId;
    const progress = getJobProgress(jobId);

    if (!progress) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.json(progress);
  } catch (error: any) {
    console.error('Error fetching status:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/collection-logs - Get collection history
router.get('/collection-logs', (_req: Request, res: Response) => {
  try {
    const logs = getCollectionLogs();
    res.json({ logs });
  } catch (error: any) {
    console.error('Error fetching logs:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
