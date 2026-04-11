import { useColorScheme } from 'react-native';
import { colors } from './tokens';

export function useThemeColors() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return {
    isDark,
    background: isDark ? colors.dark.background : colors.background,
    surface: isDark ? colors.dark.surface : colors.surface,
    primaryText: isDark ? colors.dark.primaryText : colors.primaryText,
    secondaryText: isDark ? colors.dark.secondaryText : colors.secondaryText,
    accent: colors.accent,
    success: colors.success,
    error: colors.error,
    divider: isDark ? colors.dark.divider : colors.divider,
    placeholder: colors.placeholder,
    tabInactive: colors.tabInactive,
    limitBanner: isDark ? colors.dark.limitBanner : colors.limitBanner,
    disabledButton: colors.disabledButton,
    white: colors.white,
  };
}
