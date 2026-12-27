# AI Usage Log

This log accurately documents both AI-assisted development and runtime AI integration in Krikbuzz Live.

## 1. AI Development Tools Used

- **Antigravity (AI Coding Assistant)** — Assisted with architecture scaffolding, backend/frontend implementation, test authoring, debugging, and documentation drafting.

## 2. Key Areas Assisted & Reviewed

- **Scaffolding & Config**: Root npm workspaces, Express app factory, Vite/Tailwind setup, ESLint configuration, `render.yaml`.
- **Backend Core**: Mongoose models, pure T20 cricket scoring engine, serialized match simulator, native `ws` hub with high-water-mark replay, prediction locking/settlement, chat rate limiter, AI service layer.
- **Frontend UI**: Redux Toolkit store, `useMatchStream` reconnect hook, editorial light-first components (Scoreboard, Commentary, Scorecard, Match Pulse Recharts chart, Over Explorer, Predictions, Chat, Ask the Match, Admin console).
- **Bugs Caught & Fixed During Testing**:
  1. Corrected relative import path in `server/src/services/cricket/scoringEngine.js` (`../../constants/cricket.js`).
  2. Fixed Mongoose stripping empty `overRuns: {}` inside `Mixed` field `inningsState` by adding `{ minimize: false }` to `server/src/models/Match.js` and defensive initialization in `scoringEngine.js`. Caught by the real MongoDB contract test suite.
  3. Tightened production CORS callback in `server/src/app.js` to reject non-allowlisted origins.
  4. Resolved macOS `EADDRINUSE` conflict on port `5000` (occupied by `ControlCe` / AirPlay Receiver) by switching default dev port to `5001`, reading `PORT` dynamically in `client/vite.config.js`, attaching an `'error'` listener to `WebSocketServer`, moving simulator startup strictly after successful `server.listen()`, updating `scripts/dev.mjs` for clean process-group shutdown, and adding backend error/retry states on `HomePage.jsx` and `MatchCentrePage.jsx`.
  5. Completed full UI/UX redesign (`Midnight Navy #101D2E` + `Stadium Green #087F5B` + `Victory Gold #F4B942` + `Barlow Condensed` typography), original team SVG crests, distinct guest landing page vs personalized authenticated Fan Hub (`/dashboard`), broadcast scoreboard with innings-aware chase equation & subtle score pulse, over-grouped delivery timeline, filterable commentary, podium leaderboard, smart-scrolling Fan Zone chat, conversational Ask the Match assistant, Worm chart, Phase breakdown, Historical Over Replay, and branded split login/signup pages.
  6. Interactive Live Cricket Arena polish pass: reusable `Button.jsx` component, navbar live score ticker (hidden when disconnected), compact footer, connected How to Play journey, fixed `"View Scorecard →"` link and winner highlight on completed match cards, fixed stale boundary/wicket flash on reload/reconnect, animated over-lock progress bar on `PredictionPanel`, balanced full-width 12-column sticky sidebars on Commentary / Fan Zone / Ask the Match tabs (zero empty side space), expandable batter run-split bars in Scorecard, explicit Completed/Ongoing/Upcoming phase badges, unified Fan Hub performance summary strip, compact curve unlock state, and derived prediction milestones.
  7. Diagnosed and resolved production Gemini failure (`0/282` AI commentary) caused by deprecated/retired `gemini-2.0-flash` and silent `catch {}` blocks. Switched default model to `gemini-3.5-flash-lite`, enabled JSON mode (`responseMimeType: 'application/json'`, `maxOutputTokens: 1024`), tuned batching (`6` balls / `18000ms`), added 60s cooldown on `429`/`404`, and added sanitized error diagnostics in logs and `/admin`. Verified live in production (`53/57` completed recent balls AI-generated and `source: "ai"` on `Ask the Match`).

## 3. Runtime AI Provider Usage

- **SDK:** `@google/generative-ai` (Google Gemini API)
- **Model:** Configurable via `GEMINI_MODEL` (default `gemini-2.0-flash`)
- **Features using AI at runtime:**
  1. `commentaryQueue.js` — Batched asynchronous single-line ball commentary strictly grounded in delivery payload.
  2. `moderationService.js` — Structured JSON chat moderation allowing cricket banter while blocking abuse/harassment/threats.
  3. `askMatchService.js` — Natural phrasing of deterministic server-computed statistics with numeric verification check.
  4. `inningsSummaryService.js` — Three-highlight innings summaries.
- **Fallback Behavior:** When `GEMINI_API_KEY` is absent, timed out, or rate-limited, features degrade honestly to deterministic fallback logic (`commentaryStatus: "fallback"`, `source: "deterministic"` or `"fallback"`). Automated tests inject a clearly labeled `test-mock` provider.
- **Quota Note:** At 1 delivery every 3 seconds (~28,800/day), Gemini free-tier quotas cannot process every ball individually; batching and fallback status tracking keep live scores fast and accurate.
