import { once } from 'node:events';
import type { Server } from 'node:http';
import type { Config } from './config.js';
import { createApp } from './app.js';

export interface AppLogger {
  info: (data: Record<string, unknown>, message: string) => void;
  error: (data: Record<string, unknown>, message: string) => void;
}

export interface DatabaseConnection {
  connect: (uri: string) => Promise<void>;
  ping: () => Promise<boolean>;
  disconnect: () => Promise<void>;
}

export interface ServerRuntime {
  server: Server;
  shutdown: () => Promise<void>;
}

export interface SignalSource {
  once: (signal: 'SIGINT' | 'SIGTERM', listener: () => void) => unknown;
}

export async function startServer(
  config: Config,
  database: DatabaseConnection,
  logger: AppLogger,
): Promise<ServerRuntime> {
  const app = createApp({
    pingMongo: () => database.ping(),
    reportReadinessError: (error) => logger.error({ err: error }, 'MongoDB readiness check failed'),
  });
  const server = app.listen(config.PORT);
  try {
    await once(server, 'listening');
  } catch (error) {
    await database.disconnect();
    throw error;
  }

  void database
    .connect(config.MONGODB_URI)
    .catch((error: unknown) => logger.error({ err: error }, 'MongoDB connection failed'));
  logger.info({ port: config.PORT }, 'server listening');
  return { server, shutdown: createShutdown(server, database) };
}

export function installShutdownHandlers(
  shutdown: () => Promise<void>,
  signals: SignalSource,
  logger: AppLogger,
): void {
  const handleSignal = () => {
    void shutdown().catch((error: unknown) =>
      logger.error({ err: error }, 'Graceful shutdown failed'),
    );
  };
  signals.once('SIGTERM', handleSignal);
  signals.once('SIGINT', handleSignal);
}

function createShutdown(server: Server, database: DatabaseConnection): () => Promise<void> {
  let shutdown: Promise<void> | undefined;
  return () => {
    shutdown ??= new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    }).finally(() => database.disconnect());
    return shutdown;
  };
}
