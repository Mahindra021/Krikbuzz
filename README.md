# Krikbuzz Live

**Every ball. Every moment.** — A real-time T20 cricket match centre with AI commentary, grounded match Q&A, over predictions, a live leaderboard, and AI-moderated fan chat.

Built for **AccioJob's India AI Open 2026 — Round 2 (Full Stack Developer, Build Track)**.

## Key Features

- **Always-Live Simulated T20 Match (`matchId: "demo"`)**: Generates realistic ball-by-ball deliveries every 3 seconds with legal/illegal ball rules (wides, no-balls), strike rotation, bowler rotation, chase targets, all-out handling, automatic match results, and automatic cycle restarts while maintaining strictly increasing global sequence numbers.
- **Native WebSocket Streaming & Replay (`ws`)**: Single-serialization room broadcasts at `/ws?matchId=demo&since=<seq>` with heartbeat cleanup, slow-consumer protection, and high-water-mark buffering to guarantee ordered, gap-free, duplicate-free reconnect replay.
- **Authentication & Role Enforcement**: Secure bcrypt password hashing, JWT Bearer tokens, public signup locked to `fan`, and backend `requireRole('admin')` guarding manual ball simulation and admin diagnostics.
- **Over Predictions & Live Leaderboard**: Predict `0-5`, `6-10`, or `11+` runs before an over begins. Server-side locking blocks predictions once the first delivery of the target over begins. Exact match earns 10 pts, adjacent bucket earns 3 pts, with idempotent settlement and real-time leaderboard broadcasts.
- **Moderated Fan Chat**: Real-time match chat backed by MongoDB, rolling 5-messages-per-10s server-side rate limiting (`HTTP 429`), and AI-powered abuse moderation (`HTTP 422` on abusive messages) with safe fallback handling.
- **Grounded AI Features**:
  - **Asynchronous Ball Commentary**: Runs outside the live delivery pipeline with bounded concurrency, batching, timeout/retry, and honest status tracking (`ai` / `pending` / `fallback`).
  - **Ask the Match**: Deterministic backend statistics paired with constrained AI phrasing, prompt-injection guardrails, and refusal for unrelated questions.
  - **AI Innings Summary**: 3-point verified summary generated asynchronously at the end of each innings.
- **Editorial Sports UI & Extras**:
  - Broadcast-inspired **Midnight Navy + Stadium Green + Victory Gold** design system with `Barlow Condensed` scoreboard typography and original SVG team crests (`MMV`, `BST`, `JRX`, `CMN`).
  - Distinct **Guest Landing Page** (hero, live preview, How to Play, leaderboard preview, archive results) vs **Authenticated Fan Hub (`/dashboard`)** (rank, points progression curve, exact vs partial accuracy, streaks, recent predictions).
  - Reorganized **Match Centre** with sticky tabs (`Live`, `Scorecard`, `Commentary`, `Predictions`, `Fan Zone`, `Ask the Match`, `Insights`), over-grouped delivery timeline, filterable commentary, **Worm Chart**, **Phase Breakdown** (Powerplay/Middle/Death), **Run Source Split**, **Historical Over Replay**, **Match Moments**, Voice Ask the Match, and offline PWA shell.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Redux Toolkit, Axios, Native WebSocket API, Recharts, Lucide React, React Hot Toast
- **Backend:** Node.js 20, Express 4, MongoDB + Mongoose 8, `ws` (native WebSockets), JWT, bcryptjs, Zod, Helmet, express-rate-limit
- **AI:** Google Gemini API (`@google/generative-ai`) with provider abstraction and configurable model name
- **Testing:** Node.js test runner, Supertest, `ws` 50-client load script, Vitest + React Testing Library

## Quick Start

1. **Install dependencies** from the repository root:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Fill in `MONGODB_URI`, `JWT_SECRET`, and optionally `GEMINI_API_KEY`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. **Seed admin account** (optional, required for admin simulation):
   ```bash
   npm run seed
   ```
4. **Start development servers** (Express + WebSocket on `:5001`, Vite proxy on `:5173`):
   ```bash
   npm run dev
   ```
   > **Note (macOS):** Port `5001` is used by default in local development because macOS AirPlay Receiver occupies port `5000`. Override `PORT` in your root `.env` file if needed — Vite automatically proxies `/api` and `/ws` to match.

   You can also start each process independently:
   ```bash
   # Backend (http://localhost:5001, ws://localhost:5001/ws)
   cd server && npm run dev

   # Frontend (http://localhost:5173)
   cd client && npm run dev
   ```
5. **Production build & start** (single-domain serving React + API + WebSocket):
   ```bash
   npm run build
   npm start
   ```

## Root Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run server and Vite client concurrently |
| `npm run build` | Build React production bundle into `client/dist` |
| `npm start` | Start Express + WebSocket + Simulator in production mode |
| `npm run seed` | Upsert admin (and optional demo fan) accounts from `.env` |
| `npm run lint` | Run ESLint across `server` and `client` |
| `npm run test:server` | Run server unit, integration, and contract tests |
| `npm run test:client` | Run client Vitest tests |
| `npm run test:contract` | Run API contract tests against MongoDB |
| `npm run test:ws` | Run WebSocket broadcast & ordered replay test |
| `npm run test:load` | Run 50-client native WebSocket load & replay script |

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design, Mermaid diagrams, concurrency, replay, and 100k-fan scaling analysis
- [docs/API.md](./docs/API.md) — Exact REST & WebSocket contracts and over-numbering conventions
- [docs/TESTING.md](./docs/TESTING.md) — Verification results including 50-client load test metrics
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Production deployment checklist (`render.yaml` included)
- [docs/WALKTHROUGH.md](./docs/WALKTHROUGH.md) — Technical walkthrough guide for every core subsystem
- [docs/AI_USAGE.md](./docs/AI_USAGE.md) — Accurate AI development & runtime provider usage log
- [docs/IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) — Original phased build plan

## Known Limitations

- Single-instance architecture by default: `chatRateLimiter` and `wsHub` rooms live in Node.js process memory. Horizontal scaling requires Redis pub/sub + distributed leader election (documented in `ARCHITECTURE.md`).
- Gemini free-tier quotas cannot process ~28,800 deliveries/day continuously; batching and honest `fallback` commentary status ensure the live feed never stalls.
- Live deployment URL is not yet provisioned — `render.yaml` and `docs/DEPLOYMENT.md` are ready for one-click deployment once MongoDB Atlas & Gemini credentials are supplied.
