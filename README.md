# Krikbuzz Live

**Every Ball. Every Battle. Every Prediction.** — An interactive, always-live simulated T20 cricket arena with native WebSocket streaming, ordered reconnect replay, over predictions, a live leaderboard, AI-moderated fan chat, async AI commentary, and grounded match Q&A.

Built for **AccioJob's India AI Open 2026 — Round 2 (Full Stack Developer, Build Track)**.

## Live Deployment

- **Frontend / Single-Domain URL:** https://krikbuzz-zb2i.onrender.com
- **Health Check:** https://krikbuzz-zb2i.onrender.com/api/health
- **Matches API:** https://krikbuzz-zb2i.onrender.com/api/matches
- **Native WebSocket Stream:** `wss://krikbuzz-zb2i.onrender.com/ws?matchId=demo&since=0`

> **Hosting Limitation Notice:** The current deployment runs on Render's **Free** instance plan, which spins down after **15 minutes of inactivity**. While idle sleep is active, WebSocket connections drop and the 3-second simulator pauses until the next HTTP request wakes the service (~30–60s cold start). Always-on continuous operation until **31 January 2027** requires upgrading to an always-on plan (e.g., Render Starter or Railway Hobby).

## Main Features

- **Always-Live Simulated T20 Match (`matchId: "demo"`)**: Generates realistic deliveries every 3 seconds independent of connected browsers, handling legal vs illegal deliveries (wides, no-balls), strike rotation, bowler rotation, chase targets, all-out endings, automatic match results, and automatic new cycles with globally increasing sequence numbers.
- **Native WebSocket Streaming & Replay (`ws`)**: Per-match rooms at `/ws?matchId=demo&since=<seq>` with single JSON serialization, 30s heartbeats, slow-consumer protection, exponential backoff + jitter reconnect, gap recovery, and high-water-mark replay buffering.
- **Authentication & Role Enforcement**: bcryptjs password hashing, JWT Bearer auth, normalized unique email, public signup strictly forced to `role: "fan"`, and backend `requireRole("admin")` protecting manual simulation and `/api/admin/status`.
- **Over Predictions & Live Leaderboard**: Predict `0-5`, `6-10`, or `11+` runs before the target over begins. Server-side locking blocks submissions once any ball (legal or illegal) starts the target over. Scoring awards **10 pts** exact, **3 pts** adjacent, **0 pts** non-adjacent, with atomic idempotent settlement, voided incomplete overs, podium rankings, streaks, and locked community pick distribution.
- **Moderated Fan Zone Chat**: MongoDB-backed match chat, rolling **5 messages per 10s** server limiter (`HTTP 429`), AI-powered abuse moderation (`HTTP 422`, never persisted or broadcast) with conservative fallback, smart scroll preservation, and private emails.
- **Grounded AI Features (Google Gemini API)**:
  - **Asynchronous Ball Commentary**: Runs outside the live delivery path with batching, bounded concurrency, timeout/retry, and honest `ai` / `pending` / `fallback` status tags.
  - **Ask the Match**: Deterministic backend statistics paired with constrained Gemini phrasing, numeric verification checks, prompt-injection guardrails, and refusal for out-of-scope questions.
  - **AI Innings Summary**: 3-highlight verified summary created asynchronously at innings completion.
- **Interactive Sports UI & Personalization**:
  - Broadcast-inspired **Midnight Navy (`#101D2E`) + Stadium Green (`#087F5B`) + Victory Gold (`#F4B942`)** design system with `Barlow Condensed` typography and original SVG team crests (`MMV`, `BST`, `JRX`, `CMN`).
  - Distinct **Guest Landing Page** vs **Personalized Fan Hub (`/dashboard`)** with unified performance summary strip, points progression curve, outcome split, and derived milestones.
  - Sticky 7-tab **Match Centre** (`Live`, `Scorecard`, `Commentary`, `Predictions`, `Fan Zone`, `Ask the Match`, `Insights`) with balanced 12-column sticky sidebars, expandable batting run-splits, filterable commentary, **Innings Worm Chart**, **Phase Comparison** (Powerplay / Middle / Death), **Historical Over Replay**, **Match Moments**, Voice Ask the Match, and offline PWA shell.

## Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, React Router 6, Redux Toolkit, Axios, Native WebSocket API, Recharts, Lucide React, React Hot Toast
- **Backend:** Node.js 20+, Express 4, MongoDB + Mongoose 8, `ws` (native WebSockets), JWT, bcryptjs, Zod, Helmet, express-rate-limit
- **AI:** Google Gemini API (`@google/generative-ai`) with provider abstraction and configurable `GEMINI_MODEL`
- **Testing:** Node.js test runner, Supertest, `ws` 50-client load script, Vitest + React Testing Library

## Prerequisites

- **Node.js** `>= 20.0.0` (tested on `v20.19.6`)
- **MongoDB** local instance (`v7+`) or **MongoDB Atlas** cluster

## Local Setup & Commands

1. **Install dependencies** from the repository root:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Set `MONGODB_URI`, `JWT_SECRET`, and optionally `GEMINI_API_KEY`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
   *(Port `5001` is the default local backend port to avoid colliding with macOS AirPlay Receiver on port `5000`. Vite reads `PORT` from root `.env` automatically.)*
