import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { api } from '../services/api.js';
import { logout } from '../features/auth/authSlice.js';

export default function ProfilePage() {
  const { user } = useSelector((state) => state.auth);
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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="bg-surface border border-line rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-xl text-ink">{user?.name}</h1>
          <p className="text-xs text-ink-muted">
            {user?.email} · Role: <strong className="uppercase">{user?.role}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-line text-xs font-semibold text-danger hover:bg-red-50"
        >
          <LogOut className="w-4 h-4" />
          Log out
        </button>
      </div>

      {data.stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-surface border border-line rounded-lg p-4">
            <div className="text-xs text-ink-muted">Total Points</div>
            <div className="text-2xl font-extrabold text-pitch-deep tabular-nums">
              {data.stats.totalPoints}
            </div>
          </div>
          <div className="bg-surface border border-line rounded-lg p-4">
            <div className="text-xs text-ink-muted">Exact Calls</div>
            <div className="text-2xl font-extrabold text-ink tabular-nums">
              {data.stats.correctCount}
            </div>
          </div>
          <div className="bg-surface border border-line rounded-lg p-4">
            <div className="text-xs text-ink-muted">Accuracy</div>
            <div className="text-2xl font-extrabold text-ink tabular-nums">
              {data.stats.accuracy}%
            </div>
          </div>
          <div className="bg-surface border border-line rounded-lg p-4">
            <div className="text-xs text-ink-muted">Current Streak</div>
            <div className="text-2xl font-extrabold text-amber-accent tabular-nums">
              {data.stats.currentStreak}
            </div>
          </div>
        </div>
      )}

      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-line">
          <h2 className="font-display font-bold text-sm text-ink">Prediction History</h2>
        </div>
        {data.predictions.length === 0 ? (
          <p className="p-6 text-xs text-ink-muted text-center">No predictions submitted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] uppercase text-ink-muted border-b border-line">
                <tr>
                  <th className="py-2.5 px-4">Innings</th>
                  <th className="py-2.5 px-4">Over</th>
                  <th className="py-2.5 px-4">Pick</th>
                  <th className="py-2.5 px-4">Actual</th>
                  <th className="py-2.5 px-4 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums">
                {data.predictions.map((p) => (
                  <tr key={p._id}>
                    <td className="py-2.5 px-4">{p.innings}</td>
                    <td className="py-2.5 px-4">Over {p.over}</td>
                    <td className="py-2.5 px-4 font-semibold">{p.bucket}</td>
                    <td className="py-2.5 px-4 text-ink-muted">
                      {p.status === 'settled'
                        ? `${p.actualRuns} (${p.actualBucket})`
                        : p.status === 'void'
                          ? 'Void'
                          : 'Pending'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-pitch-deep">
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
