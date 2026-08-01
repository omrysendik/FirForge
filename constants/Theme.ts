export interface ThemeColors {
  primary: string;
  background: string;
  surface: string;
  surfaceLight: string;
  accent: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  success: string;
  border: string;
  cardBorder: string;
}

export const DarkTheme: ThemeColors = {
  primary: '#E8FF47',
  background: '#0D0D0D',
  surface: '#1A1A1A',
  surfaceLight: '#242424',
  accent: '#FF4757',
  text: '#FFFFFF',
  textSecondary: '#888888',
  textTertiary: '#555555',
  success: '#2ED573',
  border: '#2A2A2A',
  cardBorder: '#333333',
};

export const LightTheme: ThemeColors = {
  primary: '#4A7C10',
  background: '#F5F5F7',
  surface: '#FFFFFF',
  surfaceLight: '#F0F0F2',
  accent: '#FF4757',
  text: '#1A1A1A',
  textSecondary: '#6B6B6B',
  textTertiary: '#9A9A9A',
  success: '#2ED573',
  border: '#E2E2E4',
  cardBorder: '#D8D8DA',
};
