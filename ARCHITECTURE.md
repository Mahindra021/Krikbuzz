# Architecture — Krikbuzz Live

## 1. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Client["React + Vite Client (Single-Domain)"]
    UI["Match Centre / Home / Leaderboard / Admin"]
    Redux["Redux Toolkit Store"]
    WSHook["useMatchStream (backoff + replay)"]
  end

  subgraph Server["Node.js + Express Server"]
    API["REST API (/api/*)"]
    Auth["JWT + Role Middleware"]
    Sim["MatchSimulator (Mutex Serialized)"]
    Engine["Pure T20 Scoring Engine"]
    WSHub["Native ws Hub (/ws rooms + replay)"]
    Pred["Prediction & Settlement Service"]
    Chat["Rate Limiter (5/10s) + Moderation"]
    AIQ["Async Commentary Queue (batched)"]
    Ask["Ask the Match (Verified Stats + LLM)"]
  end

  DB[("MongoDB (Mongoose 8)")]
  Gemini["Google Gemini API"]

  UI <-->|HTTP JSON /api| API
  WSHook <-->|Native WS /ws| WSHub
  API --> Auth
  API --> Pred
  API --> Chat
  API --> Ask
  Sim --> Engine
  Sim -->|1. Persist Ball & Match| DB
  Sim -->|2. Broadcast immediately| WSHub
  Sim -->|3. Enqueue async| AIQ
  Sim -->|On over end| Pred
  AIQ --> Gemini
  AIQ -->|Update & broadcast commentary| DB
  AIQ --> WSHub
  Chat --> Gemini
  Ask --> DB
  Ask --> Gemini
  WSHub -->|Replay since seq| DB
```

## 2. Database Schema & Indexes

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
  }
  MATCH {
    string matchId UK
    string cycleId
    string status
    number currentInnings
    number lastSeq
    object inningsState
  }
  BALL {
    string matchId
    string cycleId
    number seq
    number innings
    number over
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
    number points
  }
  CHAT_MESSAGE {
    ObjectId userId
    string matchId
    string senderName
    string text
    string moderationStatus
  }
```

Key compound indexes:
- `Ball`: `{ matchId: 1, seq: 1 }` unique (guarantees monotonic ordered replay without duplicates).
- `Ball`: `{ matchId: 1, cycleId: 1, innings: 1, over: 1 }` (fast lock check for prediction windows).
- `Prediction`: `{ userId: 1, matchId: 1, cycleId: 1, innings: 1, over: 1 }` unique (prevents duplicate submissions even under concurrent requests).
- `ChatMessage`: `{ matchId: 1, createdAt: -1 }`.

## 3. Ordered WebSocket Reconnection & Replay

```mermaid
sequenceDiagram
  participant C as Browser / WS Client
  participant W as wsHub (/ws)
  participant D as MongoDB (Ball)

  C->>W: Connect /ws?matchId=demo&since=103
  W->>W: Add client to room (mode = "replaying", buffer = [])
  W->>D: Find matchId=demo, seq > 103, sort seq ASC
  Note over W: Live ball #106 arrives during DB query
  W->>W: Append #106 to client.buffer
  D-->>W: Return [#104, #105]
  W-->>C: Send #104, #105 (highWaterSeq = 105)
  W->>W: Drain buffer (skip seq <= 105), send #106
  W->>W: Switch client mode = "live"
```

This eliminates the classic race condition between reading historical rows and receiving live broadcasts.

## 4. Concurrency & Consistency Strategy

- **Simulation Mutex**: `matchSimulator.runSerialized()` chains all automatic ticks and admin `POST /api/matches/:id/simulate` requests on a single promise queue so two deliveries never compute from the same stale match snapshot.
- **Persistence Before Broadcast**: Every delivery is saved to `Ball` first, then `Match` is updated, then `wsHub.broadcastBall()` publishes the serialized JSON once for the entire room.
- **Monotonic Sequence Recovery**: On startup and before each delivery, the simulator checks the max `seq` in `Ball` so an unclean crash between saving a ball and updating `Match` never reuses a sequence number.
- **Idempotent Settlement**: `settleCompletedOver()` updates each prediction using `{ _id, status: "pending" }` so repeated settlement calls never award points twice.

