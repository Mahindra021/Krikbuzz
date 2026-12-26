# API & WebSocket Reference

## Conventions

- **Public Demo Match ID:** `demo`
- **Sequence Numbers (`seq`):** Strictly increasing positive integer per `matchId`. Never resets across innings, match cycles, or server restarts.
- **Overs (`displayOvers`):** Derived strictly from legal deliveries: `Math.floor(legalBalls / 6) + "." + (legalBalls % 6)`. Wides and no-balls do not increment `legalBalls`.
- **Over Numbering (`over`):** 1-indexed integer (`1..20`). Legal deliveries `0..5` belong to `over = 1`, `6..11` to `over = 2`, etc.
- **Prediction Lock:** Locked as soon as any delivery (legal or illegal) exists for `(cycleId, innings, over)`.

## REST Endpoints

### Health

- `GET /api/health` -> `200 { "status": "ok" }`

### Authentication

- `POST /api/auth/signup` — Body: `{ "name", "email", "password" }` (public signup always creates `role: "fan"`). Returns `201 { "token", "user": { "id", "name", "email", "role" } }`. Duplicate email returns `409`.
- `POST /api/auth/login` — Body: `{ "email", "password" }`. Returns `200 { "token", "user": { "id", "name", "email", "role" } }`. Invalid credentials return `401`.
- `GET /api/auth/me` — Auth required (`Authorization: Bearer <token>`). Returns `200 { "user" }`.

### Matches & Deliveries

- `GET /api/matches` — Returns `{ "matches": [...] }` always including `id: "demo"`.
- `GET /api/matches/:id` — Returns `{ match, scoreboard, analytics, recentBalls, inningsSummaries, suggestedQuestions }`.
- `GET /api/matches/:id/balls?since=<seq>` — Returns `{ "balls": [...] }` containing **every** persisted delivery with `seq > since` in ascending `seq` order (no truncation).

### Predictions & Leaderboard

- `POST /api/matches/:id/predictions` — Auth required. Body: `{ "innings": 1, "over": 5, "bucket": "0-5" | "6-10" | "11+" }`.
  - `201` created prediction
  - `400` invalid bucket / over
  - `409` over locked or duplicate prediction
- `GET /api/matches/:id/predictions/me` — Auth required. Returns personal prediction history, stats, and community distribution only for locked overs.
- `GET /api/matches/:id/leaderboard` — Returns `{ matchId, leaderboard, myRank }`.

### Fan Chat

- `GET /api/matches/:id/chat?limit=50` — Returns recent accepted messages.
- `POST /api/matches/:id/chat` — Auth required. Body: `{ "text": "What a shot!" }`.
  - `201` accepted and broadcast
  - `422` blocked by AI/fallback moderation (not persisted, not broadcast)
  - `429` exceeded 5 messages in rolling 10-second window (checked before moderation)

### Ask the Match (AI)

- `POST /api/matches/:id/ask` — Body: `{ "question": "Who is the top scorer?" }`. Returns `200 { "answer": "...", "intent": "...", "seq": 104, "source": "ai" | "deterministic" | "guardrail" | "mock" }`.

### Admin

- `POST /api/matches/:id/simulate` — Admin auth required (`401` unauthenticated, `403` fan). Optional body `{ "outcome": "four" }`. Generates a delivery through the shared cricket scoring engine and returns `201 { ball, scoreboard }`.
- `GET /api/admin/status` — Admin auth required. Returns simulator, database, AI provider, commentary pipeline stats, and WebSocket client count.

## Native WebSocket Protocol

- **URL:** `ws(s)://<host>/ws?matchId=demo&since=<seq>`
- **Ball event (`type: "ball"`):** Always includes top-level `type: "ball"` and integer `seq`, plus delivery fields and `scoreSnapshot`.
- **Other event types:** `commentary`, `chat`, `leaderboard`, `innings_summary`, `match_status`.
