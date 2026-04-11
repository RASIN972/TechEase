import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing, layout } from '@/theme/tokens';
import { FREE_DAILY_LIMIT, PRO_DAILY_LIMIT } from '@/stores/quota-store';

interface Props {
  /** Free users see an upgrade link; Pro users hit a higher daily cap only. */
  variant?: 'free' | 'pro';
  onUpgrade?: () => void;
}

export default function LimitBanner({
  variant = 'free',
  onUpgrade,
}: Props) {
  const c = useThemeColors();
  const isPro = variant === 'pro';

  return (
    <View
      style={[styles.container, { backgroundColor: c.limitBanner }]}
      accessibilityLabel={
        isPro
          ? `Daily limit reached. You used ${PRO_DAILY_LIMIT} questions today.`
          : 'Daily limit reached. Upgrade for more questions.'
      }
      accessibilityRole="alert"
    >
      <Text style={[styles.text, { color: c.primaryText }]}>
        {isPro
          ? `You've reached today's limit (${PRO_DAILY_LIMIT} questions). Try again tomorrow.`
          : `You've used your ${FREE_DAILY_LIMIT} free questions today. `}
      </Text>
      {!isPro && onUpgrade != null ? (
        <Pressable
          onPress={onUpgrade}
          accessibilityRole="link"
          accessibilityLabel="Upgrade to Pro"
        >
          <Text style={[styles.link, { color: c.accent }]}>
            Upgrade to Pro.
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.cardPadding,
    borderRadius: layout.cornerInput,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  text: {
    fontSize: fontSizes.caption,
  },
  link: {
    fontSize: fontSizes.caption,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
