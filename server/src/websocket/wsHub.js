import { WebSocketServer, WebSocket } from 'ws';
import { Ball } from '../models/Ball.js';

const HEARTBEAT_INTERVAL_MS = 30000;
const MAX_BUFFERED_BYTES = 1024 * 1024;
const VALID_MATCH_ID = /^[a-zA-Z0-9_-]{1,64}$/;

class MatchWebSocketHub {
  constructor() {
    this.wss = null;
    this.rooms = new Map();
    this.heartbeatTimer = null;
  }

  attach(server) {
    if (this.wss) return this.wss;

    this.wss = new WebSocketServer({
      server,
      path: '/ws',
      maxPayload: 32 * 1024,
    });

    // Listen for errors forwarded from the underlying HTTP server (e.g., EADDRINUSE)
    // so they are handled by server startup instead of crashing as unhandled events.
    this.wss.on('error', (err) => {
      if (err?.code === 'EADDRINUSE' || err?.code === 'EACCES') return;
      console.error('[ws] WebSocket server error:', err.message);
    });

    this.wss.on('connection', (ws, req) => {
      this.handleConnection(ws, req).catch((err) => {
        console.error('[ws] Connection setup error:', err.message);
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          ws.close(1011, 'Unable to initialize match stream');
        }
      });
    });

    this.heartbeatTimer = setInterval(() => {
      for (const room of this.rooms.values()) {
        for (const client of room) {
          if (!client.isAlive) {
            this.removeClient(client);
            client.ws.terminate();
            continue;
          }
          client.isAlive = false;
          try {
            client.ws.ping();
          } catch {
            this.removeClient(client);
          }
        }
      }
    }, HEARTBEAT_INTERVAL_MS);

    this.heartbeatTimer.unref?.();
    return this.wss;
  }

  parseParams(reqUrl) {
    const url = new URL(reqUrl || '/ws', 'http://localhost');
    const matchId = (url.searchParams.get('matchId') || 'demo').trim();
    const rawSince = url.searchParams.get('since');

    let since = null;
    if (rawSince !== null && rawSince !== '') {
      const parsed = Number.parseInt(rawSince, 10);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return { error: 'Invalid since sequence parameter' };
      }
      since = parsed;
    }

    if (!VALID_MATCH_ID.test(matchId)) {
      return { error: 'Invalid matchId parameter' };
    }

    return { matchId, since };
  }

  async handleConnection(ws, req) {
    const { matchId, since, error } = this.parseParams(req.url);
    if (error) {
      ws.close(1008, error);
      return;
    }

    const client = {
      ws,
      matchId,
      isAlive: true,
      mode: since !== null ? 'replaying' : 'live',
      buffer: [],
      lastSentSeq: since ?? 0,
    };

    ws.on('pong', () => {
      client.isAlive = true;
    });

    ws.on('close', () => {
      this.removeClient(client);
    });

    ws.on('error', () => {
      this.removeClient(client);
    });

    // Register before querying history so no live balls emitted during replay are missed.
    this.addClient(client);

    if (client.mode === 'replaying') {
      await this.replayMissedBalls(client, since);
    }
  }

  async replayMissedBalls(client, sinceSeq) {
    try {
      const missed = await Ball.find({
        matchId: client.matchId,
        seq: { $gt: sinceSeq },
      })
        .sort({ seq: 1 })
        .lean();

      if (client.ws.readyState !== WebSocket.OPEN) {
        this.removeClient(client);
        return;
      }

      let highWaterSeq = sinceSeq;
      for (const ball of missed) {
        const message = JSON.stringify(formatBallEvent(ball));
        this.safeSend(client, message);
        if (ball.seq > highWaterSeq) {
          highWaterSeq = ball.seq;
        }
      }

      // Buffer new balls until the reconnecting client finishes replay, then drain without duplicates.
      const pending = client.buffer.slice();
      client.buffer.length = 0;

      pending.sort((a, b) => (a.seq || 0) - (b.seq || 0));

      for (const item of pending) {
        if (item.seq !== null && item.seq <= highWaterSeq) {
          continue;
        }
        this.safeSend(client, item.payload);
        if (item.seq !== null && item.seq > highWaterSeq) {
          highWaterSeq = item.seq;
        }
      }

      client.lastSentSeq = highWaterSeq;
      client.mode = 'live';
    } catch (err) {
      console.error('[ws] Replay failed:', err.message);
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.close(1011, 'Replay failed');
      }
      this.removeClient(client);
    }
  }

  addClient(client) {
    if (!this.rooms.has(client.matchId)) {
      this.rooms.set(client.matchId, new Set());
    }
    this.rooms.get(client.matchId).add(client);
  }

  removeClient(client) {
    const room = this.rooms.get(client.matchId);
    if (!room) return;
    room.delete(client);
    if (room.size === 0) {
      this.rooms.delete(client.matchId);
    }
  }

  safeSend(client, payload) {
    if (client.ws.readyState !== WebSocket.OPEN) {
      this.removeClient(client);
      return;
    }

    if (client.ws.bufferedAmount > MAX_BUFFERED_BYTES) {
      this.removeClient(client);
      client.ws.close(1008, 'Slow consumer disconnected');
      return;
    }

    try {
      client.ws.send(payload);
    } catch {
      this.removeClient(client);
    }
  }

  broadcast(matchId, eventObj) {
    const room = this.rooms.get(matchId);
    if (!room || room.size === 0) return;

    const payload = JSON.stringify(eventObj);
    const seq = eventObj.type === 'ball' && Number.isFinite(eventObj.seq) ? eventObj.seq : null;

    for (const client of room) {
      if (client.mode === 'replaying') {
        client.buffer.push({ seq, payload });
        continue;
      }
      if (seq !== null && seq <= client.lastSentSeq) {
        continue;
      }
      this.safeSend(client, payload);
      if (seq !== null && seq > client.lastSentSeq) {
        client.lastSentSeq = seq;
      }
    }
  }

  broadcastBall(matchId, ball) {
    this.broadcast(matchId, formatBallEvent(ball));
  }

  getClientCount(matchId) {
    if (matchId) return this.rooms.get(matchId)?.size || 0;
    let total = 0;
    for (const room of this.rooms.values()) total += room.size;
    return total;
  }

  close() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.wss) {
      for (const room of this.rooms.values()) {
        for (const client of room) {
          client.ws.terminate();
        }
      }
      this.rooms.clear();
      this.wss.close();
      this.wss = null;
    }
  }
}

export function formatBallEvent(ball) {
  return {
    type: 'ball',
    seq: ball.seq,
    matchId: ball.matchId,
    cycleId: ball.cycleId,
    innings: ball.innings,
    over: ball.over,
    delivery: ball.delivery,
    ballLabel: ball.ballLabel,
    batter: ball.batter,
    nonStriker: ball.nonStriker,
    bowler: ball.bowler,
    batterRuns: ball.batterRuns,
    extras: ball.extras,
    extraType: ball.extraType,
    totalRuns: ball.totalRuns,
    deliveryType: ball.deliveryType,
    isLegal: ball.isLegal,
    isWicket: ball.isWicket,
    wicketDetails: ball.wicketDetails,
    overCompleted: ball.overCompleted,
    inningsCompleted: ball.inningsCompleted,
    matchCompleted: ball.matchCompleted,
    commentary: ball.commentary,
    commentaryStatus: ball.commentaryStatus,
    commentaryProvider: ball.commentaryProvider,
    scoreSnapshot: ball.scoreSnapshot,
    createdAt: ball.createdAt || new Date().toISOString(),
    publishedAt: Date.now(),
  };
}

export const wsHub = new MatchWebSocketHub();
