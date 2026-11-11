import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';

type Theme = 'light' | 'dark' | 'system';
interface ThemeValue { theme: Theme; setTheme: (theme: Theme) => void }
const ThemeContext = createContext<ThemeValue | undefined>(undefined);
const storageKey = 'legalmind.theme';

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored === 'light' || stored === 'system') return stored;
  } catch { /* Browser storage can be unavailable. */ }
  return 'dark';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readTheme);
  useLayoutEffect(() => {
    const light = matchMedia('(prefers-color-scheme: light)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      document.documentElement.dataset.theme = theme === 'system' ? (light.matches ? 'light' : 'dark') : theme;
      document.documentElement.dataset.reducedMotion = String(reduced.matches);
    };
    apply();
    try { localStorage.setItem(storageKey, theme); } catch { /* Preference still applies in this tab. */ }
    light.addEventListener('change', apply);
    reduced.addEventListener('change', apply);
    return () => {
      light.removeEventListener('change', apply);
      reduced.removeEventListener('change', apply);
    };
  }, [theme]);
  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme requires ThemeProvider.');
  return value;
}
