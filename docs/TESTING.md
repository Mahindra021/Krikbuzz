# Testing & Verification Report

All numbers below come directly from executed test runs on Node.js `v20.19.6` with local MongoDB `v7.0.28`.

## Commands

```bash
npm run test:unit --workspace=server   # Pure cricket engine, predictions, rate limiter, analytics
npm run test:contract --workspace=server # All exact REST API contracts against MongoDB
npm run test:ws --workspace=server     # Live WS broadcast + ordered reconnect replay
npm run test:client                    # Vitest + React Testing Library UI component tests
npm run lint                           # ESLint across server and client
npm run build                          # Vite production build
npm run test:load                      # 50-client native WS load & replay verification
```

## Executed Results

### 1. Server Unit Tests (`11/11 passed`)

- Overs formatting from legal deliveries only (`0.0` .. `20.0`)
- Run rate, required run rate, strike rate, economy (zero-division safe)
- Dot, four, six, and strike rotation on singles
- Wides & no-balls do not increment legal balls or batter balls faced
- Six legal deliveries complete an over and rotate bowler & strike
- Wicket replacement and all-out innings transition
- Chase completion and monotonic `seq` preservation across restart
- Prediction bucket mapping & scoring (`10` exact, `3` adjacent, `0` non-adjacent)
- Rolling 5-per-10s chat rate limiter
- Grounded match analytics calculation

### 2. Client Tests (`4/4 passed`)

- Live scoreboard renders tabular score, overs, CRR, and `Simulated T20` label
- Prediction panel prompts anonymous visitors to log in
- Prediction panel renders `0–5`, `6–10`, `11+` radio cards for authenticated fans
- `BallChip` renders wicket (`W`) badge accurately

### 3. API Contract Tests (`10/10 passed`, 851 ms)

- `GET /api/health` → `{ status: "ok" }`
- `POST /api/auth/signup` enforces `role: "fan"`, normalizes email, rejects duplicate (`409`)
- `POST /api/auth/login` rejects bad password (`401`), issues JWT for fan/admin (`200`)
- `GET /api/matches` includes `matchId: "demo"`
- `POST /api/matches/demo/simulate` returns `401` unauth, `403` fan, `201` admin
- `GET /api/matches/demo/balls?since=<seq>` returns strictly ascending missed deliveries
- `POST /api/matches/demo/predictions` blocks locked over (`409`), invalid bucket (`400`), duplicates (`409`), and settles over idempotently (`10` / `3` points) on leaderboard
- `POST /api/matches/demo/chat` blocks abusive text (`422`) and enforces 5/10s rate limit (`429`)
- `POST /api/matches/demo/ask` returns grounded `{ answer }`, refuses unrelated questions, and blocks prompt injection

### 4. WebSocket Integration & Replay (`1/1 passed`, 135 ms)

- Live client receives `[1, 2, 3]` with `type: "ball"`
- Disconnected client reconnecting from `since=2` while `seq=7` emits live receives exact ordered `[3, 4, 5, 6, 7]` with zero gaps or duplicates

### 5. 50-Client Native WebSocket Load Test (`PASSED`)

Executed against live server at `ws://127.0.0.1:5055/ws` (`SIMULATOR_INTERVAL_MS=1200`, `AI_PROVIDER=mock`):

| Metric | Measured Result |
| --- | --- |
| Simultaneous Clients | `50` |
| Delivery Sequence Range | `33..35` |
| Missing Deliveries | `0` |
| Duplicate Deliveries | `0` |
| Out-of-Order Deliveries | `0` |
| Reconnect Replay Errors (10 clients) | `0` |
| Latency p50 | `2 ms` |
| Latency p95 | `4 ms` |
| Latency max | `4 ms` (requirement: `<= 1000 ms`) |

### 6. Lint & Production Build

- `npm run lint`: 0 errors (server + client)
- `npm run build`: succeeded in `1.65s`

## Known Untested / Pending Checks

- Live Google Gemini API call requires a real `GEMINI_API_KEY` in `.env` (automated tests use a clearly labeled mock provider).
- Public deployed URL contract/load tests will be executed after provisioning hosting with MongoDB Atlas.
- Full headless browser screenshot inspection across desktop/tablet/mobile widths was not run inside this CLI session.
