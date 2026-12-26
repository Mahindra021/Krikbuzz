# Technical Walkthrough Guide

Use this concise reference to explain every key piece of Krikbuzz Live during a technical review.

1. **Project Structure** — npm workspaces monorepo (`client/` React+Vite+Redux, `server/` Express+Mongoose+ws). `server/src/app.js` is separated from `server/src/server.js` so tests can import Express without launching the background simulator.
2. **Authentication & Roles** — `server/src/services/authService.js` hashes passwords with bcryptjs and signs JWTs. Public signup always forces `role: "fan"`. `server/src/middleware/auth.js` exports `authenticate` and `requireRole('admin')`.
3. **Simulator & Concurrency** — `server/src/simulator/matchSimulator.js` uses a promise mutex (`runSerialized`) so automatic ticks and admin `POST /api/matches/:id/simulate` never collide. It persists `Ball` before updating `Match` and broadcasting.
4. **Cricket Rules & Overs** — Pure engine in `server/src/services/cricket/scoringEngine.js`. Wides/no-balls set `isLegal: false` and do not increment `legalBalls` or batter balls faced. `displayOvers = Math.floor(legalBalls / 6) + "." + (legalBalls % 6)`.
5. **Global Monotonic `seq`** — `lastSeq` never resets on innings or cycle restarts. On startup and before each delivery, the simulator checks the highest `seq` in `Ball` to survive unclean restarts.
6. **WebSocket Fan-Out** — `server/src/websocket/wsHub.js` organizes sockets by `matchId`, serializes each event once per room, runs 30s ping/pong heartbeats, and disconnects slow consumers exceeding 1 MB `bufferedAmount`.
7. **Ordered Replay** — Reconnecting clients enter `mode: "replaying"` with a `buffer` array *before* querying MongoDB for `seq > since`. Historical balls send first, then buffered live balls with `seq > highWaterSeq` drain in order.
8. **Prediction Locking & Settlement** — `server/src/services/predictions/predictionService.js` rejects predictions if *any* delivery exists for `(cycleId, innings, over)` and uses a compound unique index against concurrent duplicates. Over settlement uses atomic `{ _id, status: "pending" }` updates for idempotency.
9. **Chat Rate Limit & Moderation** — `server/src/controllers/chatController.js` checks the rolling 5-per-10s limiter (`rateLimiter.js`, returning `429`) before calling `moderationService.js` (`422` if abusive, never persisted or broadcast).
10. **Non-Blocking AI Commentary** — `server/src/services/ai/commentaryQueue.js` batches balls asynchronously with bounded concurrency and updates MongoDB + broadcasts `type: "commentary"` when done. Deterministic fallback text shows immediately so ball delivery never waits.
11. **Grounded Ask the Match** — `server/src/services/ai/askMatchService.js` classifies intent, computes exact numbers via `matchStatsService.js`, lets Gemini only rephrase the verified sentence, and rejects prompt injections or unsupported questions.
12. **Client Resilience** — `client/src/hooks/useMatchStream.js` tracks `lastSeq` in `localStorage`, reconnects with exponential backoff + jitter, detects sequence gaps, and displays the recovery count banner.
13. **Deployment** — Single-domain Express serves `/api/*`, upgrades `/ws`, and serves `client/dist` SPA assets (`render.yaml` ready).
14. **Scaling at 100k Fans** — Documented in `ARCHITECTURE.md` (event loop/memory, egress bandwidth, Redis pub/sub, distributed simulator lock, replay storms, AI quota).
