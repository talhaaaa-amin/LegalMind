import { AuthLayout } from '../components/layout/AuthLayout';
import { Button, Input } from '../components/ui/Controls';
import { useState, type FormEvent } from 'react';
import { ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { quickDemoLogin, loginWithEmail } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const destination = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/';

  const signIn = async (action: () => Promise<unknown>) => {
    setError('');
    setIsSubmitting(true);
    try {
      await action();
      navigate(destination, { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void signIn(() => loginWithEmail(email, password));
  };

  return (
    <AuthLayout>
          <p className="text-sm font-semibold text-content-2">Welcome back</p>
          <h2 className="mt-2 font-semibold tracking-tight text-4xl text-content-1">Sign in to your workspace</h2>
          <p className="mt-3 text-sm text-content-3">Sign in with your account or explore a demo workspace.</p>

          <div className="mt-7 space-y-3">
            <Button type="submit" disabled={isSubmitting} onClick={() => void signIn(() => quickDemoLogin('lawyer-1'))} className="w-full rounded-lg border border-line-2 bg-surface-3 px-4 py-3 text-left text-sm font-semibold text-content-2 transition hover:bg-surface-3 disabled:opacity-50">Open demo account 1</Button>
            <Button type="submit" disabled={isSubmitting} onClick={() => void signIn(() => quickDemoLogin('lawyer-2'))} className="w-full rounded-lg border border-line-1 bg-surface-1 px-4 py-3 text-left text-sm font-semibold text-content-3 transition hover:border-line-2 hover:text-content-2 disabled:opacity-50">Open demo account 2</Button>
          </div>

          <div className="my-7 flex items-center gap-3 text-xs text-content-3"><div className="h-px flex-1 bg-surface-2" /> or sign in with email <div className="h-px flex-1 bg-surface-2" /></div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm font-medium text-content-3">Email<div className="relative mt-2"><Mail size={17} className="absolute left-3 top-3 text-content-3" /><Input aria-describedby={error ? "auth-error" : undefined} aria-label="Email" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-line-1 bg-surface-1 py-2.5 pl-10 pr-3 outline-none transition focus:border-line-2 focus:ring-2 focus:ring-accent" placeholder="you@lawfirm.com" /></div></label>
            <label className="block text-sm font-medium text-content-3">Password<div className="relative mt-2"><LockKeyhole size={17} className="absolute left-3 top-3 text-content-3" /><Input aria-describedby={error ? "auth-error" : undefined} aria-label="Password" required type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-line-1 bg-surface-1 py-2.5 pl-10 pr-3 outline-none transition focus:border-line-2 focus:ring-2 focus:ring-accent" placeholder="Enter your password" /></div></label>
            <Button type="button" aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide password" : "Show password"}</Button>
            {error && <p id="auth-error" role="alert" className="text-sm text-danger">{error}</p>}
            <Button variant="primary" type="submit" disabled={isSubmitting} className="flex w-full items-center justify-center gap-2 rounded-lg bg-surface-3 py-3 text-sm font-semibold text-content-1 transition hover:bg-surface-3 disabled:opacity-50">{isSubmitting ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} /></Button>
          </form>
          <p className="mt-7 text-center text-sm text-content-3">New to LegalMind? <Link to="/register" className="font-semibold text-content-2 hover:underline">Create a lawyer account</Link></p>
    </AuthLayout>
  );
}
