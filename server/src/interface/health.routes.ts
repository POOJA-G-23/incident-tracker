import pino from 'pino';
import { Router } from 'express';

const logger = pino();
const unavailableResponse = {
  type: 'about:blank',
  title: 'Service unavailable',
  status: 503,
  detail: 'MongoDB is not ready',
};

export function healthRouter(
  pingMongo: () => Promise<boolean> = async () => false,
  reportError: (error: unknown) => void = (error) =>
    logger.error({ err: error }, 'MongoDB readiness check failed'),
): Router {
  const router = Router();
  router.get('/healthz', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });
  router.get('/readyz', async (_req, res) => {
    try {
      if (await pingMongo()) {
        res.status(200).json({ status: 'ready' });
        return;
      }
    } catch (error) {
      reportError(error);
    }

    res.status(503).json(unavailableResponse);
  });
  return router;
}
