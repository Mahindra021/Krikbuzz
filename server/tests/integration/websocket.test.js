import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import WebSocket from 'ws';
import mongoose from 'mongoose';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import { Match } from '../../src/models/Match.js';
import { Ball } from '../../src/models/Ball.js';
import { wsHub } from '../../src/websocket/wsHub.js';
import { matchSimulator } from '../../src/simulator/matchSimulator.js';
import { clearCustomAIProvider, setCustomAIProvider } from '../../src/services/ai/aiProvider.js';
import { commentaryQueue } from '../../src/services/ai/commentaryQueue.js';

const TEST_DB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/krikbuzz_test_ws';
let server;
let port;

function waitForMessages(ws, count, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const received = [];
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for ${count} WS messages (got ${received.length})`));
    }, timeoutMs);

    const onMessage = (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'ball') {
        received.push(msg);
        if (received.length >= count) {
          clearTimeout(timer);
          ws.off('message', onMessage);
          resolve(received);
        }
      }
    };

    ws.on('message', onMessage);
  });
}

before(async () => {
  process.env.NODE_ENV = 'test';
  await connectDatabase(TEST_DB_URI);
  await Promise.all([Match.deleteMany({}), Ball.deleteMany({})]);
  setCustomAIProvider({
    name: 'test-mock',
    generateJSON: async () => ({ lines: [] }),
  });

  await matchSimulator.ensureDemoMatch();
  const app = createApp();
  server = http.createServer(app);
  wsHub.attach(server);
  await new Promise((resolve) => server.listen(0, resolve));
  port = server.address().port;
});

after(async () => {
  commentaryQueue.stop();
  clearCustomAIProvider();
  wsHub.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.connection.dropDatabase();
  await disconnectDatabase();
});

describe('WebSocket Broadcast & Ordered Replay', () => {
  it('broadcasts live balls and replays missed sequences strictly in order without duplicates', async () => {
    const liveClient = new WebSocket(`ws://127.0.0.1:${port}/ws?matchId=demo`);
    await new Promise((resolve) => liveClient.once('open', resolve));

    const firstThreePromise = waitForMessages(liveClient, 3);
    await matchSimulator.simulateSingleDelivery('demo', { forcedOutcome: 'single' });
    await matchSimulator.simulateSingleDelivery('demo', { forcedOutcome: 'four' });
    await matchSimulator.simulateSingleDelivery('demo', { forcedOutcome: 'six' });
    const firstThree = await firstThreePromise;

    assert.deepEqual(
      firstThree.map((b) => b.seq),
      [1, 2, 3],
    );
    assert.equal(firstThree[0].type, 'ball');

    // Generate 3 more deliveries while a client is disconnected.
    await matchSimulator.simulateSingleDelivery('demo', { forcedOutcome: 'dot' });
    await matchSimulator.simulateSingleDelivery('demo', { forcedOutcome: 'double' });
    await matchSimulator.simulateSingleDelivery('demo', { forcedOutcome: 'single' });

    // Reconnect from since=2 and simultaneously emit seq=7 to exercise replay + live buffer merge.
    const replayClient = new WebSocket(`ws://127.0.0.1:${port}/ws?matchId=demo&since=2`);
    const replayPromise = waitForMessages(replayClient, 5);

    await new Promise((resolve) => setTimeout(resolve, 25));
    await matchSimulator.simulateSingleDelivery('demo', { forcedOutcome: 'four' });

    const replayed = await replayPromise;
    assert.deepEqual(
      replayed.map((b) => b.seq),
      [3, 4, 5, 6, 7],
    );

    liveClient.close();
    replayClient.close();
  });
});
