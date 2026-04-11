/**
 * Design tokens derived from STYLING.md.
 * Senior-first: light default, high contrast, large tap targets.
 */

export const colors = {
  background: '#FFFFFF',
  surface: '#F5F5F5',
  primaryText: '#1A1A1A',
  secondaryText: '#555555',
  accent: '#007AFF',
  success: '#34C759',
  error: '#FF3B30',
  divider: '#E0E0E0',
  placeholder: '#AAAAAA',
  tabInactive: '#AAAAAA',
  limitBanner: '#FFF8E1',
  disabledButton: '#AAAAAA',
  white: '#FFFFFF',

  dark: {
    background: '#0D0D0D',
    surface: '#1A1A1A',
    primaryText: '#F5F5F5',
    secondaryText: '#A0A0A0',
    divider: '#2A2A2A',
    limitBanner: '#3D2200',
  },
} as const;

export const fontSizes = {
  navHeader: 24,
  stepNumber: 24,
  questionInput: 22,
  /** Answer card: main step text */
  answerBody: 22,
  /** Answer card: quick summary line (larger for low vision) */
  answerSummary: 24,
  buttonLabel: 18,
  caption: 17,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 32,
  screenEdge: 20,
  section: 32,
  listItem: 16,
  cardPadding: 20,
  iconLabel: 8,
} as const;

export const layout = {
  buttonMinHeight: 56,
  inputMinHeight: 56,
  readAloudHeight: 48,
  cornerInput: 12,
  cornerButton: 14,
  cornerCard: 16,
  borderWidth: 1.5,
  borderFocused: 2,
  minTapTarget: 52,
} as const;