3. **Seed accounts** (optional, required to log in as admin or use `/api/matches/demo/simulate`):
   ```bash
   npm run seed
   ```
   *(No default hardcoded passwords are shipped. Set `ADMIN_EMAIL` / `ADMIN_PASSWORD` and optionally `DEMO_FAN_EMAIL` / `DEMO_FAN_PASSWORD` in `.env` before running `npm run seed`.)*
4. **Start frontend and backend concurrently** (backend starts simulator automatically after binding):
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend HTTP: `http://localhost:5001`
   - Backend WS: `ws://localhost:5001/ws?matchId=demo&since=0`
5. **Or run independently**:
   ```bash
   cd server && npm run dev
   cd client && npm run dev
   ```

## Environment Variables

See [`.env.example`](.env.example), [`server/.env.example`](server/.env.example), and [`client/.env.example`](client/.env.example). Never commit `.env` files or real secrets.

| Variable | Side | Required | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | Server | Prod | `production` enables strict env validation & CORS |
| `PORT` | Server | Auto | Provided by host in prod (`5001` local default) |
| `CLIENT_ORIGIN` | Server | Split-domain | Comma-separated allowed frontend origins (no trailing slash) |
| `MONGODB_URI` | Server | Yes (prod) | MongoDB Atlas or local connection URI |
| `JWT_SECRET` | Server | Yes (prod) | Secret for signing JWT tokens (min 16 chars) |
| `JWT_EXPIRES_IN` | Server | Optional | Token expiry (default `1d`) |
| `AI_PROVIDER` | Server | Optional | `gemini` or `mock` |
| `GEMINI_API_KEY` | Server | For live AI | Google AI Studio key (never expose to client) |
| `GEMINI_MODEL` | Server | Optional | Default `gemini-2.0-flash` |
| `SIMULATOR_ENABLED` | Server | Optional | `true` by default |
| `SIMULATOR_INTERVAL_MS` | Server | Optional | Default `3000` (clamped ≤ 3000ms) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Server | Seed | Used by `npm run seed` to create admin account |
| `VITE_API_BASE_URL` | Client | Split-domain only | Backend URL for Vercel → Render/Railway (leave blank for single-domain) |
| `VITE_WS_URL` | Client | Split-domain only | Optional explicit `wss://.../ws` override |

## Testing Commands

```bash
npm run test:unit --workspace=server      # Pure cricket engine, predictions, rate limiter, analytics
npm run test:contract --workspace=server  # All exact REST API contracts against MongoDB
npm run test:ws --workspace=server        # Live WS broadcast + ordered reconnect replay
npm run test:client                       # Vitest + React Testing Library UI tests
npm run lint                              # ESLint across server & client
npm run build                             # Production Vite build (client/dist)
npm run test:load                         # 50-client native WS load & replay test
```

## Deployment

Supports **both** single-domain deployment (recommended, using [render.yaml](render.yaml) or [railway.json](railway.json)) and split-domain deployment (Vercel frontend with [client/vercel.json](client/vercel.json) + Render/Railway backend). See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for exact steps.

**Important:** The simulator must remain running continuously until **31 January 2027**. Use an always-on instance (avoid sleeping free-tier dynos).

## Known Limitations

- **Render Free tier sleep:** The live deployment currently uses Render Free, which spins down after 15 minutes of inactivity (dropping WebSockets and pausing the simulator until woken). Guaranteed always-on availability until 31 January 2027 requires an always-on paid plan (Render Starter or Railway Hobby).
- Single-instance process memory holds WebSocket room lists and the rolling 5/10s chat rate limiter. Multi-instance horizontal scaling requires Redis pub/sub + distributed simulator leader election (documented in [ARCHITECTURE.md](ARCHITECTURE.md)).
- Gemini free-tier quotas cannot sustain ~28,800 individual deliveries/day; batching (`AI_COMMENTARY_BATCH_SIZE=6`, `AI_COMMENTARY_FLUSH_MS=18000`), a 60s circuit-breaker cooldown, and honest `fallback` commentary tracking ensure the live feed never stalls.
- During the single 50-client production `wss://` load test (`seq 599..601`), 50/50 clients connected with `0` missing, `0` out-of-order, `0` replay errors, `p50=80ms`, `p95=102ms`, `max=103ms`, and `1` duplicate event recorded (`exit 1` strict threshold). See [docs/TESTING.md](docs/TESTING.md).

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System, DB, WS replay, AI, security, and 100k-fan scaling design
- [docs/API.md](./docs/API.md) — Exact REST & WebSocket API contracts
- [docs/TESTING.md](./docs/TESTING.md) — Executed test results & 50-client WS load metrics
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Hosting setup & post-deploy verification
- [docs/WALKTHROUGH.md](./docs/WALKTHROUGH.md) — Technical walkthrough reference
- [docs/AI_USAGE.md](./docs/AI_USAGE.md) — Accurate AI development & runtime usage log

*All matches displayed by Krikbuzz Live are simulated T20 fixtures for demonstration. No real-money wagering is supported.*
