import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AveloraLogo } from '@/components/brand/AveloraLogo';
import { useAuth } from '@/context/AuthContext';

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const goal = searchParams.get('goal');

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(email, password, fullName);
        if (goal === 'resume' || goal === 'portfolio' || goal === 'both') {
          navigate(`/questionnaire?goal=${goal}`);
        } else {
          navigate('/dashboard');
        }
      } else {
        await login(email, password);
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-ivory-50 px-4 py-12 dark:bg-navy-950">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Link to="/">
            <AveloraLogo size="lg" showTagline />
          </Link>
        </div>

        <div className="avelora-card p-7">
          <div className="flex rounded-xl border border-beige-200 bg-ivory-100 p-1 dark:border-navy-700 dark:bg-navy-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-navy-900 shadow-sm dark:bg-navy-900 dark:text-ivory-50'
                  : 'text-charcoal-600 dark:text-beige-300'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white text-navy-900 shadow-sm dark:bg-navy-900 dark:text-ivory-50'
                  : 'text-charcoal-600 dark:text-beige-300'
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="mt-6 font-display text-xl font-bold">
            {mode === 'login' ? 'Welcome back to Avelora' : 'Create your Avelora account'}
          </h1>
          <p className="mt-1 text-xs text-charcoal-600 dark:text-beige-200/80">
            {mode === 'login'
              ? 'Sign in to access your resumes, portfolios, and career tools.'
              : 'Build your professional identity from one unified profile.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-fullname" className="block text-xs font-medium">
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Ananya Rao"
                  className="avelora-input mt-1.5"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="avelora-input mt-1.5"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="avelora-input mt-1.5"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="avelora-btn-primary w-full py-2.5"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
