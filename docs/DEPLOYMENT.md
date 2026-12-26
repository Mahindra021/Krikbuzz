# Deployment Guide

## Requirements

- Always-on Node.js 20+ hosting supporting **long-lived WebSocket connections** and **continuous background simulator execution** (avoid sleeping free tiers).
- Persistent **MongoDB Atlas** cluster (M0/M10+) reachable over TLS.
- Single-domain deployment serving:
  - `https://your-domain/` (React production build)
  - `https://your-domain/api/health`
  - `https://your-domain/api/matches`
  - `wss://your-domain/ws?matchId=demo&since=0`

## Option A: Render (`render.yaml` included)

1. Push the repository to GitHub (already connected to `origin/main`).
2. Create a new **Blueprint** or **Web Service** on Render pointing at `Mahindra021/Krikbuzz`.
3. Render reads `render.yaml`:
   - **Build:** `npm install && npm run build`
   - **Start:** `npm start`
   - **Health Check:** `/api/health`
4. Set secret environment variables in the Render dashboard:
   - `MONGODB_URI` (MongoDB Atlas connection string)
   - `GEMINI_API_KEY` (Google AI Studio API key)
   - `ADMIN_EMAIL` & `ADMIN_PASSWORD` (for seeding admin via `npm run seed` in Shell)
   - `CLIENT_ORIGIN` (set to your exact `https://your-domain` URL)
5. Deploy and verify `https://your-domain/api/health` returns `{"status":"ok"}`.

## Post-Deployment Verification

```bash
curl https://your-domain/api/health
curl https://your-domain/api/matches
LOAD_WS_URL=wss://your-domain/ws LOAD_API_URL=https://your-domain LOAD_CLIENTS=50 npm run test:load
```

## Notes

- In local development, `PORT` defaults to `5001` to avoid conflicting with macOS AirPlay Receiver on port `5000`. In production hosting (Render, Railway, Fly.io, etc.), the platform injects `PORT` automatically and the server binds to it.
- Do **not** commit `.env`, API keys, or MongoDB credentials.
- Run `npm run seed` once after first deploy to create the admin account safely from environment variables.
