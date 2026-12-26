import { PREDICTION_BUCKETS } from '../../constants/cricket.js';
import { Prediction } from '../../models/Prediction.js';
import { Match } from '../../models/Match.js';
import { Ball } from '../../models/Ball.js';
import { AppError } from '../../middleware/errorHandler.js';

export function getBucketForRuns(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function calculatePredictionPoints(predictedBucket, actualRuns) {
  const actualBucket = getBucketForRuns(actualRuns);
  const predictedIdx = PREDICTION_BUCKETS.indexOf(predictedBucket);
  const actualIdx = PREDICTION_BUCKETS.indexOf(actualBucket);

  if (predictedIdx === -1 || actualIdx === -1) {
    return { points: 0, actualBucket };
  }

  const distance = Math.abs(predictedIdx - actualIdx);
  if (distance === 0) return { points: 10, actualBucket };
  if (distance === 1) return { points: 3, actualBucket };
  return { points: 0, actualBucket };
}

export async function createPrediction({ user, matchId, innings, over, bucket }) {
  if (!PREDICTION_BUCKETS.includes(bucket)) {
    throw new AppError(400, 'Bucket must be one of 0-5, 6-10, 11+', 'INVALID_BUCKET');
  }

  const match = await Match.findOne({ matchId }).lean();
  if (!match) {
    throw new AppError(404, 'Match not found', 'MATCH_NOT_FOUND');
  }

  if (match.status === 'completed') {
    throw new AppError(409, 'Current match cycle has ended. Wait for the next match.', 'MATCH_COMPLETED');
  }

  if (over < 1 || over > match.totalOvers) {
    throw new AppError(400, `Over must be between 1 and ${match.totalOvers}`, 'INVALID_OVER');
  }

  if (innings < match.currentInnings) {
    throw new AppError(409, 'Cannot predict for a completed innings', 'OVER_LOCKED');
  }

  // Lock immediately once ANY delivery (legal or illegal) begins in the target over.
  const firstBall = await Ball.findOne({
    matchId,
    cycleId: match.cycleId,
    innings,
    over,
  })
    .select('_id')
    .lean();

  if (firstBall) {
    throw new AppError(409, `Predictions for innings ${innings}, over ${over} are locked`, 'OVER_LOCKED');
  }

  const existing = await Prediction.findOne({
    userId: user.id,
    matchId,
    cycleId: match.cycleId,
    innings,
    over,
  }).lean();

  if (existing) {
    throw new AppError(409, `You have already predicted for innings ${innings}, over ${over}`, 'DUPLICATE_PREDICTION');
  }

  const prediction = await Prediction.create({
    userId: user.id,
    userName: user.name,
    matchId,
    cycleId: match.cycleId,
    innings,
    over,
    bucket,
    status: 'pending',
  });

  return prediction.toObject();
}

export async function settleCompletedOver({ matchId, cycleId, innings, over, actualRuns }) {
  const { actualBucket } = calculatePredictionPoints('0-5', actualRuns);
  const pending = await Prediction.find({
    matchId,
    cycleId,
    innings,
    over,
    status: 'pending',
  });

  if (pending.length === 0) return { settledCount: 0, actualBucket };

  // Settle the over only once, even if the job runs again.
  const now = new Date();
  let settledCount = 0;

  for (const pred of pending) {
    const { points } = calculatePredictionPoints(pred.bucket, actualRuns);
    const updated = await Prediction.findOneAndUpdate(
      { _id: pred._id, status: 'pending' },
      {
        $set: {
          status: 'settled',
          actualRuns,
          actualBucket,
          points,
          settledAt: now,
        },
      },
      { new: true },
    );
    if (updated) settledCount += 1;
  }

  return { settledCount, actualBucket };
}

export async function voidIncompleteOver({ matchId, cycleId, innings, over }) {
  const result = await Prediction.updateMany(
    { matchId, cycleId, innings, over, status: 'pending' },
    {
      $set: {
        status: 'void',
        points: 0,
        settledAt: new Date(),
      },
    },
  );
  return { voidedCount: result.modifiedCount || 0 };
}

export async function getLeaderboard(matchId, { limit = 50 } = {}) {
  const settled = await Prediction.find({
    matchId,
    status: 'settled',
  })
    .sort({ settledAt: 1, createdAt: 1 })
    .lean();

  const statsMap = new Map();

  for (const pred of settled) {
    const uid = pred.userId.toString();
    if (!statsMap.has(uid)) {
      statsMap.set(uid, {
        userId: uid,
        name: pred.userName,
        totalPoints: 0,
        correctPredictions: 0,
        adjacentPredictions: 0,
        totalPredictions: 0,
        currentStreak: 0,
        lastActiveAt: pred.settledAt || pred.createdAt,
      });
    }
    const entry = statsMap.get(uid);
    entry.name = pred.userName;
    entry.totalPoints += pred.points;
    entry.totalPredictions += 1;
    if (pred.points === 10) {
      entry.correctPredictions += 1;
      entry.currentStreak += 1;
    } else if (pred.points === 3) {
      entry.adjacentPredictions += 1;
      entry.currentStreak = 0;
    } else {
      entry.currentStreak = 0;
    }
    entry.lastActiveAt = pred.settledAt || pred.createdAt;
  }

  const rows = Array.from(statsMap.values())
    .map((row) => ({
      ...row,
      accuracy:
        row.totalPredictions > 0
          ? Number(((row.correctPredictions * 100) / row.totalPredictions).toFixed(1))
          : 0,
    }))
    .sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.correctPredictions !== a.correctPredictions) {
        return b.correctPredictions - a.correctPredictions;
      }
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return a.name.localeCompare(b.name);
    })
    .slice(0, limit)
    .map((row, index) => ({
      rank: index + 1,
      ...row,
    }));

  return rows;
}

export async function getCommunityDistribution({ matchId, cycleId, innings, over }) {
  const rows = await Prediction.aggregate([
    { $match: { matchId, cycleId, innings, over } },
    { $group: { _id: '$bucket', count: { $sum: 1 } } },
  ]);

  const counts = { '0-5': 0, '6-10': 0, '11+': 0 };
  let total = 0;
  for (const row of rows) {
    if (counts[row._id] !== undefined) {
      counts[row._id] = row.count;
      total += row.count;
    }
  }
  return { counts, total };
}

export async function getUserPredictions(userId, matchId, { limit = 30 } = {}) {
  return Prediction.find({ userId, matchId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
}
