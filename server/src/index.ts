import { createApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig();
const server = createApp().listen(config.PORT, () => {
  console.log(JSON.stringify({ level: 'info', msg: 'server listening', port: config.PORT }));
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
