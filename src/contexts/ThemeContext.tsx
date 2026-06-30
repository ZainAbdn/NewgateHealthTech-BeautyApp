// src/contexts/ThemeContext.tsx — light/dark theme with persisted preference

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { ColorScheme, DARK_COLORS, LIGHT_COLORS, shadows } from '../theme';

const STORAGE_KEY = 'newgate.theme.isDark';

interface ThemeValue {
  c: ColorScheme;
  isDark: boolean;
  toggle: () => void;
  setDark: (v: boolean) => void;
  shadow: ReturnType<typeof shadows>;
}

const ThemeContext = createContext<ThemeValue>({
  c: LIGHT_COLORS,
  isDark: false,
  toggle: () => {},
  setDark: () => {},
  shadow: shadows(false),
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false); // light default

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(v => { if (v != null) setIsDark(v === 'true'); })
      .catch(() => {});
  }, []);

  const persist = useCallback((v: boolean) => {
    AsyncStorage.setItem(STORAGE_KEY, String(v)).catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    setIsDark(prev => { const next = !prev; persist(next); return next; });
  }, [persist]);

  const setDark = useCallback((v: boolean) => { setIsDark(v); persist(v); }, [persist]);

  const value: ThemeValue = {
    c: isDark ? DARK_COLORS : LIGHT_COLORS,
    isDark,
    toggle,
    setDark,
    shadow: shadows(isDark),
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
