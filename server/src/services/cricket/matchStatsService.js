import { BALLS_PER_OVER } from '../../constants/cricket.js';
import {
  buildScoreboardSnapshot,
  calculateEconomy,
  calculateStrikeRate,
  formatOvers,
} from '../cricket/scoringEngine.js';

export function computeMatchAnalytics(match, cycleBalls = []) {
  const inningsList = match.inningsState || [];
  const currentInnings = inningsList[match.currentInnings - 1] || inningsList[0];
  if (!currentInnings) {
    return null;
  }

  const allBatters = inningsList.flatMap((inn) =>
    (inn.batters || []).map((b) => ({
      ...b,
      innings: inn.innings,
      team: inn.battingTeam?.shortName || '',
      strikeRate: calculateStrikeRate(b.runs, b.balls),
    })),
  );

  const allBowlers = inningsList.flatMap((inn) =>
    (inn.bowlers || [])
      .filter((b) => b.legalBalls > 0 || b.runsConceded > 0 || b.wickets > 0)
      .map((b) => ({
        ...b,
        innings: inn.innings,
        team: inn.bowlingTeam?.shortName || '',
        overs: formatOvers(b.legalBalls),
        economy: calculateEconomy(b.runsConceded, b.legalBalls),
      })),
  );

  const topScorer = [...allBatters].sort((a, b) => {
    if (b.runs !== a.runs) return b.runs - a.runs;
    return a.balls - b.balls;
  })[0] || null;

  const mostSixes = [...allBatters].sort((a, b) => {
    if (b.sixes !== a.sixes) return b.sixes - a.sixes;
    return b.runs - a.runs;
  })[0] || null;

  const bestBowler = [...allBowlers].sort((a, b) => {
    if (b.wickets !== a.wickets) return b.wickets - a.wickets;
    return a.economy - b.economy;
  })[0] || null;

  const totalFours = allBatters.reduce((sum, b) => sum + (b.fours || 0), 0);
  const totalSixes = allBatters.reduce((sum, b) => sum + (b.sixes || 0), 0);

  const overSummaries = [];
  const overMap = new Map();

  for (const ball of cycleBalls) {
    const key = `${ball.innings}-${ball.over}`;
    if (!overMap.has(key)) {
      overMap.set(key, {
        innings: ball.innings,
        over: ball.over,
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        fours: 0,
        sixes: 0,
        dotBalls: 0,
        extras: 0,
        cumulativeScore: 0,
        cumulativeWickets: 0,
        balls: [],
      });
    }
    const entry = overMap.get(key);
    entry.runs += ball.totalRuns || 0;
    entry.extras += ball.extras || 0;
    if (ball.isWicket) entry.wickets += 1;
    if (ball.isLegal) entry.legalBalls += 1;
    if (ball.isLegal && (ball.totalRuns || 0) === 0) entry.dotBalls += 1;
    if (ball.deliveryType === 'four') entry.fours += 1;
    if (ball.deliveryType === 'six') entry.sixes += 1;
    if (ball.scoreSnapshot) {
      entry.cumulativeScore = ball.scoreSnapshot.score;
      entry.cumulativeWickets = ball.scoreSnapshot.wickets;
    }
    entry.balls.push({
      seq: ball.seq,
      ballLabel: ball.ballLabel,
      deliveryType: ball.deliveryType,
      totalRuns: ball.totalRuns,
      isWicket: ball.isWicket,
      isLegal: ball.isLegal,
      batter: ball.batter?.name,
      bowler: ball.bowler?.name,
      commentary: ball.commentary,
      commentaryStatus: ball.commentaryStatus,
      scoreAfter: ball.scoreSnapshot ? `${ball.scoreSnapshot.score}/${ball.scoreSnapshot.wickets}` : null,
    });
  }

  for (const value of overMap.values()) {
    overSummaries.push(value);
  }
  overSummaries.sort((a, b) => (a.innings !== b.innings ? a.innings - b.innings : a.over - b.over));

  const currentInningsOvers = overSummaries.filter((o) => o.innings === match.currentInnings);
  const lastFiveOvers = currentInningsOvers.slice(-5);
  const previousOver =
    currentInningsOvers.length >= 2
      ? currentInningsOvers[currentInningsOvers.length - 2]
      : currentInningsOvers[0] || null;

  const mostExpensiveOver = [...overSummaries].sort((a, b) => b.runs - a.runs)[0] || null;

  // Derive notable match moments purely from persisted deliveries.
  const moments = [];
  const batterRunningRuns = new Map();
  for (const ball of cycleBalls) {
    if (ball.isWicket) {
      moments.push({
        type: 'wicket',
        seq: ball.seq,
        innings: ball.innings,
        label: ball.ballLabel,
        title: `Wicket: ${ball.batter?.name || 'Batter'}`,
        detail: `${ball.wicketDetails?.kind || 'dismissed'} b ${ball.bowler?.name || 'Bowler'} (${ball.scoreSnapshot?.score}/${ball.scoreSnapshot?.wickets})`,
      });
    } else if (ball.deliveryType === 'six') {
      moments.push({
        type: 'six',
        seq: ball.seq,
        innings: ball.innings,
        label: ball.ballLabel,
        title: `Six by ${ball.batter?.name || 'Batter'}`,
        detail: `Off ${ball.bowler?.name || 'Bowler'} (${ball.scoreSnapshot?.score}/${ball.scoreSnapshot?.wickets})`,
      });
    }

    if (ball.batter?.id) {
      const prevRuns = batterRunningRuns.get(ball.batter.id) || 0;
      const nextRuns = prevRuns + (ball.batterRuns || 0);
      batterRunningRuns.set(ball.batter.id, nextRuns);
      if (prevRuns < 50 && nextRuns >= 50) {
        moments.push({
          type: 'milestone',
          seq: ball.seq,
          innings: ball.innings,
          label: ball.ballLabel,
          title: `Half-century: ${ball.batter.name}`,
          detail: `Reached ${nextRuns} runs in innings ${ball.innings}`,
        });
      } else if (prevRuns < 100 && nextRuns >= 100) {
        moments.push({
          type: 'milestone',
          seq: ball.seq,
          innings: ball.innings,
          label: ball.ballLabel,
          title: `Century: ${ball.batter.name}`,
          detail: `Reached ${nextRuns} runs in innings ${ball.innings}`,
        });
      }
    }
  }

  for (const ov of overSummaries) {
    if (ov.runs >= 15 && ov.legalBalls === BALLS_PER_OVER) {
      moments.push({
        type: 'big_over',
        seq: ov.balls[ov.balls.length - 1]?.seq || 0,
        innings: ov.innings,
        label: `Over ${ov.over}`,
        title: `Expensive Over ${ov.over}: ${ov.runs} runs`,
        detail: `Innings ${ov.innings} · ${ov.wickets} wicket(s)`,
      });
    }
  }

  moments.sort((a, b) => b.seq - a.seq);

  const recentRuns = lastFiveOvers.reduce((sum, ov) => sum + ov.runs, 0);
  const recentWickets = lastFiveOvers.reduce((sum, ov) => sum + ov.wickets, 0);
  const recentLegalBalls = lastFiveOvers.reduce((sum, ov) => sum + ov.legalBalls, 0);

  // Build cumulative worm chart dataset comparing Innings 1 and Innings 2 over-by-over.
  const maxOverReached = overSummaries.reduce((max, ov) => Math.max(max, ov.over), 0);
  const inn1Map = new Map(overSummaries.filter((o) => o.innings === 1).map((o) => [o.over, o]));
  const inn2Map = new Map(overSummaries.filter((o) => o.innings === 2).map((o) => [o.over, o]));
  const wormData = [];
  for (let overNum = 1; overNum <= maxOverReached; overNum += 1) {
    const o1 = inn1Map.get(overNum);
    const o2 = inn2Map.get(overNum);
    wormData.push({
      over: overNum,
      label: `O${overNum}`,
      inn1: o1 ? o1.cumulativeScore : null,
      inn1Wickets: o1 ? o1.wickets : 0,
      inn2: o2 ? o2.cumulativeScore : null,
      inn2Wickets: o2 ? o2.wickets : 0,
    });
  }

  // Phase breakdown for the active innings (Powerplay 1–6, Middle 7–15, Death 16–20).
  const phaseDefs = [
    { key: 'powerplay', label: 'Powerplay', range: 'Overs 1–6', min: 1, max: 6 },
    { key: 'middle', label: 'Middle Overs', range: 'Overs 7–15', min: 7, max: 15 },
    { key: 'death', label: 'Death Overs', range: 'Overs 16–20', min: 16, max: 20 },
  ];
  const phaseStats = phaseDefs.map((phase) => {
    const overs = currentInningsOvers.filter((o) => o.over >= phase.min && o.over <= phase.max);
    const runs = overs.reduce((s, o) => s + o.runs, 0);
    const wickets = overs.reduce((s, o) => s + o.wickets, 0);
    const legalBalls = overs.reduce((s, o) => s + o.legalBalls, 0);
    const fours = overs.reduce((s, o) => s + o.fours, 0);
    const sixes = overs.reduce((s, o) => s + o.sixes, 0);
    return {
      key: phase.key,
      label: phase.label,
      range: phase.range,
      runs,
      wickets,
      legalBalls,
      fours,
      sixes,
      oversBowled: formatOvers(legalBalls),
      runRate: legalBalls > 0 ? Number(((runs * 6) / legalBalls).toFixed(2)) : 0,
    };
  });

  // Run source split for current innings.
  const currentBalls = cycleBalls.filter((b) => b.innings === match.currentInnings);
  const runsFromFours = currentBalls
    .filter((b) => b.deliveryType === 'four')
    .reduce((s, b) => s + (b.batterRuns || 0), 0);
  const runsFromSixes = currentBalls
    .filter((b) => b.deliveryType === 'six')
    .reduce((s, b) => s + (b.batterRuns || 0), 0);
  const runsFromExtras = currentBalls.reduce((s, b) => s + (b.extras || 0), 0);
  const runsFromRunning = Math.max(
    0,
    currentInnings.totalRuns - runsFromFours - runsFromSixes - runsFromExtras,
  );

  return {
    scoreboard: buildScoreboardSnapshot(match),
    topScorer,
    mostSixes,
    bestBowler,
    boundaries: {
      fours: totalFours,
      sixes: totalSixes,
      total: totalFours + totalSixes,
    },
    boundarySplit: [
      { name: 'Running (1s–3s)', value: runsFromRunning, color: '#2563EB' },
      { name: 'Fours', value: runsFromFours, color: '#087F5B' },
      { name: 'Sixes', value: runsFromSixes, color: '#F4B942' },
      { name: 'Extras', value: runsFromExtras, color: '#64748B' },
    ],
    wormData,
    phaseStats,
    overSummaries,
    currentInningsOvers,
    lastFiveOvers,
    previousOver,
    mostExpensiveOver,
    pulse: {
      recentRuns,
      recentWickets,
      recentRunRate: recentLegalBalls > 0 ? Number(((recentRuns * 6) / recentLegalBalls).toFixed(2)) : 0,
      oversSampled: lastFiveOvers.length,
      boundaryFrequency:
        currentInnings.legalBalls > 0
          ? Number((((currentInnings.batters.reduce((s, b) => s + b.fours + b.sixes, 0)) / currentInnings.legalBalls) * 6).toFixed(2))
          : 0,
    },
    moments: moments.slice(0, 24),
    allBatters,
    allBowlers,
  };
}
