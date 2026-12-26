import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { InningsSummary } from '../models/InningsSummary.js';
import { buildScoreboardSnapshot } from '../services/cricket/scoringEngine.js';
import { computeMatchAnalytics } from '../services/cricket/matchStatsService.js';
import { getSuggestedQuestions } from '../services/ai/askMatchService.js';
import { matchSimulator } from '../simulator/matchSimulator.js';
import { simulateSchema } from '../validators/matchValidators.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { getDatabaseStatus } from '../config/db.js';
import { getAIStatus } from '../services/ai/aiProvider.js';
import { wsHub } from '../websocket/wsHub.js';

export const listMatches = asyncHandler(async (_req, res) => {
  let matches = await Match.find({}).sort({ updatedAt: -1 }).lean();
  if (!matches.some((m) => m.matchId === 'demo')) {
    const demo = await matchSimulator.ensureDemoMatch();
    matches = [demo, ...matches];
  }

  const formatted = matches.map((match) => ({
    id: match.matchId,
    matchId: match.matchId,
    cycleId: match.cycleId,
    cycleNumber: match.cycleNumber,
    format: match.format,
    venue: match.venue,
    status: match.status,
    isSimulated: match.isSimulated,
    teams: {
      home: {
        name: match.teams.home.name,
        shortName: match.teams.home.shortName,
        color: match.teams.home.color,
      },
      away: {
        name: match.teams.away.name,
        shortName: match.teams.away.shortName,
        color: match.teams.away.color,
      },
    },
    scoreboard: buildScoreboardSnapshot(match),
    lastSeq: match.lastSeq,
    result: match.result,
    previousMatches: match.previousMatches || [],
    updatedAt: match.updatedAt,
  }));

  res.json({ matches: formatted });
});

export const getMatchDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  let match = await Match.findOne({ matchId: id }).lean();
  if (!match && id === 'demo') {
    match = await matchSimulator.ensureDemoMatch();
  }
  if (!match) {
    throw new AppError(404, 'Match not found', 'MATCH_NOT_FOUND');
  }

  const cycleBalls = await Ball.find({ matchId: id, cycleId: match.cycleId })
    .sort({ seq: 1 })
    .lean();

  const summaries = await InningsSummary.find({ matchId: id, cycleId: match.cycleId })
    .sort({ innings: 1 })
    .lean();

  const analytics = computeMatchAnalytics(match, cycleBalls);
  const recentBalls = cycleBalls.slice(-30).reverse();

  res.json({
    match: {
      id: match.matchId,
      matchId: match.matchId,
      cycleId: match.cycleId,
      cycleNumber: match.cycleNumber,
      format: match.format,
      venue: match.venue,
      status: match.status,
      isSimulated: match.isSimulated,
      totalOvers: match.totalOvers,
      teams: match.teams,
      inningsState: match.inningsState,
      result: match.result,
      lastSeq: match.lastSeq,
      previousMatches: match.previousMatches || [],
    },
    scoreboard: analytics.scoreboard,
    analytics,
    recentBalls,
    inningsSummaries: summaries,
    suggestedQuestions: getSuggestedQuestions(analytics.scoreboard),
  });
});

export const getMatchBalls = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const rawSince = req.query.since;
  const since = rawSince === undefined || rawSince === '' ? 0 : Number.parseInt(rawSince, 10);

  if (!Number.isFinite(since) || since < 0) {
    throw new AppError(400, 'Query parameter "since" must be a non-negative integer', 'INVALID_SINCE');
  }

  const match = await Match.findOne({ matchId: id }).select('matchId').lean();
  if (!match) {
    throw new AppError(404, 'Match not found', 'MATCH_NOT_FOUND');
  }

  // Return every persisted delivery strictly after `since`, sorted ascending without truncation.
  const balls = await Ball.find({
    matchId: id,
    seq: { $gt: since },
  })
    .sort({ seq: 1 })
    .lean();

  res.json({ balls });
});

export const simulateBall = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const body = simulateSchema.parse(req.body || {});
  const result = await matchSimulator.simulateSingleDelivery(id, {
    forcedOutcome: body?.outcome || null,
    skipCooldown: true,
  });

  res.status(201).json({
    ball: result.ball,
    scoreboard: result.scoreboard,
  });
});

export const getAdminStatus = asyncHandler(async (_req, res) => {
  const match = await Match.findOne({ matchId: 'demo' }).lean();
  const [totalBalls, aiBalls, pendingBalls, fallbackBalls] = await Promise.all([
    Ball.countDocuments({ matchId: 'demo' }),
    Ball.countDocuments({ matchId: 'demo', commentaryStatus: 'ai' }),
    Ball.countDocuments({ matchId: 'demo', commentaryStatus: 'pending' }),
    Ball.countDocuments({ matchId: 'demo', commentaryStatus: 'fallback' }),
  ]);

  res.json({
    simulator: matchSimulator.getStatus(),
    database: getDatabaseStatus(),
    ai: getAIStatus(),
    wsClients: wsHub.getClientCount(),
    match: match
      ? {
          matchId: match.matchId,
          cycleId: match.cycleId,
          cycleNumber: match.cycleNumber,
          status: match.status,
          currentInnings: match.currentInnings,
          lastSeq: match.lastSeq,
          scoreboard: buildScoreboardSnapshot(match),
        }
      : null,
    commentaryStats: {
      totalBalls,
      aiBalls,
      pendingBalls,
      fallbackBalls,
    },
  });
});
