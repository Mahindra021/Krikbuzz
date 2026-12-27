# Architecture — Krikbuzz Live

This document reflects the actual implemented architecture inside `/Users/mahindrachoudhary/Krikbuzz`.

## 1. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Client["React 18 + Vite Client"]
    UI["Home / Fan Hub / Match Centre / Leaderboard / Auth / Admin"]
    Redux["Redux Toolkit (auth + match slices)"]
    API["Axios client (relative /api or VITE_API_BASE_URL)"]
    WSHook["useMatchStream (backoff + replay + gap recovery)"]
  end

  subgraph Server["Node.js 20 + Express 4 Server (0.0.0.0:PORT)"]
    REST["REST API (/api/*)"]
    Auth["JWT + Role Middleware (authenticate, requireRole)"]
    Sim["MatchSimulator (Promise Mutex)"]
    Engine["Pure T20 Scoring Engine"]
    WSHub["Native ws Hub (/ws rooms + replay buffer)"]
    Pred["Prediction & Idempotent Settlement"]
    Chat["Rolling Rate Limiter (5/10s) + Moderation"]
    AIQ["Async Commentary Queue (batched, bounded)"]
    Ask["Ask the Match (Deterministic Stats + LLM)"]
    Static["Static SPA fallback (client/dist)"]
  end

  DB[("MongoDB (Mongoose 8)")]
  Gemini["Google Gemini API (@google/generative-ai)"]

  UI --> Redux
  API <-->|"HTTP JSON"| REST
  WSHook <-->|"Native ws / wss"| WSHub
  REST --> Auth
  REST --> Pred
  REST --> Chat
  REST --> Ask
  Sim --> Engine
  Sim -->|"1. Persist Ball & Match"| DB
  Sim -->|"2. Broadcast once per room"| WSHub
  Sim -->|"3. Enqueue async"| AIQ
  Sim -->|"On over end"| Pred
  AIQ --> Gemini
  AIQ -->|"Update & broadcast commentary"| DB
  AIQ --> WSHub
  Chat --> Gemini
  Ask --> DB
  Ask --> Gemini
  WSHub -->|"Replay seq > since"| DB
```

## 2. Frontend Architecture

- **State Management:** Redux Toolkit with two focused slices:
  - `authSlice.js` — stores JWT token & public user profile in `localStorage` (`krikbuzz_token`, `krikbuzz_user`), clears automatically on logout or `krikbuzz:unauthorized` (`401`).
  - `matchSlice.js` — active match detail, scoreboard, deduped rolling balls window (`seq`-sorted), commentary patches, analytics (`wormData`, `phaseStats`, `boundarySplit`, `moments`), leaderboard, chat messages, connection status, and offline scorecard snapshot (`localStorage`).
- **Dual-Mode Deployment Networking:**
  - Single-domain (default): Axios calls relative `/api`, WebSocket connects to same-origin `ws(s)://<host>/ws`.
  - Split-domain (Vercel + Render/Railway): optional `VITE_API_BASE_URL` and `VITE_WS_URL` override endpoints at build time without exposing any secrets.
- **PWA Shell (`client/public/sw.js`):** Caches only same-origin static shell assets; never caches `/api/*`, `/ws`, or cross-origin requests.

## 3. Backend Architecture & Startup Order

Express app creation (`server/src/app.js`) is separated from HTTP/WS startup (`server/src/server.js`) so integration and contract tests import Express without starting the continuous simulator.

Guaranteed startup sequence (`server/src/server.js`):
1. Load & validate environment variables (`validateEnv()`).
2. Connect to persistent MongoDB (`connectDatabase()`).
3. Ensure `matchId: "demo"` exists (`matchSimulator.ensureDemoMatch()`).
4. Create Express app (`createApp()`) and HTTP server (`http.createServer(app)`).
5. Attach native `ws` server (`wsHub.attach(server)`) with error listener.
6. Bind `0.0.0.0:PORT` (graceful `EADDRINUSE` exit before starting background loops).
7. Start continuous match simulator (`matchSimulator.start()`).
8. Recover pending commentary jobs (`commentaryQueue.recoverPending('demo')`).
9. Register `SIGINT` / `SIGTERM` graceful shutdown handlers.

## 4. Database Architecture & Relationships

```mermaid
erDiagram
  USER ||--o{ PREDICTION : submits
  USER ||--o{ CHAT_MESSAGE : sends
  MATCH ||--o{ BALL : contains
  MATCH ||--o{ PREDICTION : tracks
  MATCH ||--o{ INNINGS_SUMMARY : summarizes

  USER {
    ObjectId _id
    string name
    string email UK
    string passwordHash
    string role
    Date createdAt
  }
  MATCH {
    string matchId UK
    number cycleNumber
    string cycleId
    string status
    number currentInnings
    number lastSeq
    object inningsState
    array previousMatches
  }
  BALL {
    string matchId
    string cycleId
    number seq
    number innings
    number over
    number delivery
    boolean isLegal
    string commentaryStatus
  }
  PREDICTION {
    ObjectId userId
    string matchId
    string cycleId
    number innings
    number over
    string bucket
    string status
    number actualRuns
    number points
  }
  CHAT_MESSAGE {
    ObjectId userId
    string matchId
    string senderName
    string text
    string moderationStatus
    Date createdAt
  }
  INNINGS_SUMMARY {
    string matchId
    string cycleId
    number innings
    array highlights
    string status
  }
```

