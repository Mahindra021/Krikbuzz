import {
  BALLS_PER_OVER,
  DELIVERY_WEIGHTS,
  DISMISSAL_TYPES,
  MAX_WICKETS,
  TEAM_FIXTURES,
  TOTAL_OVERS,
} from '../../constants/cricket.js';

export function formatOvers(legalBalls) {
  const safeBalls = Math.max(0, Number(legalBalls) || 0);
  const completedOvers = Math.floor(safeBalls / BALLS_PER_OVER);
  const remainingBalls = safeBalls % BALLS_PER_OVER;
  return `${completedOvers}.${remainingBalls}`;
}

export function calculateRunRate(totalRuns, legalBalls) {
  if (!legalBalls || legalBalls <= 0) return 0;
  return Number(((totalRuns * 6) / legalBalls).toFixed(2));
}

export function calculateRequiredRunRate(target, totalRuns, legalBalls, totalOvers = TOTAL_OVERS) {
  if (target === null || target === undefined) return null;
  const runsRemaining = Math.max(0, target - totalRuns);
  const maxBalls = totalOvers * BALLS_PER_OVER;
  const ballsRemaining = Math.max(0, maxBalls - legalBalls);
  if (runsRemaining === 0 || ballsRemaining === 0) return 0;
  return Number(((runsRemaining * 6) / ballsRemaining).toFixed(2));
}

export function calculateStrikeRate(runs, balls) {
  if (!balls || balls <= 0) return 0;
  return Number(((runs * 100) / balls).toFixed(2));
}

export function calculateEconomy(runsConceded, legalBalls) {
  if (!legalBalls || legalBalls <= 0) return 0;
  return Number(((runsConceded * 6) / legalBalls).toFixed(2));
}

export function pickWeightedOutcome(rng = Math.random) {
  const totalWeight = DELIVERY_WEIGHTS.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = rng() * totalWeight;
  for (const entry of DELIVERY_WEIGHTS) {
    roll -= entry.weight;
    if (roll <= 0) return entry.type;
  }
  return 'dot';
}

function createBattingStats(team) {
  return team.players.map((player, index) => ({
    id: player.id,
    name: player.name,
    role: player.role,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    strikeRate: 0,
    out: false,
    dismissal: index < 2 ? 'not out' : 'yet to bat',
    order: index,
  }));
}

function createBowlingStats(team) {
  return team.players.slice(4).map((player) => ({
    id: player.id,
    name: player.name,
    role: player.role,
    legalBalls: 0,
    overs: '0.0',
    runsConceded: 0,
    wickets: 0,
    wides: 0,
    noBalls: 0,
    economy: 0,
  }));
}

function createInningsState(inningsNumber, battingTeamKey, bowlingTeamKey, teams) {
  const battingTeam = teams[battingTeamKey];
  const bowlingTeam = teams[bowlingTeamKey];
  const batters = createBattingStats(battingTeam);
  const bowlers = createBowlingStats(bowlingTeam);

  return {
    innings: inningsNumber,
    battingTeamKey,
    bowlingTeamKey,
    battingTeam: {
      name: battingTeam.name,
      shortName: battingTeam.shortName,
      color: battingTeam.color,
    },
    bowlingTeam: {
      name: bowlingTeam.name,
      shortName: bowlingTeam.shortName,
      color: bowlingTeam.color,
    },
    totalRuns: 0,
    wickets: 0,
    legalBalls: 0,
    extras: {
      total: 0,
      wides: 0,
      noBalls: 0,
    },
    strikerIndex: 0,
    nonStrikerIndex: 1,
    nextBatterIndex: 2,
    currentBowlerIndex: bowlers.length - 1,
    lastBowlerIndex: null,
    partnership: {
      runs: 0,
      balls: 0,
    },
    batters,
    bowlers,
    fallOfWickets: [],
    overRuns: {},
    completed: false,
    completionReason: null,
  };
}

export function createInitialMatchState({
  matchId = 'demo',
  cycleNumber = 1,
  lastSeq = 0,
  previousMatches = [],
  totalOvers = TOTAL_OVERS,
} = {}) {
  const fixture = TEAM_FIXTURES[(cycleNumber - 1) % TEAM_FIXTURES.length];
  const teams = structuredClone(fixture.teams);
  const cycleId = `cycle-${cycleNumber}-${Date.now()}`;

  const innings1 = createInningsState(1, 'home', 'away', teams);

  const state = {
    matchId,
    cycleNumber,
    cycleId,
    format: 'T20',
    totalOvers,
    venue: fixture.venue,
    isSimulated: true,
    status: 'live',
    teams,
    currentInnings: 1,
    currentScore: 0,
    wickets: 0,
    legalBalls: 0,
    target: null,
    lastSeq,
    inningsState: [innings1],
    result: null,
    completedAt: null,
    previousMatches: previousMatches.slice(0, 8),
  };

  syncTopLevelRefs(state);
  return state;
}

