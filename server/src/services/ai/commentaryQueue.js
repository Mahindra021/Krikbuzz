import { Ball } from '../../models/Ball.js';
import { env } from '../../config/env.js';
import { generateJSON, recordAIError } from './aiProvider.js';
import { wsHub } from '../../websocket/wsHub.js';
import { buildDeterministicCommentary } from '../cricket/scoringEngine.js';

function sanitizeDeliveryContext(ball) {
  return {
    seq: ball.seq,
    overBall: ball.ballLabel,
    innings: ball.innings,
    batter: ball.batter?.name || 'Batter',
    bowler: ball.bowler?.name || 'Bowler',
    outcome: ball.deliveryType,
    batterRuns: ball.batterRuns,
    extras: ball.extras,
    extraType: ball.extraType,
    totalRuns: ball.totalRuns,
    isWicket: Boolean(ball.isWicket),
    wicketKind: ball.wicketDetails?.kind || null,
    score: `${ball.scoreSnapshot?.score ?? 0}/${ball.scoreSnapshot?.wickets ?? 0}`,
    overs: ball.scoreSnapshot?.displayOvers || '0.0',
  };
}

class CommentaryQueue {
  constructor() {
    this.pending = [];
    this.flushTimer = null;
    this.inFlight = 0;
    this.closed = false;
    this.seenSeqs = new Set();
    this.cooldownUntil = 0;
  }

  enqueue(ball) {
    if (this.closed || !ball?.matchId || !Number.isFinite(ball.seq)) return;
    const key = `${ball.matchId}:${ball.seq}`;
    if (this.seenSeqs.has(key)) return;
    this.seenSeqs.add(key);

    // Keep bounded dedup cache so memory stays flat on long-running demo.
    if (this.seenSeqs.size > 500) {
      const oldest = this.seenSeqs.values().next().value;
      this.seenSeqs.delete(oldest);
    }

    // Keep AI requests outside the live delivery pipeline.
    this.pending.push(ball);

    if (this.pending.length >= env.aiCommentaryBatchSize) {
      this.scheduleFlush(0);
    } else if (!this.flushTimer) {
      this.scheduleFlush(env.aiCommentaryFlushMs);
    }
  }

  scheduleFlush(delayMs) {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.drain();
    }, delayMs);
    this.flushTimer.unref?.();
  }

  drain() {
    while (this.pending.length > 0 && this.inFlight < env.aiMaxConcurrency) {
      const batch = this.pending.splice(0, env.aiCommentaryBatchSize);
      this.inFlight += 1;
      this.processBatch(batch)
        .catch((err) => {
          console.warn('[commentary-queue] Batch error:', err.message);
        })
        .finally(() => {
          this.inFlight -= 1;
          if (this.pending.length > 0 && !this.closed) {
            this.drain();
          }
        });
    }
  }

  async processBatch(batch) {
    const items = batch.map(sanitizeDeliveryContext);
    const systemInstruction = `You are a concise, accurate cricket commentator.
Generate exactly ONE short commentary line (max 22 words) for each delivery using ONLY the provided facts.
STRICT RULES:
- Do NOT invent shot direction, shot distance, fielding positions, weather, crowd reactions, player records, or extra statistics.
- Mention exact outcome, batter, bowler, and score when useful.
- Return JSON: {"lines": [{"seq": number, "commentary": string}]}.`;

    const prompt = JSON.stringify({ deliveries: items });

    let aiResults = null;
    let providerName = 'deterministic';
    let isRealAI = false;

    // Skip Gemini temporarily during rate-limit/model-unavailable cooldown to preserve quota
    // for interactive features (Ask the Match and Chat Moderation).
    if (Date.now() >= this.cooldownUntil) {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const result = await generateJSON({ systemInstruction, prompt });
          if (Array.isArray(result.data?.lines)) {
            aiResults = new Map(
              result.data.lines
                .filter((row) => Number.isFinite(row?.seq) && typeof row?.commentary === 'string')
                .map((row) => [row.seq, row.commentary.trim().slice(0, 220)]),
            );
            providerName = result.provider;
            isRealAI = result.isRealAI;
            break;
          }
          recordAIError('commentary', new Error('Unexpected JSON shape from commentary model'));
          break;
        } catch (err) {
          const classified = recordAIError('commentary', err);
          if (classified.category === 'rate_limit' || classified.category === 'model_unavailable') {
            this.cooldownUntil = Date.now() + 60 * 1000;
            break;
          }
          if (!classified.retryable) {
            break;
          }
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 400));
          }
        }
      }
    }

    for (const ball of batch) {
      const generated = aiResults?.get(ball.seq);
      const commentary = generated || ball.commentary || buildDeterministicCommentary(ball);
      const commentaryStatus = generated && isRealAI ? 'ai' : 'fallback';
      const commentaryProvider = generated ? providerName : 'deterministic-fallback';

      try {
        await Ball.updateOne(
          { matchId: ball.matchId, seq: ball.seq },
          {
            $set: {
              commentary,
              commentaryStatus,
              commentaryProvider,
            },
          },
        );
      } catch (err) {
        console.warn('[commentary-queue] DB update skipped:', err.message);
      }

      wsHub.broadcast(ball.matchId, {
        type: 'commentary',
        matchId: ball.matchId,
        seq: ball.seq,
        commentary,
        commentaryStatus,
        commentaryProvider,
      });
    }
  }

  async recoverPending(matchId = 'demo', limit = 15) {
    try {
      const pendingBalls = await Ball.find({ matchId, commentaryStatus: 'pending' })
        .sort({ seq: -1 })
        .limit(limit)
        .lean();
      pendingBalls.reverse().forEach((ball) => this.enqueue(ball));
    } catch (err) {
      console.warn('[commentary-queue] Recovery skipped:', err.message);
    }
  }

  stop() {
    this.closed = true;
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.pending = [];
  }
}

export const commentaryQueue = new CommentaryQueue();
