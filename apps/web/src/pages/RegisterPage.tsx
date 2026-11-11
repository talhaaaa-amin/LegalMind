import { AuthLayout } from '../components/layout/AuthLayout';
import { Button, Input } from '../components/ui/Controls';
import { useState, type FormEvent } from 'react';
import { ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { registerLawyer } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    void registerLawyer(form.name, form.email, form.password)
      .then(() => navigate('/', { replace: true }))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to create account.'))
      .finally(() => setIsSubmitting(false));
  };

  return (
    <AuthLayout>
          <p className="text-sm font-semibold text-content-2">Get started</p>
          <h1 className="mt-2 font-semibold tracking-tight text-4xl text-content-1">Create your workspace</h1>
          <p className="mt-3 text-sm text-content-3">Set up a private workspace for your legal matters.</p>
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <label className="block text-sm font-medium text-content-3">Name<div className="relative mt-2"><UserRound size={17} className="absolute left-3 top-3 text-content-3" /><Input aria-describedby={error ? "auth-error" : undefined} aria-label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-lg border border-line-1 py-2.5 pl-10 pr-3 outline-none focus:border-line-2 focus:ring-2 focus:ring-accent" placeholder="Your full name" /></div></label>
            <label className="block text-sm font-medium text-content-3">Email<div className="relative mt-2"><Mail size={17} className="absolute left-3 top-3 text-content-3" /><Input aria-describedby={error ? "auth-error" : undefined} aria-label="Email" required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="w-full rounded-lg border border-line-1 py-2.5 pl-10 pr-3 outline-none focus:border-line-2 focus:ring-2 focus:ring-accent" placeholder="you@lawfirm.com" /></div></label>
            <label className="block text-sm font-medium text-content-3">Password<div className="relative mt-2"><LockKeyhole size={17} className="absolute left-3 top-3 text-content-3" /><Input aria-describedby={error ? "auth-error" : undefined} aria-label="Password" required type={showPassword ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="w-full rounded-lg border border-line-1 py-2.5 pl-10 pr-3 outline-none focus:border-line-2 focus:ring-2 focus:ring-accent" placeholder="Create a password" /></div></label>
            <Button type="button" aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide password" : "Show password"}</Button>
            {error && <p id="auth-error" role="alert" className="text-sm text-danger">{error}</p>}
            <Button variant="primary" type="submit" disabled={isSubmitting} className="flex w-full items-center justify-center gap-2 rounded-lg bg-surface-3 py-3 text-sm font-semibold text-content-1 transition hover:bg-surface-3 disabled:opacity-50">{isSubmitting ? 'Creating account…' : 'Create account'} <ArrowRight size={16} /></Button>
          </form>
          <p className="mt-6 text-center text-sm text-content-3">Already have an account? <Link to="/login" className="font-semibold text-content-2 hover:underline">Sign in</Link></p>
    </AuthLayout>
  );
}
