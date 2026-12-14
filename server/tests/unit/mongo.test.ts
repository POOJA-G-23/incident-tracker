import { afterEach, expect, it, vi } from 'vitest';
import type { AppLogger } from '../../src/runtime.js';
import { createMongoConnection, type MongoDriver } from '../../src/infrastructure/mongo.js';

const logger: AppLogger = { info: vi.fn(), error: vi.fn() };
const reconnectDelayMs = 1_000;

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

it('retries a failed initial connection and pings after connecting', async () => {
  vi.useFakeTimers();
  const ping = vi.fn().mockResolvedValue({ ok: 1 });
  const connect = vi.fn<(uri: string) => Promise<unknown>>();
  const driver: MongoDriver = {
    connect,
    disconnect: vi.fn().mockResolvedValue(undefined),
    connection: { readyState: 2, db: { admin: () => ({ ping }) } },
  };
  connect.mockImplementationOnce(async () => {
    driver.connection.readyState = 0;
    throw new Error('database unavailable');
  });
  connect.mockImplementationOnce(async () => {
    driver.connection.readyState = 1;
  });
  const database = createMongoConnection(logger, driver);

  await database.connect('mongodb://localhost/test');
  expect(await database.ping()).toBe(false);
  expect(driver.connect).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(reconnectDelayMs);

  expect(driver.connect).toHaveBeenCalledTimes(2);
  expect(await database.ping()).toBe(true);
  expect(logger.error).toHaveBeenCalledWith(
    { err: expect.any(Error) },
    'MongoDB connection failed',
  );
  await database.disconnect();
});

it('reports failed or disconnected pings as not ready', async () => {
  const ping = vi.fn().mockRejectedValue(new Error('database unavailable'));
  const driver: MongoDriver = {
    connect: vi.fn().mockResolvedValue(undefined),
    disconnect: vi.fn().mockResolvedValue(undefined),
    connection: { readyState: 1, db: { admin: () => ({ ping }) } },
  };
  const database = createMongoConnection(logger, driver);

  expect(await database.ping()).toBe(false);
  driver.connection.readyState = 0;
  expect(await database.ping()).toBe(false);
  expect(logger.error).toHaveBeenCalledWith(
    { err: expect.any(Error) },
    'MongoDB readiness ping failed',
  );
});

it('cancels retries when disconnected', async () => {
  vi.useFakeTimers();
  const driver: MongoDriver = {
    connect: vi.fn().mockRejectedValue(new Error('database unavailable')),
    disconnect: vi.fn().mockResolvedValue(undefined),
    connection: { readyState: 0 },
  };
  const database = createMongoConnection(logger, driver);

  await database.connect('mongodb://localhost/test');
  await database.disconnect();
  await vi.advanceTimersByTimeAsync(reconnectDelayMs);

  expect(driver.connect).toHaveBeenCalledOnce();
  expect(driver.disconnect).toHaveBeenCalledOnce();
});
