import { predictionSchema } from '../validators/matchValidators.js';
import {
  createPrediction,
  getCommunityDistribution,
  getLeaderboard,
  getUserPredictions,
} from '../services/predictions/predictionService.js';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const submitPrediction = asyncHandler(async (req, res) => {
  const { id: matchId } = req.params;
  const payload = predictionSchema.parse(req.body);
  const prediction = await createPrediction({
    user: req.user,
    matchId,
    ...payload,
  });

  res.status(201).json({ prediction });
});

export const fetchLeaderboard = asyncHandler(async (req, res) => {
  const { id: matchId } = req.params;
  const leaderboard = await getLeaderboard(matchId);

  let myEntry = null;
  if (req.user) {
    const idx = leaderboard.findIndex((row) => row.userId === req.user.id);
    if (idx !== -1) {
      const above = idx > 0 ? leaderboard[idx - 1] : null;
      myEntry = {
        ...leaderboard[idx],
        pointsToNextRank: above ? Math.max(0, above.totalPoints - leaderboard[idx].totalPoints + 1) : 0,
        nextRankName: above ? above.name : null,
      };
    }
  }

  res.json({
    matchId,
    leaderboard,
    myRank: myEntry,
  });
});

export const fetchMyPredictions = asyncHandler(async (req, res) => {
  const { id: matchId } = req.params;
  const [predictions, match] = await Promise.all([
    getUserPredictions(req.user.id, matchId, { limit: 100 }),
    Match.findOne({ matchId }).select('cycleId currentInnings legalBalls totalOvers status').lean(),
  ]);

  const settled = predictions.filter((p) => p.status === 'settled');
  const voidCount = predictions.filter((p) => p.status === 'void').length;
  const pendingCount = predictions.filter((p) => p.status === 'pending').length;
  const totalPoints = settled.reduce((sum, p) => sum + p.points, 0);
  const correct = settled.filter((p) => p.points === 10).length;
  const partialCount = settled.filter((p) => p.points === 3).length;
  const missCount = settled.filter((p) => p.points === 0).length;
  const accuracy = settled.length > 0 ? Number(((correct * 100) / settled.length).toFixed(1)) : 0;
  const partialSuccessRate =
    settled.length > 0
      ? Number((((correct + partialCount) * 100) / settled.length).toFixed(1))
      : 0;

  // Current streak walks newest-first settled predictions.
  let streak = 0;
  for (const pred of settled) {
    if (pred.points === 10) streak += 1;
    else break;
  }

  // Chronological pass for best streak and cumulative points curve.
  const chronological = [...settled].reverse();
  let bestStreak = 0;
  let runningStreak = 0;
  let cumulativePoints = 0;
  const pointsProgression = chronological.map((pred, idx) => {
    cumulativePoints += pred.points;
    if (pred.points === 10) {
      runningStreak += 1;
      if (runningStreak > bestStreak) bestStreak = runningStreak;
    } else {
      runningStreak = 0;
    }
    return {
      index: idx + 1,
      label: `I${pred.innings} O${pred.over}`,
      points: pred.points,
      cumulativePoints,
      bucket: pred.bucket,
      actualRuns: pred.actualRuns,
    };
  });

  let currentOverDistribution = null;
  let predictionWindow = null;
  if (match) {
    const activeOver = Math.floor((match.legalBalls || 0) / 6) + 1;
    const totalOvers = match.totalOvers || 20;
    const targetOver = activeOver < totalOvers ? activeOver + 1 : totalOvers;
    const locked = Boolean(
      await Ball.exists({
        matchId,
        cycleId: match.cycleId,
        innings: match.currentInnings,
        over: activeOver,
      }),
    );
    const targetLocked =
      match.status === 'completed' ||
      Boolean(
        await Ball.exists({
          matchId,
          cycleId: match.cycleId,
          innings: match.currentInnings,
          over: targetOver,
        }),
      );
    predictionWindow = {
      cycleId: match.cycleId,
      innings: match.currentInnings,
      currentOver: activeOver,
      targetOver,
      targetLocked,
      open: match.status !== 'completed' && activeOver < totalOvers && !targetLocked,
    };
    // Only expose community distribution once the prediction window is locked.
    if (locked) {
      currentOverDistribution = {
        innings: match.currentInnings,
        over: activeOver,
        ...(await getCommunityDistribution({
          matchId,
          cycleId: match.cycleId,
          innings: match.currentInnings,
          over: activeOver,
        })),
      };
    }
  }

  res.json({
    predictions,
    stats: {
      totalPoints,
      totalSubmitted: predictions.length,
      settledCount: settled.length,
      pendingCount,
      voidCount,
      correctCount: correct,
      partialCount,
      missCount,
      accuracy,
      partialSuccessRate,
      currentStreak: streak,
      bestStreak,
    },
    pointsProgression,
    predictionWindow,
    lockedDistribution: currentOverDistribution,
  });
});
