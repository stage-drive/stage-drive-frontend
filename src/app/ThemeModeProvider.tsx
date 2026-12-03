import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ConfigProvider } from 'antd';
import { getAntdTheme, layoutChrome, type ThemeMode } from '@/styles/antdTheme';

const STORAGE_KEY = 'theme-mode';

interface ThemeModeContextValue {
  mode: ThemeMode;
  setDarkTheme: (dark: boolean) => void;
}

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);

const readThemeMode = (): ThemeMode => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

const applyDocumentTheme = (mode: ThemeMode) => {
  if (typeof document === 'undefined') return;
  const chrome = layoutChrome(mode);
  document.documentElement.style.colorScheme = mode;
  document.documentElement.dataset.theme = mode;
  document.body.style.margin = '0';
  document.body.style.minHeight = '100vh';
  document.body.style.background = chrome.bodyBg;
};

export const ThemeModeProvider = ({ children }: { children: ReactNode }) => {
  const [mode, setMode] = useState<ThemeMode>(readThemeMode);

  applyDocumentTheme(mode);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Theme still applies for this visit when storage is blocked.
    }
  }, [mode]);

  const value = useMemo<ThemeModeContextValue>(
    () => ({
      mode,
      setDarkTheme: (dark) => setMode(dark ? 'dark' : 'light'),
    }),
    [mode],
  );

  const themeConfig = useMemo(() => getAntdTheme(mode), [mode]);

  return (
    <ThemeModeContext.Provider value={value}>
      <ConfigProvider theme={themeConfig}>{children}</ConfigProvider>
    </ThemeModeContext.Provider>
  );
};

export const useThemeMode = (): ThemeModeContextValue => {
  const context = useContext(ThemeModeContext);
  return context ?? { mode: 'light', setDarkTheme: () => {} };
};
