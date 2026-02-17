import express from 'express';
import cors from 'cors';
import cron from 'node-cron';
import { WebSocketServer, WebSocket } from 'ws';
import http from 'http';
import { config } from './config';
import { initializeDatabase } from './database/schema';
import { collectDataForDate, setBroadcast } from './scheduler/dailyCollector';

// Routes
import circuitRoutes from './api/routes/circuits';
import searchRoutes from './api/routes/search';
import tickerRoutes from './api/routes/ticker';
import statsRoutes from './api/routes/stats';
import collectRoutes from './api/routes/collect';

const app = express();
const server = http.createServer(app);

// WebSocket setup
const wss = new WebSocketServer({ server, path: '/ws' });
const clients = new Set<WebSocket>();

wss.on('connection', (ws) => {
  clients.add(ws);
  console.log('WebSocket client connected');
  ws.on('close', () => clients.delete(ws));
});

function broadcast(data: any) {
  const message = JSON.stringify(data);
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

setBroadcast(broadcast);

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api', circuitRoutes);
app.use('/api', searchRoutes);
app.use('/api', tickerRoutes);
app.use('/api', statsRoutes);
app.use('/api', collectRoutes);

// Initialize database
initializeDatabase();

// Schedule daily collection at 7 PM IST (Monday-Friday)
cron.schedule(config.cronSchedule, async () => {
  console.log('Scheduled data collection triggered');
  try {
    await collectDataForDate(new Date());
  } catch (error) {
    console.error('Scheduled collection failed:', error);
  }
}, {
  timezone: 'Asia/Kolkata',
});

console.log(`Cron job scheduled: ${config.cronSchedule} (IST)`);

// Start server
server.listen(config.port, () => {
  console.log(`NSE Circuit Tracker API running on http://localhost:${config.port}`);
  console.log(`WebSocket available at ws://localhost:${config.port}/ws`);
});

export default app;
