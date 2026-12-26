import http from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env, validateEnv } from './config/env.js';
import { wsHub } from './websocket/wsHub.js';
import { matchSimulator } from './simulator/matchSimulator.js';
import { commentaryQueue } from './services/ai/commentaryQueue.js';

async function start() {
  validateEnv();
  await connectDatabase();

  const app = createApp();
  const server = http.createServer(app);
  wsHub.attach(server);

  await matchSimulator.ensureDemoMatch();
  await commentaryQueue.recoverPending('demo');

  if (env.simulatorEnabled) {
    await matchSimulator.start(env.simulatorIntervalMs);
  }

  server.listen(env.port, () => {
    console.log(`[krikbuzz] Server listening on port ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`[krikbuzz] ${signal} received, shutting down gracefully...`);
    matchSimulator.stop();
    commentaryQueue.stop();
    wsHub.close();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[krikbuzz] Failed to start server:', err);
  process.exit(1);
});
