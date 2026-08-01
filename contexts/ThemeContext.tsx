import React, { createContext, useMemo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { DarkTheme, LightTheme, type ThemeColors } from '@/constants/Theme';

interface ThemeContextValue {
  colors: ThemeColors;
  isDark: boolean;
}

export const ThemeContext = createContext<ThemeContextValue>({
  colors: DarkTheme,
  isDark: true,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useAppStore((s) => s.preferences.theme);

  const value = useMemo<ThemeContextValue>(() => ({
    colors: theme === 'dark' ? DarkTheme : LightTheme,
    isDark: theme === 'dark',
  }), [theme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
