import React, { createContext, useContext } from 'react';
import { AppThemeColors, DARK_SLATE_THEME } from './theme';

const ThemeContext = createContext<AppThemeColors>(DARK_SLATE_THEME);

export const ThemeProvider: React.FC<{
  theme: AppThemeColors;
  children: React.ReactNode;
}> = ({ theme, children }) => (
  <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
);

export function useTheme(): AppThemeColors {
  return useContext(ThemeContext);
}
