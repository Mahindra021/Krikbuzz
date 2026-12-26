import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Menu, X, LogOut, Shield, Trophy, Radio, Home, User } from 'lucide-react';
import BrandMark from '../common/BrandMark.jsx';
import ConnectionBadge from '../common/ConnectionBadge.jsx';
import { logout } from '../../features/auth/authSlice.js';

export default function AppShell({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const { connectionStatus, recoveredCount, isOfflineSnapshot, lastUpdatedAt } = useSelector(
    (state) => state.match,
  );
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
      isActive ? 'bg-pitch-soft text-pitch-deep' : 'text-ink-muted hover:text-ink hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 bg-surface border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <BrandMark size={28} />
              <div className="leading-tight">
                <span className="font-display font-extrabold text-[15px] tracking-tight text-pitch-deep block">
                  Krikbuzz Live
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
              <NavLink to="/" end className={navLinkClass}>
                <Home className="w-4 h-4" />
                <span>Home</span>
              </NavLink>
              <NavLink to="/match/demo" className={navLinkClass}>
                <Radio className="w-4 h-4" />
                <span>Match Centre</span>
              </NavLink>
              <NavLink to="/leaderboard" className={navLinkClass}>
                <Trophy className="w-4 h-4" />
                <span>Leaderboard</span>
              </NavLink>
              {user?.role === 'admin' && (
                <NavLink to="/admin" className={navLinkClass}>
                  <Shield className="w-4 h-4" />
                  <span>Admin</span>
                </NavLink>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <ConnectionBadge status={connectionStatus} compact />

            {isAuthenticated ? (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-sm font-medium text-ink hover:bg-slate-100"
                >
                  <User className="w-4 h-4 text-pitch" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-sm font-medium text-ink-muted hover:text-danger hover:bg-red-50 transition-colors"
                  aria-label="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded text-sm font-medium text-ink hover:bg-slate-100"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="px-3 py-1.5 rounded text-sm font-semibold bg-pitch text-white hover:bg-pitch-deep transition-colors"
                >
                  Sign up
                </Link>
              </div>
            )}

            <button
              type="button"
              className="md:hidden p-1.5 rounded border border-line text-ink hover:bg-slate-100"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            className="md:hidden border-t border-line bg-surface px-4 py-3 space-y-1"
            aria-label="Mobile navigation"
          >
            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <Home className="w-4 h-4" />
              <span>Home</span>
            </NavLink>
            <NavLink
              to="/match/demo"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Radio className="w-4 h-4" />
              <span>Match Centre</span>
            </NavLink>
            <NavLink
              to="/leaderboard"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Trophy className="w-4 h-4" />
              <span>Leaderboard</span>
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <Shield className="w-4 h-4" />
                <span>Admin</span>
              </NavLink>
            )}
            <div className="pt-2 mt-2 border-t border-line flex flex-col gap-1.5">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 rounded text-sm font-medium text-ink bg-slate-50"
                  >
                    {user.name} ({user.role})
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-left px-3 py-2 rounded text-sm font-medium text-danger hover:bg-red-50"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="text-center px-3 py-2 rounded text-sm font-medium border border-line"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="text-center px-3 py-2 rounded text-sm font-semibold bg-pitch text-white"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </nav>
        )}
      </header>

      {(connectionStatus === 'reconnecting' || connectionStatus === 'offline') && (
        <div
          role="status"
          aria-live="polite"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs sm:text-sm py-2 px-4 text-center"
        >
          {connectionStatus === 'offline'
            ? `You are offline.${lastUpdatedAt ? ` Showing cached snapshot from ${new Date(lastUpdatedAt).toLocaleTimeString()}.` : ''}`
            : 'Connection interrupted. Reconnecting…'}
        </div>
      )}

      {isOfflineSnapshot && connectionStatus !== 'offline' && (
        <div className="bg-slate-100 border-b border-line text-ink-muted text-xs py-1.5 px-4 text-center">
          Showing last saved offline scorecard snapshot — waiting for live server data.
        </div>
      )}

      {recoveredCount > 0 && connectionStatus === 'live' && (
        <div
          role="status"
          aria-live="polite"
          className="bg-pitch-soft border-b border-emerald-200 text-pitch-deep text-xs sm:text-sm font-medium py-2 px-4 text-center"
        >
          You&apos;re back live. {recoveredCount} missed{' '}
          {recoveredCount === 1 ? 'delivery' : 'deliveries'} recovered.
        </div>
      )}

      <main className="flex-1">{children}</main>

      <footer className="border-t border-line bg-surface mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink">Krikbuzz Live</span>
            <span>·</span>
            <span>Every ball. Every moment.</span>
          </div>
          <div>Simulated T20 live match feed for real-time cricket intelligence</div>
        </div>
      </footer>
    </div>
  );
}
