import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { MATCH_ID_DEMO } from '../constants/cricket.js';
import {
  applyDelivery,
  buildScoreboardSnapshot,
  createInitialMatchState,
} from '../services/cricket/scoringEngine.js';
import {
  getLeaderboard,
  settleCompletedOver,
  voidIncompleteOver,
} from '../services/predictions/predictionService.js';
import { commentaryQueue } from '../services/ai/commentaryQueue.js';
import { generateAndPersistInningsSummary } from '../services/ai/inningsSummaryService.js';
import { wsHub } from '../websocket/wsHub.js';
import { env } from '../config/env.js';

const RESTART_COOLDOWN_MS = 6000;

class MatchSimulator {
  constructor() {
    this.timer = null;
    this.running = false;
    this.mutex = Promise.resolve();
    this.intervalMs = env.simulatorIntervalMs;
    this.lastTickAt = null;
    this.lastError = null;
    this.ticksCount = 0;
  }

  runSerialized(task) {
    const next = this.mutex.then(task, task);
    this.mutex = next.catch(() => {});
    return next;
  }

  async ensureDemoMatch() {
    return this.runSerialized(async () => {
      let match = await Match.findOne({ matchId: MATCH_ID_DEMO }).lean();
      if (!match) {
        const lastBall = await Ball.findOne({ matchId: MATCH_ID_DEMO })
          .sort({ seq: -1 })
          .select('seq')
          .lean();
        const initial = createInitialMatchState({
          matchId: MATCH_ID_DEMO,
          cycleNumber: 1,
          lastSeq: lastBall?.seq || 0,
        });
        const created = await Match.create(initial);
        match = created.toObject();
      }
      return match;
    });
  }

  async startNewCycle(currentMatch) {
    const lastBall = await Ball.findOne({ matchId: currentMatch.matchId })
      .sort({ seq: -1 })
      .select('seq')
      .lean();
    const safeLastSeq = Math.max(currentMatch.lastSeq || 0, lastBall?.seq || 0);

    const fresh = createInitialMatchState({
      matchId: currentMatch.matchId,
      cycleNumber: (currentMatch.cycleNumber || 1) + 1,
      lastSeq: safeLastSeq,
      previousMatches: currentMatch.previousMatches || [],
      totalOvers: currentMatch.totalOvers || 20,
    });

    const updated = await Match.findOneAndUpdate(
      { matchId: currentMatch.matchId },
      { $set: fresh },
      { new: true },
    ).lean();

    wsHub.broadcast(currentMatch.matchId, {
      type: 'match_status',
      matchId: currentMatch.matchId,
      status: 'new_cycle',
      cycleId: updated.cycleId,
      cycleNumber: updated.cycleNumber,
      scoreboard: buildScoreboardSnapshot(updated),
      previousMatches: updated.previousMatches || [],
    });

    return updated;
  }

