import { loadConfig } from './config.js';
import pino from 'pino';
import { createMongoConnection } from './infrastructure/mongo.js';
import { installShutdownHandlers, startServer } from './runtime.js';

const config = loadConfig();
const logger = pino({ level: config.LOG_LEVEL });
const database = createMongoConnection(logger);

void startServer(config, database, logger)
  .then(({ shutdown }) => installShutdownHandlers(shutdown, process, logger))
  .catch((error: unknown) => {
    logger.error({ err: error }, 'HTTP server failed to start');
    process.exitCode = 1;
  });
