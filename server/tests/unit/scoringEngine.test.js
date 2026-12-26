import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDelivery,
  calculateEconomy,
  calculateRequiredRunRate,
  calculateRunRate,
  calculateStrikeRate,
  createInitialMatchState,
  formatOvers,
} from '../../src/services/cricket/scoringEngine.js';

const fixedRng = () => 0.1;

describe('Cricket Scoring Engine', () => {
  it('formats overs strictly from legal balls', () => {
    assert.equal(formatOvers(0), '0.0');
    assert.equal(formatOvers(1), '0.1');
    assert.equal(formatOvers(5), '0.5');
    assert.equal(formatOvers(6), '1.0');
    assert.equal(formatOvers(119), '19.5');
    assert.equal(formatOvers(120), '20.0');
  });

  it('calculates run rate, required run rate, strike rate, and economy safely', () => {
    assert.equal(calculateRunRate(0, 0), 0);
    assert.equal(calculateRunRate(30, 18), 10);
    assert.equal(calculateRequiredRunRate(null, 50, 30, 20), null);
    assert.equal(calculateRequiredRunRate(180, 120, 90, 20), 12);
    assert.equal(calculateRequiredRunRate(180, 180, 120, 20), 0);
    assert.equal(calculateStrikeRate(0, 0), 0);
    assert.equal(calculateStrikeRate(45, 30), 150);
    assert.equal(calculateEconomy(0, 0), 0);
    assert.equal(calculateEconomy(24, 18), 8);
  });

  it('handles dot, four, six, and strike rotation on singles', () => {
    let state = createInitialMatchState({ matchId: 'demo', cycleNumber: 1, lastSeq: 0 });
    const openingStriker = state.currentBatter.id;
    const openingNonStriker = state.nonStriker.id;

    let res = applyDelivery(state, 'dot', fixedRng);
    assert.equal(res.delivery.seq, 1);
    assert.equal(res.delivery.totalRuns, 0);
    assert.equal(res.nextState.legalBalls, 1);
    assert.equal(res.nextState.currentBatter.id, openingStriker);

    res = applyDelivery(res.nextState, 'single', fixedRng);
    assert.equal(res.delivery.seq, 2);
    assert.equal(res.delivery.totalRuns, 1);
    assert.equal(res.nextState.currentScore, 1);
    assert.equal(res.nextState.currentBatter.id, openingNonStriker);

    res = applyDelivery(res.nextState, 'four', fixedRng);
    assert.equal(res.delivery.batterRuns, 4);
    assert.equal(res.nextState.currentScore, 5);
    assert.equal(res.nextState.currentBatter.fours, 1);

    res = applyDelivery(res.nextState, 'six', fixedRng);
    assert.equal(res.delivery.batterRuns, 6);
    assert.equal(res.nextState.currentScore, 11);
    assert.equal(res.nextState.currentBatter.sixes, 1);
  });

  it('does not count wides or no-balls as legal deliveries', () => {
    let state = createInitialMatchState({ matchId: 'demo', cycleNumber: 1, lastSeq: 10 });
    const bowlerBefore = state.currentBowler.id;

    let res = applyDelivery(state, 'wide', fixedRng);
    assert.equal(res.delivery.seq, 11);
    assert.equal(res.delivery.isLegal, false);
    assert.equal(res.delivery.over, 1);
    assert.equal(res.nextState.legalBalls, 0);
    assert.equal(res.nextState.currentScore, 1);
    assert.equal(res.nextState.currentBatter.balls, 0);
    assert.equal(res.nextState.inningsState[0].extras.wides, 1);
    assert.equal(res.nextState.currentBowler.id, bowlerBefore);

    res = applyDelivery(res.nextState, 'noball', fixedRng);
    assert.equal(res.delivery.seq, 12);
    assert.equal(res.delivery.isLegal, false);
    assert.equal(res.nextState.legalBalls, 0);
    assert.equal(res.nextState.currentScore, 2);
    assert.equal(res.nextState.inningsState[0].extras.noBalls, 1);
  });

  it('completes an over after 6 legal balls and rotates bowler and strike', () => {
    let state = createInitialMatchState({ matchId: 'demo', cycleNumber: 1, lastSeq: 0 });
    const initialStriker = state.currentBatter.id;
    const initialBowler = state.currentBowler.id;

    // 1 wide + 6 dots = 6 legal balls -> over 1 completes.
    let res = applyDelivery(state, 'wide', fixedRng);
    assert.equal(res.delivery.overCompleted, false);

    for (let i = 0; i < 6; i += 1) {
      res = applyDelivery(res.nextState, 'dot', fixedRng);
    }

    assert.equal(res.delivery.overCompleted, true);
    assert.equal(res.completedOver.over, 1);
    assert.equal(res.completedOver.runs, 1);
    assert.equal(res.nextState.legalBalls, 6);
    assert.notEqual(res.nextState.currentBowler.id, initialBowler);
    assert.notEqual(res.nextState.currentBatter.id, initialStriker);
  });

  it('replaces dismissed batter on wicket and handles all-out innings transition', () => {
    let state = createInitialMatchState({ matchId: 'demo', cycleNumber: 1, lastSeq: 0 });
    const firstBatter = state.currentBatter.id;

    let res = applyDelivery(state, 'wicket', fixedRng);
    assert.equal(res.delivery.isWicket, true);
    assert.equal(res.nextState.wickets, 1);
    assert.notEqual(res.nextState.currentBatter.id, firstBatter);

    for (let i = 0; i < 9; i += 1) {
      res = applyDelivery(res.nextState, 'wicket', fixedRng);
    }

    assert.equal(res.delivery.inningsCompleted, true);
    assert.equal(res.delivery.matchCompleted, false);
    assert.equal(res.nextState.currentInnings, 2);
    assert.equal(res.nextState.target, 1);
    assert.equal(res.nextState.lastSeq, 10);
  });

  it('completes match on successful chase and preserves monotonic seq on restart', () => {
    let state = createInitialMatchState({ matchId: 'demo', cycleNumber: 1, lastSeq: 50, totalOvers: 2 });
    // Bowl out innings 1 for 4 runs.
    let res = applyDelivery(state, 'four', fixedRng);
    for (let i = 0; i < 10; i += 1) {
      res = applyDelivery(res.nextState, 'wicket', fixedRng);
    }
    assert.equal(res.nextState.currentInnings, 2);
    assert.equal(res.nextState.target, 5);

    // Chase target with a six!
    res = applyDelivery(res.nextState, 'six', fixedRng);
    assert.equal(res.delivery.matchCompleted, true);
    assert.equal(res.nextState.status, 'completed');
    assert.match(res.nextState.result, /won by 10 wickets/);

    const restarted = createInitialMatchState({
      matchId: 'demo',
      cycleNumber: res.nextState.cycleNumber + 1,
      lastSeq: res.nextState.lastSeq,
    });
    assert.equal(restarted.lastSeq, 62);
  });
});
