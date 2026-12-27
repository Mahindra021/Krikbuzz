import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Menu,
  X,
  LogOut,
  Shield,
  Trophy,
  Radio,
  Home,
  User,
  LayoutDashboard,
  Target,
  HelpCircle,
  ChevronDown,
  BarChart3,
} from 'lucide-react';
import BrandMark from '../common/BrandMark.jsx';
import ConnectionBadge from '../common/ConnectionBadge.jsx';
import Avatar from '../common/Avatar.jsx';
import { logout } from '../../features/auth/authSlice.js';

export default function AppShell({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef(null);
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const { connectionStatus, recoveredCount, isOfflineSnapshot, lastUpdatedAt, scoreboard } =
    useSelector((state) => state.match);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const showTicker =
    Boolean(scoreboard) &&
    connectionStatus === 'live' &&
    !location.pathname.startsWith('/match');

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    setMobileOpen(false);
    setProfileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `relative inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors rounded-md ${
      isActive
        ? 'text-white bg-white/10 after:content-[""] after:absolute after:bottom-0 after:left-2.5 after:right-2.5 after:h-0.5 after:bg-gold after:rounded-full'
        : 'text-slate-300 hover:text-white hover:bg-white/5'
    }`;

  const mobileNavClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
      isActive
        ? 'bg-white/10 text-white border-l-2 border-gold'
        : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 bg-navy border-b border-navy-line shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-7 min-w-0">
            <Link
              to={isAuthenticated ? '/dashboard' : '/'}
              className="flex items-center gap-2.5 shrink-0 group"
            >
              <BrandMark size={34} />
              <div className="leading-none">
                <span className="font-display font-extrabold text-xl tracking-wide text-white uppercase block">
                  Krik<span className="text-gold">buzz</span>
                </span>
                <span className="text-[10px] font-medium tracking-[0.16em] text-slate-400 uppercase block mt-0.5">
                  Live Centre
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
              {isAuthenticated ? (
                <>
                  <NavLink to="/dashboard" className={navLinkClass}>
                    <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                    <span>Fan Hub</span>
                  </NavLink>
                  <NavLink to="/match/demo" className={navLinkClass}>
                    <Radio className="w-4 h-4" aria-hidden="true" />
                    <span>Match Centre</span>
                  </NavLink>
                  <NavLink to="/leaderboard" className={navLinkClass}>
                    <Trophy className="w-4 h-4" aria-hidden="true" />
                    <span>Leaderboard</span>
                  </NavLink>
                  <Link
                    to="/match/demo?tab=predictions"
                    className={`relative inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors rounded-md ${
                      location.pathname.startsWith('/match') &&
                      location.search.includes('tab=predictions')
                        ? 'text-white bg-white/10'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Target className="w-4 h-4" aria-hidden="true" />
                    <span>Predict</span>
                  </Link>
                  {user?.role === 'admin' && (
                    <NavLink to="/admin" className={navLinkClass}>
                      <Shield className="w-4 h-4 text-gold" aria-hidden="true" />
                      <span>Admin</span>
                    </NavLink>
                  )}
                </>
              ) : (
                <>
                  <NavLink to="/" end className={navLinkClass}>
                    <Home className="w-4 h-4" aria-hidden="true" />
                    <span>Home</span>
                  </NavLink>
                  <NavLink to="/match/demo" className={navLinkClass}>
                    <Radio className="w-4 h-4" aria-hidden="true" />
                    <span>Match Centre</span>
                  </NavLink>
                  <NavLink to="/leaderboard" className={navLinkClass}>
                    <Trophy className="w-4 h-4" aria-hidden="true" />
                    <span>Leaderboard</span>
                  </NavLink>
                  <a
                    href="/#how-to-play"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 rounded-md transition-colors"
                  >
                    <HelpCircle className="w-4 h-4" aria-hidden="true" />
                    <span>How to Play</span>
                  </a>
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {showTicker && (
              <Link
                to="/match/demo"
                className="hidden xl:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs text-white transition-colors tabular-nums"
                title="Jump to live match"
              >
                <span className="font-bold text-gold">{scoreboard.battingTeam?.shortName}</span>
                <span className="font-display-num text-sm font-extrabold">
                  {scoreboard.score}/{scoreboard.wickets}
                </span>
                <span className="text-slate-300 text-[11px]">({scoreboard.displayOvers})</span>
              </Link>
            )}
            <ConnectionBadge status={connectionStatus} dark compact />

            {isAuthenticated ? (
              <div className="relative hidden md:block" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white transition-colors"
                >
                  <Avatar name={user?.name} size="sm" highlight={user?.role === 'admin'} />
                  <span className="text-xs font-semibold max-w-[110px] truncate">{user?.name}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-300 transition-transform ${
                      profileOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-56 rounded-lg bg-surface border border-line shadow-broadcast py-1.5 z-50 animate-event-flash"
                  >
                    <div className="px-3.5 py-2 border-b border-line">
                      <p className="text-sm font-semibold text-ink truncate">{user?.name}</p>
                      <p className="text-xs text-ink-muted truncate">{user?.email}</p>
                    </div>
                    <Link
                      role="menuitem"
                      to="/dashboard"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink hover:bg-canvas transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-stadium" aria-hidden="true" />
                      <span>Fan Hub</span>
                    </Link>
                    <Link
                      role="menuitem"
                      to="/profile"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink hover:bg-canvas transition-colors"
                    >
                      <User className="w-4 h-4 text-electric" aria-hidden="true" />
                      <span>My Profile & Stats</span>
                    </Link>
                    <Link
                      role="menuitem"
                      to="/match/demo?tab=predictions"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink hover:bg-canvas transition-colors"
                    >
                      <Target className="w-4 h-4 text-gold-deep" aria-hidden="true" />
                      <span>My Predictions</span>
                    </Link>
                    <Link
                      role="menuitem"
                      to="/match/demo?tab=insights"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink hover:bg-canvas transition-colors"
                    >
                      <BarChart3 className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                      <span>Match Insights</span>
                    </Link>
                    {user?.role === 'admin' && (
                      <Link
                        role="menuitem"
                        to="/admin"
                        className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-ink hover:bg-canvas transition-colors"
                      >
                        <Shield className="w-4 h-4 text-gold-deep" aria-hidden="true" />
                        <span>Admin Console</span>
                      </Link>
                    )}
                    <div className="mt-1 pt-1 border-t border-line">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-danger hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" aria-hidden="true" />
                        <span>Log out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-md text-sm font-medium text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-1.5 rounded-md text-sm font-bold bg-gold text-navy hover:bg-amber-300 transition-colors"
                >
                  Join Now
                </Link>
              </div>
            )}

            <button
              type="button"
              className="md:hidden p-2 rounded-md border border-white/15 text-white hover:bg-white/10 transition-colors"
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
            className="md:hidden border-t border-navy-line bg-navy-deep px-4 py-3 space-y-1"
            aria-label="Mobile navigation"
          >
            {isAuthenticated ? (
              <>
                <NavLink to="/dashboard" className={mobileNavClass}>
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Fan Hub</span>
                </NavLink>
                <NavLink to="/match/demo" className={mobileNavClass}>
                  <Radio className="w-4 h-4" />
                  <span>Match Centre</span>
                </NavLink>
                <NavLink to="/leaderboard" className={mobileNavClass}>
                  <Trophy className="w-4 h-4" />
                  <span>Leaderboard</span>
                </NavLink>
                <NavLink to="/profile" className={mobileNavClass}>
                  <User className="w-4 h-4" />
                  <span>My Profile & Stats</span>
                </NavLink>
                {user?.role === 'admin' && (
                  <NavLink to="/admin" className={mobileNavClass}>
                    <Shield className="w-4 h-4 text-gold" />
                    <span>Admin Console</span>
                  </NavLink>
                )}
              </>
            ) : (
              <>
                <NavLink to="/" end className={mobileNavClass}>
                  <Home className="w-4 h-4" />
                  <span>Home</span>
                </NavLink>
                <NavLink to="/match/demo" className={mobileNavClass}>
                  <Radio className="w-4 h-4" />
                  <span>Match Centre</span>
                </NavLink>
                <NavLink to="/leaderboard" className={mobileNavClass}>
                  <Trophy className="w-4 h-4" />
                  <span>Leaderboard</span>
                </NavLink>
                <a
                  href="/#how-to-play"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>How to Play</span>
                </a>
              </>
            )}

            <div className="pt-3 mt-2 border-t border-navy-line">
              {isAuthenticated ? (
                <div className="flex items-center justify-between gap-3 px-2 py-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={user?.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
                      <p className="text-[11px] text-slate-400 uppercase">{user?.role}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-red-300 bg-red-500/15 hover:bg-red-500/25"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Log out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/login"
                    className="text-center px-3 py-2.5 rounded-md text-sm font-medium text-white border border-white/20 hover:bg-white/10"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    className="text-center px-3 py-2.5 rounded-md text-sm font-bold bg-gold text-navy hover:bg-amber-300"
                  >
                    Join Now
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
          className="bg-amber-50 border-b border-amber-200 text-amber-950 text-xs sm:text-sm py-2 px-4 text-center font-medium"
        >
          {connectionStatus === 'offline'
            ? `You are offline.${lastUpdatedAt ? ` Showing cached snapshot from ${new Date(lastUpdatedAt).toLocaleTimeString()}.` : ''}`
            : 'Connection interrupted. Reconnecting to live ball stream…'}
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
          className="bg-stadium-soft border-b border-emerald-200 text-stadium-deep text-xs sm:text-sm font-semibold py-2 px-4 text-center animate-event-flash"
        >
          You&apos;re back live. {recoveredCount} missed{' '}
          {recoveredCount === 1 ? 'delivery' : 'deliveries'} recovered in order.
        </div>
      )}

      <main className="flex-1">{children}</main>

      <footer className="bg-navy text-slate-300 mt-10 border-t border-navy-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <BrandMark size={28} />
              <span className="font-display font-extrabold text-lg tracking-wide text-white uppercase">
                Krik<span className="text-gold">buzz</span> Live
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Interactive live T20 arena with native WebSocket streaming, over predictions,
              AI-moderated chat, and grounded match intelligence.
            </p>
            <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-300">
              <Radio className="w-3 h-3 text-gold shrink-0" aria-hidden="true" />
              Simulated T20 matches for live demonstration · No real-money wagering
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Explore</h3>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link to="/" className="hover:text-gold transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/match/demo" className="hover:text-gold transition-colors">
                  Live Match Centre
                </Link>
              </li>
              <li>
                <Link to="/match/demo?tab=scorecard" className="hover:text-gold transition-colors">
                  Full Scorecard
                </Link>
              </li>
              <li>
                <Link to="/leaderboard" className="hover:text-gold transition-colors">
                  Leaderboard
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Features</h3>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link
                  to="/match/demo?tab=predictions"
                  className="hover:text-gold transition-colors"
                >
                  Over Predictions
                </Link>
              </li>
              <li>
                <Link to="/match/demo?tab=fanzone" className="hover:text-gold transition-colors">
                  Fan Zone Chat
                </Link>
              </li>
              <li>
                <Link to="/match/demo?tab=ask" className="hover:text-gold transition-colors">
                  Ask the Match
                </Link>
              </li>
              <li>
                <Link to="/match/demo?tab=insights" className="hover:text-gold transition-colors">
                  Match Insights
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Prediction Scoring
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li className="flex items-center justify-between">
                <span>Exact run bucket (0–5, 6–10, 11+)</span>
                <span className="font-bold text-gold tabular-nums">10 pts</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Adjacent run bucket</span>
                <span className="font-bold text-emerald-300 tabular-nums">3 pts</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Non-adjacent bucket</span>
                <span className="font-semibold text-slate-400 tabular-nums">0 pts</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-navy-line bg-navy-deep">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>Krikbuzz Live · India AI Open 2026 Build Track</span>
            <span>Simulated Cricket Feed · No real-money wagering</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
