import express, { type Express } from 'express';
import type { IncidentStore } from './application/incident-store.js';
import { incidentRouter } from './interface/incident.routes.js';
import { healthRouter } from './interface/health.routes.js';
import { MongooseIncidentStore } from './infrastructure/mongoose-incident-store.js';

export interface AppOptions {
  pingMongo?: () => Promise<boolean>;
  reportReadinessError?: (error: unknown) => void;
  incidentStore?: IncidentStore;
}

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(healthRouter(options.pingMongo, options.reportReadinessError));
  app.use(incidentRouter(options.incidentStore ?? new MongooseIncidentStore()));
  return app;
}
