import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { Trophy, Flame, Target, ArrowRight } from 'lucide-react';
import { api } from '../services/api.js';
import { setLeaderboard } from '../features/matches/matchSlice.js';
import Avatar from '../components/common/Avatar.jsx';

export default function LeaderboardPage() {
  const dispatch = useDispatch();
  const { leaderboard } = useSelector((state) => state.match);
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [myRank, setMyRank] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/matches/demo/leaderboard')
      .then((res) => {
        dispatch(setLeaderboard(res.data?.leaderboard || []));
        setMyRank(res.data?.myRank || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [dispatch]);

  const topThree = leaderboard.slice(0, 3);
  const fallbackMyRow = myRank || (user ? leaderboard.find((r) => r.userId === user.id) : null);

  // Classic podium display order when 3 leaders exist: #2, #1, #3.
  const podiumOrder =
    topThree.length === 3 ? [topThree[1], topThree[0], topThree[2]] : topThree;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <section className="broadcast-grid text-white rounded-xl border border-navy-line shadow-broadcast p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold">
            <Trophy className="w-4 h-4" aria-hidden="true" />
            Live Prediction Rankings
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight">
            Fan Leaderboard
          </h1>
          <p className="text-sm text-slate-300 max-w-xl">
            Ranked by total points across settled overs. Ties break by exact predictions, exact
            accuracy, and fan name.
          </p>
        </div>

        {fallbackMyRow ? (
          <div className="bg-navy-deep/80 border border-gold/40 rounded-xl px-5 py-3.5 shrink-0 tabular-nums">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gold">
              Your Position
            </div>
            <div className="flex items-baseline gap-3 mt-0.5">
              <span className="font-display-num text-4xl font-extrabold text-white">
                #{fallbackMyRow.rank}
              </span>
              <span className="text-sm font-bold text-emerald-300">
                {fallbackMyRow.totalPoints} pts
              </span>
            </div>
            {fallbackMyRow.pointsToNextRank > 0 && (
              <p className="text-[11px] text-slate-300 mt-1">
                {fallbackMyRow.pointsToNextRank} pts behind {fallbackMyRow.nextRankName}
              </p>
            )}
          </div>
        ) : (
          <Link
            to={isAuthenticated ? '/match/demo?tab=predictions' : '/signup'}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gold text-navy text-sm font-bold hover:bg-amber-300 shrink-0"
          >
            <Target className="w-4 h-4" />
            {isAuthenticated ? 'Predict Next Over' : 'Join & Compete'}
          </Link>
        )}
      </section>

      {podiumOrder.length > 0 && (
        <div
          className={`grid grid-cols-1 gap-4 items-end ${
            podiumOrder.length === 1
              ? 'sm:grid-cols-1 max-w-sm mx-auto'
              : podiumOrder.length === 2
                ? 'sm:grid-cols-2 max-w-2xl mx-auto'
                : 'sm:grid-cols-3'
          }`}
        >
          {podiumOrder.map((entry) => {
            const isFirst = entry.rank === 1;
            const isSecond = entry.rank === 2;
            const badgeTone = isFirst
              ? 'bg-gold text-navy'
              : isSecond
                ? 'bg-slate-200 text-navy'
                : 'bg-amber-200 text-amber-950';
            const borderTone = isFirst
              ? 'border-gold shadow-broadcast sm:pb-7'
              : isSecond
                ? 'border-slate-300 shadow-card'
                : 'border-amber-300 shadow-card';

            return (
              <div
                key={entry.userId}
                className={`bg-surface rounded-xl border-2 p-5 text-center space-y-2.5 ${borderTone}`}
              >
                <div className="flex items-center justify-center">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${badgeTone}`}
                  >
                    #{entry.rank} {isFirst ? 'Leader' : isSecond ? 'Runner-up' : '3rd Place'}
                  </span>
                </div>
                <div className="flex justify-center">
                  <Avatar name={entry.name} size="lg" highlight={isFirst} />
                </div>
                <div className="font-display text-xl font-bold uppercase text-navy truncate">
                  {entry.name}
                </div>
                <div className="font-display-num text-4xl font-extrabold text-stadium leading-none">
                  {entry.totalPoints}
                  <span className="text-xs font-sans font-semibold text-ink-muted ml-1">pts</span>
                </div>
                <div className="flex items-center justify-center gap-3 text-xs text-ink-muted tabular-nums">
                  <span>{entry.correctPredictions} exact</span>
                  <span>·</span>
                  <span>{entry.accuracy}% acc</span>
                  {entry.currentStreak > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-gold-deep font-semibold">
                      <Flame className="w-3 h-3" />
                      {entry.currentStreak}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-surface border border-line rounded-xl shadow-card overflow-hidden">
        <div className="px-5 py-3.5 bg-canvas border-b border-line flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold uppercase text-navy">Full Standings</h2>
          <span className="text-xs text-ink-muted tabular-nums">
            {leaderboard.length} ranked fan{leaderboard.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-ink-muted">Loading rankings…</div>
        ) : leaderboard.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-base font-bold text-navy">The leaderboard is wide open</p>
            <p className="text-sm text-ink-muted max-w-md mx-auto">
              No predictions have settled yet. Head into the live Match Centre and predict the next
              over to claim first place.
            </p>
            <Link
              to="/match/demo?tab=predictions"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stadium text-white text-sm font-bold hover:bg-stadium-deep"
            >
              Predict Next Over <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto subtle-scrollbar">
            <table className="w-full text-sm text-left min-w-[540px]">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-ink-muted border-b border-line">
                <tr>
                  <th className="py-3 px-5 font-semibold">Rank</th>
                  <th className="py-3 px-4 font-semibold">Fan</th>
                  <th className="py-3 px-4 text-right font-semibold">Points</th>
                  <th className="py-3 px-4 text-right font-semibold">Exact</th>
                  <th className="py-3 px-4 text-right font-semibold">Settled</th>
                  <th className="py-3 px-4 text-right font-semibold">Accuracy</th>
                  <th className="py-3 px-5 text-right font-semibold">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {leaderboard.map((row) => {
                  const isMe = user && row.userId === user.id;
                  return (
                    <tr
                      key={row.userId}
                      className={isMe ? 'bg-stadium-soft/55' : 'hover:bg-canvas/60'}
                    >
                      <td className="py-3 px-5 font-display-num text-xl font-extrabold text-navy tabular-nums">
                        #{row.rank}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={row.name} size="sm" highlight={row.rank === 1} />
                          <span className="font-semibold text-navy">{row.name}</span>
                          {isMe && (
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-stadium text-white">
                              You
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-display-num text-xl font-extrabold text-stadium tabular-nums">
                        {row.totalPoints}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {row.correctPredictions}
                      </td>
                      <td className="py-3 px-4 text-right text-ink-muted tabular-nums">
                        {row.totalPredictions}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-medium">
                        {row.accuracy}%
                      </td>
                      <td className="py-3 px-5 text-right tabular-nums">
                        {row.currentStreak > 0 ? (
                          <span className="inline-flex items-center gap-0.5 font-bold text-gold-deep">
                            <Flame className="w-3.5 h-3.5" />
                            {row.currentStreak}
                          </span>
                        ) : (
                          <span className="text-ink-muted">0</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