export function syncTopLevelRefs(state) {
  const innings = state.inningsState[state.currentInnings - 1];
  if (!innings) return state;

  state.currentScore = innings.totalRuns;
  state.wickets = innings.wickets;
  state.legalBalls = innings.legalBalls;

  const striker = innings.batters[innings.strikerIndex] || null;
  const nonStriker = innings.batters[innings.nonStrikerIndex] || null;
  const bowler = innings.bowlers[innings.currentBowlerIndex] || null;

  state.currentBatter = striker ? { ...striker } : null;
  state.nonStriker = nonStriker ? { ...nonStriker } : null;
  state.currentBowler = bowler ? { ...bowler } : null;

  return state;
}

export function buildScoreboardSnapshot(state) {
  const innings = state.inningsState[state.currentInnings - 1];
  const maxBalls = state.totalOvers * BALLS_PER_OVER;
  const remainingBalls = Math.max(0, maxBalls - innings.legalBalls);
  const runsRequired =
    state.target !== null && state.currentInnings === 2
      ? Math.max(0, state.target - innings.totalRuns)
      : null;

  return {
    matchId: state.matchId,
    cycleId: state.cycleId,
    cycleNumber: state.cycleNumber,
    status: state.status,
    venue: state.venue,
    isSimulated: state.isSimulated,
    currentInnings: state.currentInnings,
    battingTeam: innings.battingTeam,
    bowlingTeam: innings.bowlingTeam,
    score: innings.totalRuns,
    wickets: innings.wickets,
    legalBalls: innings.legalBalls,
    displayOvers: formatOvers(innings.legalBalls),
    totalOvers: state.totalOvers,
    runRate: calculateRunRate(innings.totalRuns, innings.legalBalls),
    requiredRunRate:
      state.currentInnings === 2
        ? calculateRequiredRunRate(state.target, innings.totalRuns, innings.legalBalls, state.totalOvers)
        : null,
    target: state.target,
    runsRequired,
    remainingBalls,
    extras: { ...innings.extras },
    partnership: { ...innings.partnership },
    currentBatter: innings.batters[innings.strikerIndex]
      ? { ...innings.batters[innings.strikerIndex] }
      : null,
    nonStriker: innings.batters[innings.nonStrikerIndex]
      ? { ...innings.batters[innings.nonStrikerIndex] }
      : null,
    currentBowler: innings.bowlers[innings.currentBowlerIndex]
      ? { ...innings.bowlers[innings.currentBowlerIndex] }
      : null,
    result: state.result,
    lastSeq: state.lastSeq,
  };
}

export function buildDeterministicCommentary(delivery) {
  const batter = delivery.batter?.name || 'Batter';
  const bowler = delivery.bowler?.name || 'Bowler';
  const score = `${delivery.scoreSnapshot.score}/${delivery.scoreSnapshot.wickets}`;

  switch (delivery.deliveryType) {
    case 'dot':
      return `${bowler} to ${batter}, no run. Score stays ${score}.`;
    case 'single':
      return `${bowler} to ${batter}, 1 run taken, strike rotated. ${score}.`;
    case 'double':
      return `${bowler} to ${batter}, 2 runs added. ${score}.`;
    case 'triple':
      return `${bowler} to ${batter}, 3 runs, sharp running between the wickets. ${score}.`;
    case 'four':
      return `FOUR! ${batter} takes 4 runs off ${bowler}. ${score}.`;
    case 'six':
      return `SIX! ${batter} launches ${bowler} for 6 runs. ${score}.`;
    case 'wide':
      return `Wide ball from ${bowler}, 1 extra added. ${score}.`;
    case 'noball':
      return `No ball from ${bowler}, 1 extra added. ${score}.`;
    case 'wicket':
      return `WICKET! ${batter} is out (${delivery.wicketDetails?.kind || 'dismissed'}) off ${bowler}. ${score}.`;
    default:
      return `${bowler} to ${batter}, ${delivery.totalRuns} run(s). ${score}.`;
  }
}

function chooseNextBowlerIndex(bowlers, currentIndex) {
  if (bowlers.length <= 1) return 0;
  return (currentIndex + 1) % bowlers.length;
}

