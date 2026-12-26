# Krikbuzz Live — Implementation Plan

## Objective

Build **Krikbuzz Live**, a real-time T20 cricket match centre with AI for AccioJob's India AI Open 2026 (Round 2, Full Stack Developer — Build track).

- **Workspace:** `/Users/mahindrachoudhary/Krikbuzz`
- **Repository:** `https://github.com/Mahindra021/Krikbuzz.git` (`main`)
- **Runtime:** Node.js v20.19.6, npm 10.8.2, local MongoDB v7.0.28 (MongoDB Atlas ready)

## Architectural Approach

- Monorepo-style npm workspaces with `client/` (React + Vite + Tailwind CSS + Redux Toolkit) and `server/` (Express + Mongoose + native `ws` WebSocket server).
- MVC with a dedicated service layer: controllers handle HTTP translation, services hold business logic, models define Mongoose schemas and indexes, middleware handles auth, role checks, validation, and rate limiting.
- Express app factory (`server/src/app.js`) is separated from HTTP/WS startup (`server/src/server.js`) so integration and contract tests can import the app without starting the background simulator.
- Cricket scoring logic (`server/src/services/cricket/`) is pure, deterministic given an outcome, and independent of Express and React.
- Single-domain production deployment: Express serves `/api/*`, upgrades `/ws`, returns JSON 404 for unknown `/api/*` routes, and serves the Vite production build for all other routes.

## Over-Numbering and Sequence Conventions

- `seq`: strictly increasing positive integer per `matchId` (`demo`). Never resets across innings, match cycles, or server restarts.
- `legalBalls`: count of legal deliveries in the current innings (wides and no-balls do not increment `legalBalls`).
- `displayOvers`: `Math.floor(legalBalls / 6) + "." + (legalBalls % 6)`.
- `over`: **1-indexed** integer representing the target/current over (`1` through `20`). A delivery bowled when `legalBalls` before the delivery is `0..5` belongs to `over = 1`; `6..11` belongs to `over = 2`, etc.
- Prediction locking: a prediction for `(innings, over)` is allowed only while the match is in that innings (or prior to it) and **no delivery (legal or illegal)** has been recorded for `(cycleId, innings, over)` yet.
- Incomplete overs: if an innings ends before 6 legal deliveries are completed in an over, predictions for that over are marked `void` with `0` points rather than arbitrarily scored.

## Execution Phases

1. **Foundation (`chore`)** — Root npm workspaces, `.gitignore`, `.env.example`, Express app skeleton, MongoDB connection manager, `/api/health`, Vite + Tailwind React skeleton.
2. **Authentication & Roles (`feat` / `test`)** — User model, bcrypt hashing, JWT issuance/verification, `auth` & `requireRole` middleware, admin seed script, signup/login endpoints, contract & integration tests.
3. **Cricket Engine & Simulator (`feat` / `test`)** — Match/Ball/InningsSummary models, pure T20 scoring engine (dots, singles–triples, 4/6, wickets, wides, no-balls, strike rotation, bowler rotation, chase/all-out/restart), atomic/serialized mutation queue, persistent simulator service, `/api/matches`, `/api/matches/:id/balls`, admin `/api/matches/:id/simulate`, unit & integration tests.
4. **Real-Time WebSocket Hub (`feat` / `test`)** — Native `ws` server at `/ws?matchId=<id>&since=<seq>`, per-match rooms, single-serialization broadcast, heartbeat cleanup, backpressure guard, high-water-mark replay buffering (no gaps, duplicates, or out-of-order deliveries), 50-client load test script.
5. **Predictions & Leaderboard (`feat` / `test`)** — Prediction model with compound unique index, server-side locking, idempotent over settlement (10 / 3 / 0 points, void incomplete overs), deterministic leaderboard ranking, real-time leaderboard broadcast, tests.
6. **Fan Chat & Moderation (`feat` / `test`)** — ChatMessage model, rolling 5-per-10s server-side rate limiter (HTTP 429), AI moderation with structured output and conservative fallback (HTTP 422 on abusive text), WS broadcast, history endpoint, tests.
7. **AI Features (`feat` / `test`)** — Provider abstraction (Gemini SDK + configurable model + test mock mode), asynchronous bounded-concurrency commentary worker with retry/timeout/fallback tracking, deterministic stats + grounded `Ask the Match` assistant with prompt-injection guardrails, AI innings summary generation, tests.
8. **Frontend Match Centre (`feat`)** — Editorial light-first design system (`#F5F7F6`, `#176B52`, tabular numerals), original SVG wordmark, responsive shell, Home, Auth pages, Live Match Centre (Scoreboard, Commentary, Scorecard, Predictions, Fan Zone, Ask the Match), Leaderboard, Profile, Admin dashboard, resilient WS hook with exponential backoff & recovery banner.
9. **Differentiators & Extras (`feat`)** — Match Pulse (Recharts over-by-over run chart & momentum stats), Interactive Over Explorer, Match Moments highlights, Prediction Insights, Smart suggested questions, Voice Ask the Match, Offline PWA manifest + service worker caching last scorecard.
10. **QA, Verification & Documentation (`test` / `docs`)** — Unit/integration/contract/frontend/load tests, production build, linting, browser inspection across desktop/tablet/mobile widths, `README.md`, `ARCHITECTURE.md`, `docs/API.md`, `docs/TESTING.md`, `docs/DEPLOYMENT.md`, `docs/WALKTHROUGH.md`, `docs/AI_USAGE.md`.

## Security & Reliability Checklist

- No secrets committed; `.env` ignored; `.env.example` uses placeholders only.
- Public signup always sets `role: "fan"`.
- Helmet, CORS allowlist/same-origin, JSON body limits, centralized error handler, Zod validation.
- No mass assignment; sanitized chat output via React text escaping.
- Graceful shutdown closing simulator, commentary queue, WebSocket server, HTTP server, and Mongoose connection.