  async simulateSingleDelivery(matchId = MATCH_ID_DEMO, { forcedOutcome = null, skipCooldown = false } = {}) {
    return this.runSerialized(async () => {
      let match = await Match.findOne({ matchId }).lean();
      if (!match) {
        const initial = createInitialMatchState({ matchId, cycleNumber: 1, lastSeq: 0 });
        match = (await Match.create(initial)).toObject();
      }

      if (match.status === 'completed') {
        const completedAtMs = match.completedAt ? new Date(match.completedAt).getTime() : 0;
        if (!skipCooldown && Date.now() - completedAtMs < RESTART_COOLDOWN_MS) {
          return { restarted: false, waitingForRestart: true, match };
        }
        match = await this.startNewCycle(match);
        if (!forcedOutcome && !skipCooldown) {
          return { restarted: true, match };
        }
      }

      // Recover strictly increasing seq from persisted Ball collection in case of unclean restart.
      const latestBall = await Ball.findOne({ matchId }).sort({ seq: -1 }).select('seq').lean();
      if (latestBall && latestBall.seq > match.lastSeq) {
        match.lastSeq = latestBall.seq;
      }

      const { nextState, delivery, completedOver, incompleteEndedOver } = applyDelivery(
        match,
        forcedOutcome,
      );

      // Persist delivery before mutating match pointer or broadcasting.
      const savedBallDoc = await Ball.create(delivery);
      const savedBall = savedBallDoc.toObject();

      await Match.updateOne(
        { matchId },
        {
          $set: {
            cycleNumber: nextState.cycleNumber,
            cycleId: nextState.cycleId,
            status: nextState.status,
            currentInnings: nextState.currentInnings,
            currentScore: nextState.currentScore,
            wickets: nextState.wickets,
            legalBalls: nextState.legalBalls,
            target: nextState.target,
            currentBatter: nextState.currentBatter,
            nonStriker: nextState.nonStriker,
            currentBowler: nextState.currentBowler,
            lastSeq: nextState.lastSeq,
            inningsState: nextState.inningsState,
            result: nextState.result,
            completedAt: nextState.completedAt,
            previousMatches: nextState.previousMatches,
          },
        },
      );

      this.lastTickAt = new Date().toISOString();
      this.ticksCount += 1;
      this.lastError = null;

      // Broadcast persisted ball immediately (never wait on AI or settlement).
      wsHub.broadcastBall(matchId, savedBall);

      // Queue AI commentary asynchronously.
      commentaryQueue.enqueue(savedBall);

      // Handle prediction settlement & leaderboard updates off the critical broadcast path.
      if (completedOver) {
        this.handleOverSettlement({
          matchId,
          cycleId: nextState.cycleId,
          ...completedOver,
        });
      }

      if (incompleteEndedOver) {
        voidIncompleteOver({
          matchId,
          cycleId: nextState.cycleId,
          innings: incompleteEndedOver.innings,
          over: incompleteEndedOver.over,
        }).catch((err) => console.warn('[simulator] Void incomplete over failed:', err.message));
      }

      if (delivery.inningsCompleted) {
        this.handleInningsSummary(nextState, delivery.innings, savedBall.seq);
      }

      if (delivery.matchCompleted) {
        wsHub.broadcast(matchId, {
          type: 'match_status',
          matchId,
          status: 'completed',
          result: nextState.result,
          cycleId: nextState.cycleId,
          scoreboard: buildScoreboardSnapshot(nextState),
          previousMatches: nextState.previousMatches || [],
        });
      }

      return {
        ball: savedBall,
        scoreboard: buildScoreboardSnapshot(nextState),
        match: nextState,
      };
    });
  }

  handleOverSettlement({ matchId, cycleId, innings, over, runs }) {
    settleCompletedOver({ matchId, cycleId, innings, over, actualRuns: runs })
      .then(async (res) => {
        if (res.settledCount > 0) {
          const leaderboard = await getLeaderboard(matchId);
          wsHub.broadcast(matchId, {
            type: 'leaderboard',
            matchId,
            settledInnings: innings,
            settledOver: over,
            actualRuns: runs,
            actualBucket: res.actualBucket,
            leaderboard,
          });
        }
      })
      .catch((err) => {
        console.warn('[simulator] Prediction settlement error:', err.message);
      });
  }

  handleInningsSummary(matchState, inningsNumber, seq) {
    Ball.find({ matchId: matchState.matchId, cycleId: matchState.cycleId, innings: inningsNumber })
      .sort({ seq: 1 })
      .lean()
      .then((cycleBalls) =>
        generateAndPersistInningsSummary({
          match: matchState,
          inningsNumber,
          cycleBalls,
          seq,
        }),
      )
      .catch((err) => {
        console.warn('[simulator] Innings summary error:', err.message);
      });
  }

  async start(intervalMs = env.simulatorIntervalMs) {
    if (this.running) return;
    this.intervalMs = Math.max(500, Math.min(intervalMs, 3000));
    await this.ensureDemoMatch();
    this.running = true;

    const scheduleNext = () => {
      if (!this.running) return;
      this.timer = setTimeout(async () => {
        try {
          await this.simulateSingleDelivery(MATCH_ID_DEMO);
        } catch (err) {
          this.lastError = err.message;
          console.error('[simulator] Tick error:', err.message);
        } finally {
          scheduleNext();
        }
      }, this.intervalMs);
      this.timer.unref?.();
    };

    scheduleNext();
    console.log(`[simulator] Started continuous demo match loop (${this.intervalMs}ms interval)`);
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  getStatus() {
    return {
      running: this.running,
      intervalMs: this.intervalMs,
      lastTickAt: this.lastTickAt,
      ticksCount: this.ticksCount,
      lastError: this.lastError,
      connectedClients: wsHub.getClientCount(MATCH_ID_DEMO),
    };
  }
}

export const matchSimulator = new MatchSimulator();
