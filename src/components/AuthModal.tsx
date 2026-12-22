import React, { useState } from 'react';
import { X, Eye, EyeOff, Mail, Lock, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SmartImage } from './SmartMedia';

type AuthMode = 'signin' | 'signup' | 'reset';

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    settings,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
  } = useApp();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  if (!authModalOpen) return null;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg('');
    setInfoMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);

    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        setPassword('');
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setErrorMsg('Password must be at least 6 characters.');
          return;
        }
        await signUpWithEmail(name, email, password);
        setPassword('');
      } else {
        await resetPassword(email);
        setInfoMsg('Password reset link sent. Check your Gmail inbox or spam folder.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Account sign in"
    >
      <div
        className="w-full max-w-md rounded-lg border border-line-strong bg-panel text-ink shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div className="flex items-center gap-2.5">
            {settings.logoUrl && (
              <div
                className={`h-7 flex items-center shrink-0 ${
                  settings.logoBox ? 'bg-white rounded px-1.5 py-0.5' : ''
                }`}
              >
                <SmartImage
                  src={settings.logoUrl}
                  alt={settings.storeName || 'Store logo'}
                  className={`${settings.logoBox ? 'h-5' : 'h-7'} w-auto object-contain`}
                />
              </div>
            )}
            <h2 className="font-display text-lg font-semibold text-ink">
              {mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : 'Reset Password'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="h-8 w-8 inline-flex items-center justify-center rounded text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {mode !== 'reset' && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-input border border-line">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-hover-tint text-ink border border-line'
                    : 'text-ink-muted hover:text-ink border border-transparent'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`py-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-hover-tint text-ink border border-line'
                    : 'text-ink-muted hover:text-ink border border-transparent'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Continue with Google */}
          {mode !== 'reset' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogle()}
                className="w-full h-11 px-4 rounded-md bg-white border border-line-strong text-[#111827] text-sm font-medium flex items-center justify-center gap-2.5 hover:bg-gray-100 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="flex items-center gap-3 text-xs text-ink-subtle">
                <span className="h-px flex-1 bg-[var(--theme-border-strong)]" />
                <span>or with email</span>
                <span className="h-px flex-1 bg-[var(--theme-border-strong)]" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs text-ink-muted mb-1.5">Full Name</label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    maxLength={80}
                    className="w-full h-10 pl-9 pr-3 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs text-ink-muted mb-1.5">Email / Gmail</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  autoComplete="email"
                  className="w-full h-10 pl-9 pr-3 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs text-ink-muted">Password</label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs text-accent hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full h-10 pl-9 pr-10 text-sm bg-input border border-line-strong rounded-md text-ink placeholder:text-ink-subtle focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-[var(--status-rose)] leading-relaxed">{errorMsg}</p>
            )}
            {infoMsg && (
              <p className="text-xs text-[var(--status-emerald)] leading-relaxed">{infoMsg}</p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-md text-sm font-semibold bg-accent-bg text-on-accent disabled:opacity-50 transition-colors hover:bg-accent-hover cursor-pointer"
            >
              {busy
                ? 'Please wait...'
                : mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="w-full text-center text-xs text-ink-muted hover:text-ink cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
