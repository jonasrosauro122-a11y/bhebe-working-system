import { useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';

export type Theme = 'light' | 'dark';

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useLocalStorage<Theme>('taskflow.theme', getPreferredTheme());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.style.colorScheme = theme;
  }, [theme]);

  const toggle = () => setTheme((p) => (p === 'dark' ? 'light' : 'dark'));
  return [theme, toggle];
}

function getPreferredTheme(): Theme {
  try {
    const stored = localStorage.getItem('taskflow.theme');
    if (stored === 'light' || stored === 'dark') return stored;
  } catch { /* ignore */ }
  return 'light';
}
