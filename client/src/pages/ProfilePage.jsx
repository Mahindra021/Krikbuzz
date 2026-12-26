import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, Calendar, Trophy, Flame, Target, ArrowRight } from 'lucide-react';
import { api } from '../services/api.js';
import { logout } from '../features/auth/authSlice.js';
import Avatar from '../components/common/Avatar.jsx';

export default function ProfilePage() {
  const { user } = useSelector((state) => state.auth);
  const { leaderboard } = useSelector((state) => state.match);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [data, setData] = useState({ predictions: [], stats: null });

  useEffect(() => {
    api
      .get('/matches/demo/predictions/me')
      .then((res) => setData(res.data))
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  const myRank = user ? leaderboard.find((r) => r.userId === user.id) : null;
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <section className="broadcast-grid text-white rounded-xl border border-navy-line shadow-broadcast p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <Avatar name={user?.name} size="xl" highlight={user?.role === 'admin'} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight truncate">
                {user?.name}
              </h1>
              <span className="px-2 py-0.5 rounded bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-gold">
                {user?.role}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 truncate">{user?.email}</p>
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-slate-300">
              {memberSince && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  Joined {memberSince}
                </span>
              )}
              {myRank && (
                <span className="inline-flex items-center gap-1 text-gold font-semibold tabular-nums">
                  <Trophy className="w-3 h-3" />
                  Rank #{myRank.rank}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/dashboard"
            className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            Fan Hub <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-400/30 text-xs font-semibold text-red-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            Log out
          </button>
        </div>
      </section>

      {data.stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-surface border border-line rounded-xl p-4 shadow-card">
            <div className="text-[11px] font-bold uppercase text-ink-muted">Total Points</div>
            <div className="font-display-num text-3xl font-extrabold text-stadium mt-1">
              {data.stats.totalPoints}
            </div>
          </div>
          <div className="bg-surface border border-line rounded-xl p-4 shadow-card">
            <div className="text-[11px] font-bold uppercase text-ink-muted">Exact (10 pts)</div>
            <div className="font-display-num text-3xl font-extrabold text-navy mt-1">
              {data.stats.correctCount}
            </div>
          </div>
          <div className="bg-surface border border-line rounded-xl p-4 shadow-card">
            <div className="text-[11px] font-bold uppercase text-ink-muted">Adjacent (3 pts)</div>
            <div className="font-display-num text-3xl font-extrabold text-gold-deep mt-1">
              {data.stats.partialCount ?? 0}
            </div>
          </div>
          <div className="bg-surface border border-line rounded-xl p-4 shadow-card">
            <div className="text-[11px] font-bold uppercase text-ink-muted">Exact Accuracy</div>
            <div className="font-display-num text-3xl font-extrabold text-electric mt-1">
              {data.stats.accuracy}%
            </div>
          </div>
          <div className="col-span-2 md:col-span-1 bg-surface border border-line rounded-xl p-4 shadow-card">
            <div className="text-[11px] font-bold uppercase text-ink-muted inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-gold-deep" />
              Streak / Best
            </div>
            <div className="font-display-num text-3xl font-extrabold text-navy mt-1">
              {data.stats.currentStreak}
              <span className="text-base text-ink-muted font-semibold ml-1">
                / {data.stats.bestStreak ?? data.stats.currentStreak}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="bg-surface border border-line rounded-xl shadow-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-stadium" />
            <h2 className="font-display text-lg font-bold uppercase text-navy">
              Prediction History
            </h2>
          </div>
          <span className="text-xs text-ink-muted tabular-nums">
            {data.predictions.length} record{data.predictions.length === 1 ? '' : 's'}
          </span>
        </div>

        {data.predictions.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-navy">No predictions submitted yet</p>
            <p className="text-xs text-ink-muted">
              Lock a prediction in the Match Centre to build your history.
            </p>
            <Link
              to="/match/demo?tab=predictions"
              className="inline-flex items-center gap-1.5 px-4 py-2 mt-1 rounded-md bg-stadium text-white text-xs font-bold hover:bg-stadium-deep"
            >
              Go to Predictions
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-canvas text-[11px] uppercase tracking-wider text-ink-muted border-b border-line">
                <tr>
                  <th className="py-2.5 px-5 font-semibold">Over</th>
                  <th className="py-2.5 px-4 font-semibold">Your Pick</th>
                  <th className="py-2.5 px-4 font-semibold">Actual Result</th>
                  <th className="py-2.5 px-4 font-semibold">Outcome</th>
                  <th className="py-2.5 px-5 text-right font-semibold">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums">
                {data.predictions.map((p) => (
                  <tr key={p._id} className="hover:bg-canvas/60">
                    <td className="py-2.5 px-5 font-semibold text-navy">
                      Inn {p.innings} · Over {p.over}
                    </td>
                    <td className="py-2.5 px-4 font-semibold">{p.bucket} runs</td>
                    <td className="py-2.5 px-4 text-ink-muted">
                      {p.status === 'settled'
                        ? `${p.actualRuns} runs (${p.actualBucket})`
                        : p.status === 'void'
                          ? 'Incomplete over'
                          : 'Pending'}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-bold">
                      {p.status === 'settled' ? (
                        <span
                          className={
                            p.points === 10
                              ? 'text-stadium'
                              : p.points === 3
                                ? 'text-gold-deep'
                                : 'text-ink-muted'
                          }
                        >
                          {p.points === 10 ? 'Exact' : p.points === 3 ? 'Adjacent' : 'Missed'}
                        </span>
                      ) : (
                        <span className="text-ink-muted">{p.status}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-5 text-right font-display-num text-lg font-extrabold text-stadium">
                      {p.status === 'settled' ? `+${p.points}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
