import request from 'supertest';
import { expect, it, vi } from 'vitest';
import type { Config } from '../../src/config.js';
import type { AppLogger, DatabaseConnection } from '../../src/runtime.js';
import { installShutdownHandlers, startServer } from '../../src/runtime.js';

const config: Config = {
  NODE_ENV: 'test',
  PORT: 0,
  MONGODB_URI: 'mongodb://localhost:27017/incident-tracker',
  LOG_LEVEL: 'silent',
};

function createLogger(): AppLogger {
  return { error: vi.fn(), info: vi.fn() };
}

function createDatabase(connect: () => Promise<void>): DatabaseConnection {
  return {
    connect: vi.fn(connect),
    ping: vi.fn().mockResolvedValue(false),
    disconnect: vi.fn().mockResolvedValue(undefined),
  };
}

it('starts the HTTP listener and reports unavailable MongoDB as not ready', async () => {
  const database = createDatabase(() => Promise.reject(new Error('database unavailable')));
  const logger = createLogger();
  const runtime = await startServer(config, database, logger);

  try {
    const health = await request(runtime.server).get('/healthz');
    const readiness = await request(runtime.server).get('/readyz');
    expect(health.status).toBe(200);
    expect(health.body).toEqual({ status: 'ok' });
    expect(readiness.status).toBe(503);
    expect(database.connect).toHaveBeenCalledWith(config.MONGODB_URI);
    expect(logger.error).toHaveBeenCalled();
  } finally {
    await runtime.shutdown();
  }
});

it('closes the HTTP listener and MongoDB during shutdown', async () => {
  const database = createDatabase(() => Promise.resolve());
  const runtime = await startServer(config, database, createLogger());

  await runtime.shutdown();

  expect(runtime.server.listening).toBe(false);
  expect(database.disconnect).toHaveBeenCalledOnce();
});

it('registers graceful shutdown for both termination signals', () => {
  const handlers = new Map<'SIGINT' | 'SIGTERM', () => void>();
  const signals = {
    once: (signal: 'SIGINT' | 'SIGTERM', handler: () => void) => handlers.set(signal, handler),
  };
  const shutdown = vi.fn().mockResolvedValue(undefined);

  installShutdownHandlers(shutdown, signals, createLogger());
  handlers.get('SIGTERM')?.();
  handlers.get('SIGINT')?.();

  expect(shutdown).toHaveBeenCalledTimes(2);
});
