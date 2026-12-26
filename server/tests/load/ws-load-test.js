import WebSocket from 'ws';

const TARGET_WS_URL = process.env.LOAD_WS_URL || 'ws://127.0.0.1:5000/ws';
const TARGET_API_URL = process.env.LOAD_API_URL || 'http://127.0.0.1:5000';
const MATCH_ID = process.env.LOAD_MATCH_ID || 'demo';
const CLIENT_COUNT = Number.parseInt(process.env.LOAD_CLIENTS || '50', 10);
const EXPECTED_LIVE_BALLS = Number.parseInt(process.env.LOAD_BALLS || '3', 10);
const TIMEOUT_MS = Number.parseInt(process.env.LOAD_TIMEOUT_MS || '25000', 10);

async function getCurrentSeq() {
  const res = await fetch(`${TARGET_API_URL}/api/matches`);
  if (!res.ok) throw new Error(`Failed to fetch matches: HTTP ${res.status}`);
  const data = await res.json();
  const match = (data.matches || []).find((m) => m.id === MATCH_ID || m.matchId === MATCH_ID);
  if (!match) throw new Error(`Match "${MATCH_ID}" not found`);
  return match.lastSeq || 0;
}

function connectClient(sinceSeq) {
  return new Promise((resolve, reject) => {
    const url = `${TARGET_WS_URL}?matchId=${encodeURIComponent(MATCH_ID)}&since=${sinceSeq}`;
    const ws = new WebSocket(url);
    const state = {
      ws,
      received: new Map(),
      duplicates: 0,
      outOfOrder: 0,
      lastSeq: sinceSeq,
      latenciesMs: [],
      errors: [],
    };

    const timer = setTimeout(() => {
      reject(new Error(`WS connect timeout for ${url}`));
    }, 10000);

    ws.once('open', () => {
      clearTimeout(timer);
      resolve(state);
    });

    ws.on('error', (err) => {
      state.errors.push(err.message);
      clearTimeout(timer);
      reject(err);
    });

    ws.on('message', (raw) => {
      const receivedAt = Date.now();
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        state.errors.push('Invalid JSON payload');
        return;
      }
      if (msg.type !== 'ball') return;

      if (state.received.has(msg.seq)) {
        state.duplicates += 1;
        return;
      }
      if (msg.seq < state.lastSeq) {
        state.outOfOrder += 1;
      }
      state.lastSeq = Math.max(state.lastSeq, msg.seq);
      state.received.set(msg.seq, msg);

      if (Number.isFinite(msg.publishedAt)) {
        state.latenciesMs.push(Math.max(0, receivedAt - msg.publishedAt));
      }
    });
  });
}

async function run() {
  const startSeq = await getCurrentSeq();
  console.log(`[load] Connecting ${CLIENT_COUNT} native WS clients to ${TARGET_WS_URL} (since=${startSeq})`);

  const clients = await Promise.all(Array.from({ length: CLIENT_COUNT }, () => connectClient(startSeq)));
  console.log(`[load] All ${clients.length} clients connected. Waiting for ${EXPECTED_LIVE_BALLS} deliveries...`);

  const targetSeq = startSeq + EXPECTED_LIVE_BALLS;
  const deadline = Date.now() + TIMEOUT_MS;

  while (Date.now() < deadline) {
    const allReady = clients.every((c) => c.lastSeq >= targetSeq);
    if (allReady) break;
    await new Promise((r) => setTimeout(r, 200));
  }

  // Test disconnect + ordered replay on 10 clients.
  const replaySubset = clients.slice(0, Math.min(10, clients.length));
  const replaySince = Math.max(0, startSeq);
  for (const c of replaySubset) {
    c.ws.close();
  }

  const reconnected = await Promise.all(replaySubset.map(() => connectClient(replaySince)));
  await new Promise((r) => setTimeout(r, 1500));

  let missingCount = 0;
  let duplicateCount = 0;
  let outOfOrderCount = 0;
  const allLatencies = [];

  for (const c of clients) {
    duplicateCount += c.duplicates;
    outOfOrderCount += c.outOfOrder;
    for (let s = startSeq + 1; s <= targetSeq; s += 1) {
      if (!c.received.has(s)) missingCount += 1;
    }
    allLatencies.push(...c.latenciesMs);
  }

  let replayFailures = 0;
  for (const rc of reconnected) {
    for (let s = replaySince + 1; s <= targetSeq; s += 1) {
      if (!rc.received.has(s)) replayFailures += 1;
    }
    if (rc.duplicates > 0 || rc.outOfOrder > 0) replayFailures += 1;
    rc.ws.close();
  }

  for (const c of clients) {
    if (c.ws.readyState === WebSocket.OPEN) c.ws.close();
  }

  allLatencies.sort((a, b) => a - b);
  const p50 = allLatencies.length ? allLatencies[Math.floor(allLatencies.length * 0.5)] : 0;
  const p95 = allLatencies.length ? allLatencies[Math.floor(allLatencies.length * 0.95)] : 0;
  const max = allLatencies.length ? allLatencies[allLatencies.length - 1] : 0;

  console.log('[load] Results:');
  console.log(`  Clients:        ${CLIENT_COUNT}`);
  console.log(`  Seq range:      ${startSeq + 1}..${targetSeq}`);
  console.log(`  Missing:        ${missingCount}`);
  console.log(`  Duplicates:     ${duplicateCount}`);
  console.log(`  Out-of-order:   ${outOfOrderCount}`);
  console.log(`  Replay errors:  ${replayFailures}`);
  console.log(`  Latency p50:    ${p50} ms`);
  console.log(`  Latency p95:    ${p95} ms`);
  console.log(`  Latency max:    ${max} ms`);

  const passed =
    missingCount === 0 &&
    duplicateCount === 0 &&
    outOfOrderCount === 0 &&
    replayFailures === 0 &&
    max <= 1000;

  if (!passed) {
    console.error('[load] FAILED load verification');
    process.exit(1);
  }

  console.log('[load] PASSED 50-client WebSocket load & replay verification');
}

run().catch((err) => {
  console.error('[load] Error:', err.message);
  process.exit(1);
});