## 5. AI Guardrails & Non-Blocking Pipeline

- **Ball Commentary**: Enqueued in `commentaryQueue.js` outside the live ball path. Uses small batches (`AI_COMMENTARY_BATCH_SIZE=3`), bounded concurrency (`AI_MAX_CONCURRENCY=2`), timeout/retry, and honest `commentaryStatus` (`ai`, `pending`, or `fallback`).
- **Ask the Match**: Backend classifies intent and computes all numbers deterministically in `matchStatsService.js`. Gemini only rephrases the verified fact sentence, and a regex check verifies every number from `VERIFIED_FACT` appears unaltered in the output; otherwise the deterministic verified fact is returned.
- **Chat Moderation**: User text is wrapped in `<chat_message>` tags as untrusted data. Obvious threats/abuse are blocked pre-check, AI returns structured JSON `{ allowed, category, reason }`, and unavailable AI falls back conservatively rather than silently bypassing moderation.

## 6. Security Decisions

- Public signup strictly forces `role: "fan"`.
- Passwords hashed with bcryptjs (10 rounds); `passwordHash` has `select: false` on schema.
- JWT signed with configurable expiration (`JWT_EXPIRES_IN`); `authenticate` and `requireRole` verify tokens against MongoDB on protected endpoints.
- Helmet headers, strict production CORS allowlist, 100kb JSON body limit, global and auth rate limits, rolling 5/10s chat rate limiter, Zod validation on all write routes.
- No secrets committed; `.env` is ignored; Gemini API key never touches client/Vite code.

## 7. What Would Break First at 100,000 Simultaneous Fans?

This single-instance deployment is designed and load-tested for ~50+ concurrent connections on one Node process. At **100,000 simultaneous fans**, the following bottlenecks would hit first (in rough order):

1. **Single-Process WebSocket Memory & Event Loop**: 100k TLS + `ws` sockets consume multiple GB of RAM and saturate a single Node.js event loop during synchronous `JSON.stringify` / `ws.send` fan-out loops.
2. **Outgoing Network Bandwidth / Slow Consumers**: At 1 ball every 3s (~1.5 KB JSON), fan-out is ~50 MB/s sustained egress before chat/commentary events. Slow mobile clients cause buffered writes unless terminated or offloaded.
3. **No Horizontal Broadcast Layer**: In-memory `rooms` maps mean a second Node instance cannot reach clients connected to the first. Fix: add **Redis Pub/Sub** (or Kafka/NATS) to broadcast events across horizontally scaled WS gateways behind a load balancer.
4. **Duplicate Simulators & In-Memory Rate Limiter**: Multiple server replicas would each run the simulator and maintain separate `chatRateLimiter` windows. Fix: distributed leader lock (Redis/Mongo lease) for the simulator and Redis-backed sliding-window rate limiting.
5. **Reconnection Replay Storms (MongoDB Read Pressure)**: If a brief blip disconnects 100k clients simultaneously, 100k concurrent `Ball.find({ seq: { $gt: since } })` queries would overwhelm MongoDB. Fix: cache the latest N deliveries in Redis sorted sets / ring buffer and use CDN-friendly edge caching or staggered jittered reconnects.
6. **AI API Quota & Latency**: Continuous ball generation produces ~28,800 deliveries/day; fan Q&A and chat moderation scale with active users. Fix: cache common `Ask the Match` intents per `seq`, batch commentary strictly, and use tiered moderation (fast classifier + LLM escalation).

## 8. Future Improvements

- Optional Redis pub/sub adapter for multi-instance WebSocket fan-out.
- Persistent MongoDB TTL or archival policy for historical match cycles beyond `demo`.
- Web Push notifications (VAPID) for wicket alerts.
- Automated Playwright visual regression suite across 320px/390px/768px/1440px viewports.
