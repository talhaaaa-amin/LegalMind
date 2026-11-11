import type { ReactNode } from 'react';
import { Gavel } from 'lucide-react';
import { useTheme } from '../../context/ThemeProvider';
import { Select } from '../ui/Controls';

export function AuthLayout({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useTheme();
  return <main className="auth-layout">
    <section className="auth-brand"><div className="brand"><Gavel size={26} />LegalMind</div>
      <div><p className="text-content-3">Counsel workspace</p><h1>Your matters.<br />Your evidence.<br />Your workspace.</h1><p className="max-w-sm mt-6 text-content-3 leading-7">Review your case documents and trace answers to their sources.</p></div>
      <p className="text-sm text-content-4">Legal document intelligence</p>
    </section>
    <section className="auth-form"><label className="auth-theme"><span className="sr-only">Theme</span><Select aria-label="Theme" value={theme} onChange={e => setTheme(e.target.value as typeof theme)}><option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option></Select></label>
      <div className="ui-card auth-card"><div className="brand mb-6 lg:hidden"><Gavel size={22} />LegalMind</div>{children}</div>
    </section>
  </main>;
}
