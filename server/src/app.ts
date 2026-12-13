import express, { type Express } from 'express';
import { healthRouter } from './interface/health.routes.js';

export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(healthRouter());
  return app;
}
