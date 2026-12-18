import { useState, useEffect } from 'react';
import { ArrowLeft, Mail, Lock, User as UserIcon } from 'lucide-react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuth: (user: { id: string; email: string; displayName: string }) => void;
  initialMode?: 'login' | 'signup';
}

export function AuthModal({
  isOpen,
  onClose,
  onAuth,
  initialMode = 'login',
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const firebaseUser = cred.user;
        onAuth({
          id: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'User',
        });
      } else {
        if (!displayName) {
          setError('Display name is required.');
          setLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setLoading(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const firebaseUser = cred.user;
        await updateProfile(firebaseUser, { displayName });
        onAuth({
          id: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName ?? displayName,
        });
      }
    } catch (err: any) {
      let message = 'Something went wrong. Please try again.';
      if (err.code === 'auth/user-not-found') {
        message = 'No account found with this email.';
      } else if (err.code === 'auth/wrong-password') {
        message = 'Incorrect password.';
      } else if (err.code === 'auth/email-already-in-use') {
        message = 'An account with this email already exists.';
      } else if (err.code === 'auth/invalid-email') {
        message = 'Invalid email address.';
      } else if (err.code === 'auth/weak-password') {
        message = 'Password should be at least 6 characters.';
      } else if (err.code === 'auth/too-many-requests') {
        message = 'Too many failed attempts. Please try again later.';
      } else if (err.code === 'auth/network-request-failed') {
        message = 'Network error. Please check your connection.';
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#021849]/60 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Modal */}
      <div
        className="relative w-full max-w-md mx-auto p-6 sm:p-8 rounded-3xl bg-[#F4F7FB] border border-[#D6E0EE] shadow-2xl"
      >
        {/* Close / Back */}
        <div className="flex justify-between items-start mb-6">
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#4A5D7A] hover:bg-[#EAF0F8] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#021849]"
            aria-label="Close"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="text-xs font-mono-tech text-[#4A5D7A] uppercase tracking-widest">
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </span>
        </div>

        <h2 id="auth-modal-title" className="mb-6 font-display text-2xl font-bold tracking-tight text-[#021849] text-center">
          {mode === 'login' ? 'Welcome back' : 'Join eazzzyconnect'}
        </h2>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-100 text-[12px] text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-medium text-[#4A5D7A]">
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4A5D7A]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-4 py-3 pl-10 text-sm text-[#021849] outline-none focus:border-[#021849] focus-visible:ring-2 focus-visible:ring-[#021849] disabled:opacity-60"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-[#4A5D7A]">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4A5D7A]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-4 py-3 pl-10 text-sm text-[#021849] outline-none focus:border-[#021849] focus-visible:ring-2 focus-visible:ring-[#021849] disabled:opacity-60"
                disabled={loading}
              />
            </div>
          </div>

          {mode === 'signup' && (
            <>
              <div>
                <label className="mb-2 block text-xs font-medium text-[#4A5D7A]">
                  Display name
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4A5D7A]" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Kwame Mensah"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-4 py-3 pl-10 text-sm text-[#021849] outline-none focus:border-[#021849] focus-visible:ring-2 focus-visible:ring-[#021849] disabled:opacity-60"
                    disabled={loading}
                  />
                </div>
              </div>
              <div>
                <label className="mb-2 block text-xs font-medium text-[#4A5D7A]">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4A5D7A]" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#CBD7E8] bg-[#F4F7FB] px-4 py-3 pl-10 text-sm text-[#021849] outline-none focus:border-[#021849] focus-visible:ring-2 focus-visible:ring-[#021849] disabled:opacity-60"
                    disabled={loading}
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full rounded-xl px-4 py-3 text-sm font-medium transition disabled:opacity-60 disabled:cursor-not-allowed ${
              loading
                ? 'bg-[#CBD7E8] text-[#021849]'
                : 'bg-[#021849] text-[#F4F7FB] hover:bg-[#072466]'
            }`}
          >
            {loading ? 'Signing in...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#D6E0EE] text-center">
          <p className="text-xs text-[#4A5D7A]">
            Don't have an account?{' '}
            <button
              type="button"
              onClick={() => setMode('signup')}
              className="font-semibold text-[#021849] hover:text-[#00E58B] cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Sign up
            </button>
          </p>
          <p className="mt-2 text-xs text-[#4A5D7A]">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => setMode('login')}
              className="font-semibold text-[#021849] hover:text-[#00E58B] cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Sign in
            </button>
          </p>
        </div>

        <p className="mt-4 text-[10px] text-[#4A5D7A] text-center uppercase tracking-widest">
          Powered by Firebase Authentication
        </p>
      </div>
    </div>
  );
}
