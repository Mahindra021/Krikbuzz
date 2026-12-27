import http from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase, getDatabaseStatus } from './config/db.js';
import { env, validateEnv } from './config/env.js';
import { wsHub } from './websocket/wsHub.js';
import { matchSimulator } from './simulator/matchSimulator.js';
import { commentaryQueue } from './services/ai/commentaryQueue.js';
import { getAIStatus } from './services/ai/aiProvider.js';

function listenOnPort(server, port, host = '0.0.0.0') {
  return new Promise((resolve, reject) => {
    const onError = (err) => {
      server.off('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve();
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });
}

async function start() {
  validateEnv();
  await connectDatabase();
  const dbStatus = getDatabaseStatus();

  await matchSimulator.ensureDemoMatch();

  const app = createApp();
  const server = http.createServer(app);
  wsHub.attach(server);

  let isShuttingDown = false;
  const shutdown = async (signal, exitCode = 0) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`[krikbuzz] ${signal} received, shutting down gracefully...`);
    matchSimulator.stop();
    commentaryQueue.stop();
    wsHub.close();

    const forceExitTimer = setTimeout(() => {
      process.exit(exitCode || 1);
    }, 10000);
    forceExitTimer.unref?.();

    const finalize = async () => {
      try {
        await disconnectDatabase();
      } finally {
        clearTimeout(forceExitTimer);
        process.exit(exitCode);
      }
    };

    if (server.listening) {
      server.close(() => {
        finalize();
      });
    } else {
      await finalize();
    }
  };

  try {
    await listenOnPort(server, env.port, '0.0.0.0');
  } catch (err) {
    wsHub.close();
    await disconnectDatabase();

    if (err?.code === 'EADDRINUSE') {
      console.error(
        `[krikbuzz] Port ${env.port} is already in use. Stop the conflicting process or set a different PORT in your root .env file (for example, PORT=5002).`,
      );
      process.exit(1);
    }
    throw err;
  }

  server.on('error', (err) => {
    console.error('[krikbuzz] HTTP server error:', err.message);
  });

  if (env.simulatorEnabled) {
    await matchSimulator.start(env.simulatorIntervalMs);
  }

  await commentaryQueue.recoverPending('demo');

  const aiStatus = getAIStatus();
  console.log(
    `[krikbuzz] Server listening on port ${env.port} (HTTP + WebSocket /ws)`,
  );
  console.log(
    `[krikbuzz] env=${env.nodeEnv} db=${dbStatus.state} simulator=${env.simulatorEnabled ? `${env.simulatorIntervalMs}ms` : 'off'} ai=${aiStatus.provider}(${aiStatus.mode})`,
  );

  process.on('SIGINT', () => shutdown('SIGINT', 0));
  process.on('SIGTERM', () => shutdown('SIGTERM', 0));
}

start().catch(async (err) => {
  console.error('[krikbuzz] Failed to start server:', err?.message || err);
  matchSimulator.stop();
  commentaryQueue.stop();
  wsHub.close();
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
