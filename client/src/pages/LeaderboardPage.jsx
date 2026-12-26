import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Trophy } from 'lucide-react';
import { api } from '../services/api.js';
import { setLeaderboard } from '../features/matches/matchSlice.js';

export default function LeaderboardPage() {
  const dispatch = useDispatch();
  const { leaderboard } = useSelector((state) => state.match);
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/matches/demo/leaderboard')
      .then((res) => dispatch(setLeaderboard(res.data?.leaderboard || [])))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [dispatch]);

  const topThree = leaderboard.slice(0, 3);
  const myRow = user ? leaderboard.find((r) => r.userId === user.id) : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-pitch mb-1">
            <Trophy className="w-4 h-4" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Live Prediction Rankings
            </span>
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            Leaderboard
          </h1>
        </div>
        {myRow && (
          <div className="bg-pitch-soft border border-emerald-200 rounded-md px-3.5 py-2 text-xs text-pitch-deep tabular-nums">
            Your rank: <strong>#{myRow.rank}</strong> · <strong>{myRow.totalPoints} pts</strong>
          </div>
        )}
      </div>

      {topThree.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {topThree.map((entry) => (
            <div
              key={entry.userId}
              className={`bg-surface rounded-lg border p-4 ${
                entry.rank === 1 ? 'border-amber-accent' : 'border-line'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold text-ink-muted mb-1">
                <span>Rank #{entry.rank}</span>
                {entry.currentStreak > 1 && (
                  <span className="text-amber-700">{entry.currentStreak} streak</span>
                )}
              </div>
              <div className="font-display font-bold text-base text-ink truncate">{entry.name}</div>
              <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                <span className="text-2xl font-extrabold text-pitch-deep">
                  {entry.totalPoints}
                </span>
                <span className="text-xs text-ink-muted">pts · {entry.accuracy}% acc</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-ink-muted">Loading rankings…</div>
        ) : leaderboard.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-muted">
            No settled predictions yet. Head to the Match Centre and predict the next over!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-ink-muted border-b border-line">
                <tr>
                  <th className="py-3 px-4 font-semibold">Rank</th>
                  <th className="py-3 px-4 font-semibold">Fan</th>
                  <th className="py-3 px-4 text-right font-semibold">Points</th>
                  <th className="py-3 px-4 text-right font-semibold">Exact</th>
                  <th className="py-3 px-4 text-right font-semibold">Settled</th>
                  <th className="py-3 px-4 text-right font-semibold">Accuracy</th>
                  <th className="py-3 px-4 text-right font-semibold">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {leaderboard.map((row) => {
                  const isMe = user && row.userId === user.id;
                  return (
                    <tr
                      key={row.userId}
                      className={isMe ? 'bg-pitch-soft/50' : 'hover:bg-slate-50/70'}
                    >
                      <td className="py-3 px-4 font-bold tabular-nums">#{row.rank}</td>
                      <td className="py-3 px-4 font-semibold text-ink">
                        {row.name}
                        {isMe && (
                          <span className="ml-2 text-[10px] font-semibold uppercase text-pitch">
                            You
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-pitch-deep tabular-nums">
                        {row.totalPoints}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {row.correctPredictions}
                      </td>
                      <td className="py-3 px-4 text-right text-ink-muted tabular-nums">
                        {row.totalPredictions}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">{row.accuracy}%</td>
                      <td className="py-3 px-4 text-right tabular-nums">{row.currentStreak}</td>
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