export function applyDelivery(currentState, forcedOutcome = null, rng = Math.random) {
  const state = structuredClone(currentState);
  if (state.status === 'completed') {
    throw new Error('Cannot apply delivery to a completed match cycle');
  }

  const inningsIndex = state.currentInnings - 1;
  const innings = state.inningsState[inningsIndex];
  const maxBalls = state.totalOvers * BALLS_PER_OVER;

  const outcome = forcedOutcome || pickWeightedOutcome(rng);
  const striker = innings.batters[innings.strikerIndex];
  const nonStriker = innings.batters[innings.nonStrikerIndex];
  const bowler = innings.bowlers[innings.currentBowlerIndex];

  // 1-indexed over derived from legal deliveries completed before this ball.
  const preLegalBalls = innings.legalBalls;
  const over = Math.floor(preLegalBalls / BALLS_PER_OVER) + 1;
  const deliveryInOver = (preLegalBalls % BALLS_PER_OVER) + 1;

  let batterRuns = 0;
  let extras = 0;
  let extraType = null;
  let isLegal = true;
  let isWicket = false;
  let wicketDetails = null;

  switch (outcome) {
    case 'dot':
      break;
    case 'single':
      batterRuns = 1;
      break;
    case 'double':
      batterRuns = 2;
      break;
    case 'triple':
      batterRuns = 3;
      break;
    case 'four':
      batterRuns = 4;
      striker.fours += 1;
      break;
    case 'six':
      batterRuns = 6;
      striker.sixes += 1;
      break;
    case 'wide':
      // Wides and no-balls don't count toward the six legal deliveries.
      extras = 1;
      extraType = 'wide';
      isLegal = false;
      innings.extras.wides += 1;
      innings.extras.total += 1;
      bowler.wides += 1;
      break;
    case 'noball':
      extras = 1;
      extraType = 'noball';
      isLegal = false;
      innings.extras.noBalls += 1;
      innings.extras.total += 1;
      bowler.noBalls += 1;
      break;
    case 'wicket': {
      isWicket = true;
      const kind = DISMISSAL_TYPES[Math.floor(rng() * DISMISSAL_TYPES.length)] || 'caught';
      striker.out = true;
      striker.dismissal = `${kind} b ${bowler.name}`;
      wicketDetails = {
        batterId: striker.id,
        batterName: striker.name,
        bowlerId: bowler.id,
        bowlerName: bowler.name,
        kind,
        runsAtFall: innings.totalRuns,
        wicketNumber: innings.wickets + 1,
        oversAtFall: formatOvers(preLegalBalls + 1),
      };
      break;
    }
    default:
      throw new Error(`Unsupported delivery type: ${outcome}`);
  }

  const totalRuns = batterRuns + extras;
  innings.totalRuns += totalRuns;
  bowler.runsConceded += totalRuns;

  if (isLegal) {
    innings.legalBalls += 1;
    striker.balls += 1;
    bowler.legalBalls += 1;
    innings.partnership.balls += 1;
  }

  striker.runs += batterRuns;
  innings.partnership.runs += totalRuns;
  striker.strikeRate = calculateStrikeRate(striker.runs, striker.balls);

  if (isWicket) {
    innings.wickets += 1;
    bowler.wickets += 1;
    innings.fallOfWickets.push({
      wicket: innings.wickets,
      score: innings.totalRuns,
      overs: formatOvers(innings.legalBalls),
      batter: striker.name,
      dismissal: striker.dismissal,
    });
  }

  bowler.overs = formatOvers(bowler.legalBalls);
  bowler.economy = calculateEconomy(bowler.runsConceded, bowler.legalBalls);

  if (!innings.overRuns) {
    innings.overRuns = {};
  }
  const overKey = String(over);
  if (!innings.overRuns[overKey]) {
    innings.overRuns[overKey] = { runs: 0, wickets: 0, legalBalls: 0 };
  }
  innings.overRuns[overKey].runs += totalRuns;
  if (isWicket) innings.overRuns[overKey].wickets += 1;
  if (isLegal) innings.overRuns[overKey].legalBalls += 1;

  const ballLabel = isLegal
    ? `${over - 1}.${deliveryInOver}`
    : `${over - 1}.${deliveryInOver}${extraType === 'wide' ? 'wd' : 'nb'}`;

  // Increment global monotonic sequence number across innings and match cycles.
  state.lastSeq += 1;

  // Determine end of innings / match before rotating striker for next delivery.
  const allOut = innings.wickets >= MAX_WICKETS;
  const oversFinished = innings.legalBalls >= maxBalls;
  const targetChased = state.currentInnings === 2 && state.target !== null && innings.totalRuns >= state.target;
  const overCompleted = isLegal && innings.legalBalls % BALLS_PER_OVER === 0;

  let inningsCompleted = false;
  let matchCompleted = false;

  if (allOut || oversFinished || targetChased) {
    inningsCompleted = true;
    innings.completed = true;
    innings.completionReason = targetChased ? 'target_chased' : allOut ? 'all_out' : 'overs_complete';

    if (state.currentInnings === 2) {
      matchCompleted = true;
      state.status = 'completed';
      state.completedAt = new Date().toISOString();
      const firstInnings = state.inningsState[0];
      if (targetChased) {
        const wicketsLeft = MAX_WICKETS - innings.wickets;
        state.result = `${innings.battingTeam.name} won by ${wicketsLeft} wicket${wicketsLeft === 1 ? '' : 's'}`;
      } else if (innings.totalRuns === firstInnings.totalRuns) {
        state.result = 'Match tied';
      } else {
        const runDiff = firstInnings.totalRuns - innings.totalRuns;
        state.result = `${firstInnings.battingTeam.name} won by ${runDiff} run${runDiff === 1 ? '' : 's'}`;
      }
      state.previousMatches = [
        {
          cycleId: state.cycleId,
          cycleNumber: state.cycleNumber,
          venue: state.venue,
          result: state.result,
          completedAt: state.completedAt,
          innings: state.inningsState.map((inn) => ({
            team: inn.battingTeam.name,
            shortName: inn.battingTeam.shortName,
            score: inn.totalRuns,
            wickets: inn.wickets,
            overs: formatOvers(inn.legalBalls),
          })),
        },
        ...(state.previousMatches || []),
      ].slice(0, 8);
    }
  }

  // Snapshot reflects match score immediately after this delivery.
  const scoreSnapshot = buildScoreboardSnapshot(state);

  // Rotate state for the upcoming delivery (only if innings continues).
  if (!inningsCompleted) {
    if (isWicket && innings.nextBatterIndex < innings.batters.length) {
      innings.strikerIndex = innings.nextBatterIndex;
      innings.batters[innings.strikerIndex].dismissal = 'not out';
      innings.nextBatterIndex += 1;
      innings.partnership = { runs: 0, balls: 0 };
    }

    if (batterRuns % 2 === 1) {
      [innings.strikerIndex, innings.nonStrikerIndex] = [innings.nonStrikerIndex, innings.strikerIndex];
    }

    if (overCompleted) {
      [innings.strikerIndex, innings.nonStrikerIndex] = [innings.nonStrikerIndex, innings.strikerIndex];
      innings.lastBowlerIndex = innings.currentBowlerIndex;
      innings.currentBowlerIndex = chooseNextBowlerIndex(innings.bowlers, innings.currentBowlerIndex);
    }
  } else if (!matchCompleted && state.currentInnings === 1) {
    // Transition seamlessly to 2nd innings after persisting this ball snapshot.
    state.target = innings.totalRuns + 1;
    const innings2 = createInningsState(2, 'away', 'home', state.teams);
    state.inningsState.push(innings2);
    state.currentInnings = 2;
  }

  syncTopLevelRefs(state);

  const delivery = {
    matchId: state.matchId,
    cycleId: state.cycleId,
    seq: state.lastSeq,
    innings: inningsIndex + 1,
    over,
    delivery: deliveryInOver,
    ballLabel,
    batter: { id: striker.id, name: striker.name },
    nonStriker: nonStriker ? { id: nonStriker.id, name: nonStriker.name } : null,
    bowler: { id: bowler.id, name: bowler.name },
    batterRuns,
    extras,
    extraType,
    totalRuns,
    deliveryType: outcome,
    isLegal,
    isWicket,
    wicketDetails,
    overCompleted,
    inningsCompleted,
    matchCompleted,
    scoreSnapshot,
    commentary: '',
    commentaryStatus: 'pending',
    commentaryProvider: 'deterministic',
  };

  delivery.commentary = buildDeterministicCommentary(delivery);

  return {
    nextState: state,
    delivery,
    completedOver: overCompleted
      ? {
          innings: inningsIndex + 1,
          over,
          runs: innings.overRuns[overKey].runs,
          wickets: innings.overRuns[overKey].wickets,
          legalBalls: innings.overRuns[overKey].legalBalls,
        }
      : null,
    incompleteEndedOver:
      inningsCompleted && !overCompleted && innings.overRuns[overKey]
        ? {
            innings: inningsIndex + 1,
            over,
            runs: innings.overRuns[overKey].runs,
            legalBalls: innings.overRuns[overKey].legalBalls,
          }
        : null,
  };
}
