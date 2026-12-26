import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../services/api.js';
import { setCredentials } from '../features/auth/authSlice.js';
import BrandMark from '../components/common/BrandMark.jsx';

export default function LoginPage() {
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
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      dispatch(setCredentials(res.data));
      toast.success(`Welcome back, ${res.data.user.name}`);
      navigate('/match/demo');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-surface border border-line rounded-lg p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <BrandMark size={32} />
          <div>
            <h1 className="font-display font-bold text-xl text-ink">Log in to Krikbuzz Live</h1>
            <p className="text-xs text-ink-muted">Join live predictions and fan chat</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="text-xs text-danger bg-red-50 border border-red-200 rounded p-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-ink mb-1">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-line text-sm focus:border-pitch focus:outline-none"
              placeholder="fan@example.com"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-ink mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 pr-10 rounded-md border border-line text-sm focus:border-pitch focus:outline-none"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-md bg-pitch text-white text-sm font-semibold hover:bg-pitch-deep disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing in…' : 'Log in'}
          </button>
        </form>

        <p className="text-xs text-ink-muted text-center">
          New to Krikbuzz Live?{' '}
          <Link to="/signup" className="font-semibold text-pitch hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
