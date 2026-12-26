import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePredictionPoints,
  getBucketForRuns,
} from '../../src/services/predictions/predictionService.js';
import { RollingRateLimiter } from '../../src/services/chat/rateLimiter.js';
import { computeMatchAnalytics } from '../../src/services/cricket/matchStatsService.js';
import { applyDelivery, createInitialMatchState } from '../../src/services/cricket/scoringEngine.js';

describe('Predictions scoring logic', () => {
  it('maps runs to exact buckets', () => {
    assert.equal(getBucketForRuns(0), '0-5');
    assert.equal(getBucketForRuns(5), '0-5');
    assert.equal(getBucketForRuns(6), '6-10');
    assert.equal(getBucketForRuns(10), '6-10');
    assert.equal(getBucketForRuns(11), '11+');
    assert.equal(getBucketForRuns(24), '11+');
  });

  it('awards 10 exact, 3 adjacent, and 0 non-adjacent points', () => {
    assert.deepEqual(calculatePredictionPoints('6-10', 8), { points: 10, actualBucket: '6-10' });
    assert.deepEqual(calculatePredictionPoints('0-5', 8), { points: 3, actualBucket: '6-10' });
    assert.deepEqual(calculatePredictionPoints('11+', 8), { points: 3, actualBucket: '6-10' });
    assert.deepEqual(calculatePredictionPoints('0-5', 14), { points: 0, actualBucket: '11+' });
    assert.deepEqual(calculatePredictionPoints('11+', 3), { points: 0, actualBucket: '0-5' });
  });
});

describe('Chat rolling rate limiter', () => {
  it('allows 5 messages within 10s and rejects the 6th', () => {
    const limiter = new RollingRateLimiter(10000, 5);
    const t0 = 100000;

    for (let i = 0; i < 5; i += 1) {
      assert.equal(limiter.check('user-1', t0 + i * 500).allowed, true);
    }

    const blocked = limiter.check('user-1', t0 + 3000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterMs > 0);

    // Other users are unaffected.
    assert.equal(limiter.check('user-2', t0 + 3000).allowed, true);

    // After rolling window expires, sending works again.
    assert.equal(limiter.check('user-1', t0 + 10001).allowed, true);
  });
});

describe('Grounded match analytics', () => {
  it('computes top scorer, boundaries, and over summaries from persisted balls', () => {
    let state = createInitialMatchState({ matchId: 'demo', cycleNumber: 1, lastSeq: 0 });
    const balls = [];
    for (const outcome of ['four', 'six', 'single', 'wicket', 'dot', 'four']) {
      const res = applyDelivery(state, outcome, () => 0.1);
      state = res.nextState;
      balls.push(res.delivery);
    }

    const analytics = computeMatchAnalytics(state, balls);
    assert.equal(analytics.boundaries.fours, 2);
    assert.equal(analytics.boundaries.sixes, 1);
    assert.equal(analytics.topScorer.runs, 11);
    assert.equal(analytics.bestBowler.wickets, 1);
    assert.equal(analytics.overSummaries.length, 1);
    assert.equal(analytics.overSummaries[0].runs, 15);
  });
});
