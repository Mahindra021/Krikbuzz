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
    myEntry = leaderboard.find((row) => row.userId === req.user.id) || null;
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
    getUserPredictions(req.user.id, matchId),
    Match.findOne({ matchId }).select('cycleId currentInnings legalBalls totalOvers').lean(),
  ]);

  const settled = predictions.filter((p) => p.status === 'settled');
  const totalPoints = settled.reduce((sum, p) => sum + p.points, 0);
  const correct = settled.filter((p) => p.points === 10).length;
  const accuracy = settled.length > 0 ? Number(((correct * 100) / settled.length).toFixed(1)) : 0;

  let streak = 0;
  for (const pred of settled) {
    if (pred.points === 10) streak += 1;
    else break;
  }

  let currentOverDistribution = null;
  if (match) {
    const activeOver = Math.floor((match.legalBalls || 0) / 6) + 1;
    const locked = Boolean(
      await Ball.exists({
        matchId,
        cycleId: match.cycleId,
        innings: match.currentInnings,
        over: activeOver,
      }),
    );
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
      settledCount: settled.length,
      correctCount: correct,
      accuracy,
      currentStreak: streak,
    },
    lockedDistribution: currentOverDistribution,
  });
});
