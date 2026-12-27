import { InningsSummary } from '../../models/InningsSummary.js';
import { computeMatchAnalytics } from '../cricket/matchStatsService.js';
import { generateJSON, recordAIError } from './aiProvider.js';
import { wsHub } from '../../websocket/wsHub.js';
import { formatOvers } from '../cricket/scoringEngine.js';

export async function generateAndPersistInningsSummary({ match, inningsNumber, cycleBalls, seq }) {
  const existing = await InningsSummary.findOne({
    matchId: match.matchId,
    cycleId: match.cycleId,
    innings: inningsNumber,
  }).lean();
  if (existing) return existing;

  const innings = match.inningsState[inningsNumber - 1];
  if (!innings) return null;

  const analytics = computeMatchAnalytics(
    { ...match, currentInnings: inningsNumber },
    cycleBalls.filter((b) => b.innings === inningsNumber),
  );

  const fallbackHighlights = [
    analytics?.topScorer
      ? `Top batter: ${analytics.topScorer.name} scored ${analytics.topScorer.runs} off ${analytics.topScorer.balls} balls (${analytics.topScorer.fours} fours, ${analytics.topScorer.sixes} sixes).`
      : `${innings.battingTeam.name} finished on ${innings.totalRuns}/${innings.wickets} in ${formatOvers(innings.legalBalls)} overs.`,
    analytics?.bestBowler
      ? `Best bowling: ${analytics.bestBowler.name} took ${analytics.bestBowler.wickets} wicket(s) for ${analytics.bestBowler.runsConceded} runs in ${analytics.bestBowler.overs} overs.`
      : `Bowling side conceded ${innings.extras?.total || 0} extra run(s).`,
    analytics?.mostExpensiveOver
      ? `Highest-scoring over: Over ${analytics.mostExpensiveOver.over} produced ${analytics.mostExpensiveOver.runs} runs (${analytics.mostExpensiveOver.wickets} wicket(s)).`
      : `Innings run rate finished at ${analytics?.scoreboard?.runRate || 0}.`,
  ];

  let highlights = fallbackHighlights;
  let status = 'fallback';

  try {
    const { data, isRealAI } = await generateJSON({
      systemInstruction: `Generate exactly 3 concise factual cricket highlights for a completed innings.
Use ONLY numbers and names in the provided highlights facts.
Return JSON: {"highlights": [string, string, string]}.`,
      prompt: JSON.stringify({
        team: innings.battingTeam.name,
        score: `${innings.totalRuns}/${innings.wickets}`,
        overs: formatOvers(innings.legalBalls),
        facts: fallbackHighlights,
      }),
    });
    if (Array.isArray(data?.highlights) && data.highlights.length === 3 && isRealAI) {
      highlights = data.highlights.map((h) => String(h).trim().slice(0, 220));
      status = 'ai';
    }
  } catch (err) {
    recordAIError('innings_summary', err);
    // Keep deterministic verified highlights.
  }

  const summary = await InningsSummary.findOneAndUpdate(
    { matchId: match.matchId, cycleId: match.cycleId, innings: inningsNumber },
    {
      $setOnInsert: {
        battingTeam: {
          name: innings.battingTeam.name,
          shortName: innings.battingTeam.shortName,
        },
        totalRuns: innings.totalRuns,
        wickets: innings.wickets,
        displayOvers: formatOvers(innings.legalBalls),
        runRate: analytics?.scoreboard?.runRate || 0,
        highlights,
        status,
        seq,
      },
    },
    { upsert: true, new: true },
  );

  wsHub.broadcast(match.matchId, {
    type: 'innings_summary',
    matchId: match.matchId,
    summary: summary.toObject(),
  });

  return summary.toObject();
}
