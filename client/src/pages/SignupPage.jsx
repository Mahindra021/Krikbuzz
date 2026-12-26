import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Eye, EyeOff, Trophy, Sparkles, ShieldCheck, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../services/api.js';
import { setCredentials } from '../features/auth/authSlice.js';
import BrandMark from '../components/common/BrandMark.jsx';
import StadiumArtwork from '../components/common/StadiumArtwork.jsx';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/signup', { name, email, password });
      dispatch(setCredentials(res.data));
      toast.success(`Welcome to Krikbuzz Live, ${res.data.user.name}!`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create account'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-line shadow-broadcast bg-surface">
        {/* Left brand panel */}
        <div className="lg:col-span-6 relative broadcast-grid text-white p-8 sm:p-10 flex flex-col justify-between overflow-hidden">
          <StadiumArtwork className="absolute inset-0 w-full h-full opacity-55" />
          <div className="relative flex items-center gap-2.5">
            <BrandMark size={36} />
            <div>
              <span className="font-display font-extrabold text-2xl tracking-wide uppercase">
                Krik<span className="text-gold">buzz</span> Live
              </span>
              <span className="block text-[10px] tracking-[0.18em] text-slate-300 uppercase">
                Fan Membership
              </span>
            </div>
          </div>

          <div className="relative my-8 space-y-4">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight leading-tight">
              Predict Every <span className="text-gold">Over.</span> Own the Board.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Create your free fan account to unlock your personalized Fan Hub, over run
              predictions, live rankings, and moderated fan chat.
            </p>
            <ul className="space-y-2.5 pt-2 text-xs text-slate-200">
              <li className="flex items-center gap-2.5">
                <Trophy className="w-4 h-4 text-gold shrink-0" />
                Earn 10 pts exact, 3 pts adjacent on every over
              </li>
              <li className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
                Personal points curve, streaks &amp; accuracy tracking
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-300 shrink-0" />
                AI-moderated live match conversation
              </li>
            </ul>
          </div>

          <p className="relative text-[11px] text-slate-400">
            Free fan account · Public signup creates a standard fan role
          </p>
        </div>

        {/* Right form panel */}
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center">
          <div className="space-y-6 max-w-sm mx-auto w-full">
            <div>
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-navy">
                Create your fan account
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                Join the live prediction competition in seconds.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="text-xs font-medium text-danger bg-red-50 border border-red-200 rounded-lg p-3"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-semibold text-ink mb-1.5">
                  Full name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-canvas/50 text-sm focus:bg-surface focus:border-stadium transition-colors"
                  placeholder="Aarav Sharma"
                />
              </div>

              <div>
                <label
                  htmlFor="signup-email"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-canvas/50 text-sm focus:bg-surface focus:border-stadium transition-colors"
                  placeholder="fan@example.com"
                />
              </div>

              <div>
                <label
                  htmlFor="signup-password"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Password (min 6 characters)
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-line bg-canvas/50 text-sm focus:bg-surface focus:border-stadium transition-colors"
                    placeholder="Choose a strong password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-stadium text-white text-sm font-bold hover:bg-stadium-deep disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>{loading ? 'Creating account…' : 'Join Now'}</span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <p className="text-xs text-ink-muted text-center pt-2 border-t border-line">
              Already registered?{' '}
              <Link to="/login" className="font-bold text-navy hover:underline">
                Log in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
