import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/config';
import { getDatabase, closeDatabase } from './config/database';
import { logger } from './utils/logger';
import authRoutes from './routes/auth.routes';
import reportsRoutes from './routes/reports.routes';

const app = express();

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: config.frontend.url,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'qbo-api-service' });
});

// Routes
app.use('/auth', authRoutes);
app.use('/reports', reportsRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error', err, { 
    path: req.path, 
    method: req.method 
  });
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize database
getDatabase();

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Shutting down gracefully...');
  closeDatabase();
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Shutting down gracefully...');
  closeDatabase();
  process.exit(0);
});

const PORT = config.server.port;
app.listen(PORT, () => {
  logger.info('API Service started', { 
    port: PORT, 
    environment: config.server.nodeEnv,
    databasePath: config.database.path,
    dataServiceUrl: config.dataService.url,
    frontendUrl: config.frontend.url,
    qboEnvironment: config.qbo.environment,
  });
});

