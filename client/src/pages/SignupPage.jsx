import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../services/api.js';
import { setCredentials } from '../features/auth/authSlice.js';
import BrandMark from '../components/common/BrandMark.jsx';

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
      toast.success(`Account created! Welcome, ${res.data.user.name}`);
      navigate('/match/demo');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create account'));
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
            <h1 className="font-display font-bold text-xl text-ink">Create your fan account</h1>
            <p className="text-xs text-ink-muted">Predict overs, climb rankings, and chat live</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="text-xs text-danger bg-red-50 border border-red-200 rounded p-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="signup-name" className="block text-xs font-semibold text-ink mb-1">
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
              className="w-full px-3 py-2 rounded-md border border-line text-sm focus:border-pitch focus:outline-none"
              placeholder="Cricket Fan"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-xs font-semibold text-ink mb-1">
              Email address
            </label>
            <input
              id="signup-email"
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
            <label htmlFor="signup-password" className="block text-xs font-semibold text-ink mb-1">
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
                className="w-full px-3 py-2 pr-10 rounded-md border border-line text-sm focus:border-pitch focus:outline-none"
                placeholder="Choose a password"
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
            {loading ? 'Creating account…' : 'Sign up'}
          </button>
        </form>

        <p className="text-xs text-ink-muted text-center">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-pitch hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
