import mongoose from 'mongoose';
import type { AppLogger, DatabaseConnection } from '../runtime.js';

const RECONNECT_DELAY_MS = 1_000;

export interface MongoDriver {
  connect: (uri: string) => Promise<unknown>;
  disconnect: () => Promise<void>;
  connection: {
    readyState: number;
    db?: { admin: () => { ping: () => Promise<unknown> } };
  };
}

export function createMongoConnection(
  logger: AppLogger,
  driver: MongoDriver = mongoose,
): DatabaseConnection {
  return new MongoConnectionManager(logger, driver);
}

class MongoConnectionManager implements DatabaseConnection {
  private connectionString = '';
  private reconnectTimer: NodeJS.Timeout | undefined;
  private stopping = false;

  constructor(
    private readonly logger: AppLogger,
    private readonly driver: MongoDriver,
  ) {}

  async connect(uri: string): Promise<void> {
    this.connectionString = uri;
    this.stopping = false;
    await this.connectOnce();
  }

  async ping(): Promise<boolean> {
    const database = this.driver.connection.db;
    if (!database || this.driver.connection.readyState !== 1) return false;
    try {
      await database.admin().ping();
      return true;
    } catch (error) {
      this.logger.error({ err: error }, 'MongoDB readiness ping failed');
      return false;
    }
  }

  async disconnect(): Promise<void> {
    this.stopping = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = undefined;
    await this.driver.disconnect();
  }

  private async connectOnce(): Promise<void> {
    if (this.stopping || this.connectionString.length === 0) return;
    try {
      await this.driver.connect(this.connectionString);
    } catch (error) {
      this.logger.error({ err: error }, 'MongoDB connection failed');
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.stopping) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = undefined;
      void this.connectOnce();
    }, RECONNECT_DELAY_MS);
    this.reconnectTimer.unref();
  }
}