Key compound indexes:
- `Ball`: `{ matchId: 1, seq: 1 }` unique — guarantees ordered replay without duplicates.
- `Ball`: `{ matchId: 1, cycleId: 1, innings: 1, over: 1 }` — fast prediction lock check.
- `Prediction`: `{ userId: 1, matchId: 1, cycleId: 1, innings: 1, over: 1 }` unique — prevents duplicate picks under concurrency.
- `InningsSummary`: `{ matchId: 1, cycleId: 1, innings: 1 }` unique.
- `ChatMessage`: `{ matchId: 1, createdAt: -1 }`.
- `Match` schema uses `{ minimize: false }` so empty objects (e.g. initial `overRuns: {}`) are preserved.

## 5. Ordered WebSocket Reconnection & Replay

```mermaid
sequenceDiagram
  participant C as Client (useMatchStream)
  participant W as wsHub (/ws)
  participant D as MongoDB (Ball)

  C->>W: Connect /ws?matchId=demo&since=103
  W->>W: Register in room (mode="replaying", buffer=[])
  W->>D: Ball.find({ matchId: "demo", seq: { $gt: 103 } }).sort({ seq: 1 })
  Note over W: Live ball #106 arrives during query
  W->>W: Push #106 to client.buffer
  D-->>W: Returns [#104, #105]
  W-->>C: Send #104, #105 (highWaterSeq=105)
  W->>W: Drain buffer skipping seq <= 105, send #106
  W->>W: Switch mode="live"
```

## 6. Match Simulation, Concurrency & Recovery

- **Single Mutex Queue:** `matchSimulator.runSerialized()` serializes both automatic timer ticks and admin `POST /api/matches/:id/simulate` requests.
- **Persistence Before Broadcast:** Every `Ball` is written first, then `Match` state updates, then `wsHub.broadcastBall()` publishes once to all clients in the room.
- **Crash-Safe Sequence Recovery:** Before each delivery, the simulator compares `match.lastSeq` against the max `seq` persisted in `Ball`.
- **Automatic Cycle Restart:** After innings 2 completes, the simulator waits a brief cooldown (`6000ms`), records the result in `previousMatches`, and starts a fresh cycle while preserving `lastSeq` monotonically.

## 7. Prediction Locking & Settlement Flow

- Accepted buckets: `0-5`, `6-10`, `11+`.
- **Locking:** Server queries `Ball.exists({ matchId, cycleId, innings, over })`. If any delivery (legal or illegal) has started in that over, the prediction is rejected with `HTTP 409`.
- **Scoring:** Exact bucket = `10 pts`, adjacent = `3 pts`, non-adjacent = `0 pts`. Incomplete overs at innings end are marked `void` (`0 pts`).
- **Idempotency:** Each update filters on `{ _id, status: "pending" }` so repeated settlement never double-awards points.

## 8. Authentication, Chat Moderation & AI Pipeline

- **Auth:** bcryptjs (10 rounds), `passwordHash` excluded (`select: false`), JWT signed with `JWT_EXPIRES_IN`, public signup strictly sets `role: "fan"`.
- **Chat Moderation:** Rolling 5 messages per 10 seconds per user (`HTTP 429`) checked before moderation. Obvious severe abuse/threats blocked immediately; clean candidates checked via Gemini structured JSON (`{ allowed, category, reason }`). Abusive messages return `HTTP 422` and are neither saved nor broadcast.
- **Async Commentary:** Queued outside the live delivery path (`AI_COMMENTARY_BATCH_SIZE=3`, `AI_MAX_CONCURRENCY=2`), retried once with timeout, tracked honestly as `ai`, `pending`, or `fallback`.
- **Grounded Ask the Match:** Deterministic backend intent classification and statistics computation (`matchStatsService.js`). Gemini only rephrases `VERIFIED_FACT`, and a regex check verifies every number from `VERIFIED_FACT` appears unaltered; otherwise the deterministic sentence is returned. Prompt injections and unrelated questions are rejected.

## 9. Security & Reliability

- Helmet headers, normalized strict production CORS allowlist, 100kb JSON body limit, global (`300/min`) and auth (`30/min`) rate limits, Zod validation on all inputs, no mass assignment, safe React text escaping, `0.0.0.0` binding for container hosts, and explicit startup validation in production.

## 10. Scalability Limitations (100,000 Simultaneous Fans)

At 100k concurrent connections on a single Node.js instance, the bottlenecks hit first would be:
1. Single-process WebSocket memory and synchronous broadcast event-loop pressure.
2. Outgoing bandwidth and slow mobile consumers.
3. In-memory `wsHub` rooms and `chatRateLimiter` requiring Redis pub/sub + Redis rate limiting across replicas.
4. Duplicate simulators requiring distributed leader election.
5. Reconnect replay storms querying MongoDB directly (mitigate with Redis ring buffer).
6. AI provider quota & latency under high fan volume.

## 11. Current Limitations

- Designed and load-tested for single-instance deployment (`50` concurrent WS clients verified at `4ms` max latency locally).
- Redis horizontal scaling and Web Push (VAPID) notifications are not implemented in this submission.
