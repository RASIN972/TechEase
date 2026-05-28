import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  Switch,
  Pressable,
  ScrollView,
  Linking,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing, layout } from '@/theme/tokens';
import { useQuotaStore } from '@/stores/quota-store';
import { useHistoryStore } from '@/stores/history-store';
import {
  requestNotificationPermission,
  scheduleDailyTip,
  cancelDailyTip,
} from '@/services/notification-service';
import { useSettingsStore } from '@/stores/settings-store';
import {
  fetchProSubscriptionProducts,
  openSubscriptionManagement,
  purchaseProSubscription,
  redeemOfferCode,
  restoreProSubscription,
  userFacingIapError,
} from '@/services/subscription-service';
import {
  PRO_MARKETING_PRICE_MONTHLY,
  PRO_SUBSCRIPTION_TITLE,
  PRO_SUBSCRIPTION_LENGTH_LABEL,
  PRO_SUBSCRIPTION_INCLUDES_EACH_PERIOD,
  PRO_SUBSCRIPTION_CANCEL_HINT,
  subscribePrimaryButtonLabel,
  formatDisplayPriceWithMonthlyPeriod,
} from '@/constants/subscription';
import { capture } from '@/services/analytics-service';

export default function SettingsScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const isPro = useQuotaStore((s) => s.isPro);
  const clearHistory = useHistoryStore((s) => s.clear);
  const tipsEnabled = useSettingsStore((s) => s.dailyTipsEnabled);
  const setDailyTipsEnabled = useSettingsStore((s) => s.setDailyTipsEnabled);
  const [priceLabel, setPriceLabel] = useState<string | null>(null);
  const [iapBusy, setIapBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const products = await fetchProSubscriptionProducts();
        if (cancelled || products.length === 0) return;
        const first = products[0];
        if (first && 'displayPrice' in first && first.displayPrice) {
          setPriceLabel(first.displayPrice);
        }
      } catch {
        // Store unavailable (simulator, Expo Go, or product not configured).
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleTips = useCallback(async (value: boolean) => {
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          'Notifications Disabled',
          'Please enable notifications in your device Settings to receive daily tips.',
        );
        capture('daily_tips_toggled', { enabled: false, permission_granted: false });
        return;
      }
      await scheduleDailyTip({ reset: true });
      setDailyTipsEnabled(true);
      capture('daily_tips_toggled', { enabled: true, permission_granted: true });
    } else {
      await cancelDailyTip();
      setDailyTipsEnabled(false);
      capture('daily_tips_toggled', { enabled: false, permission_granted: null });
    }
  }, [setDailyTipsEnabled]);

  const handleClearHistory = useCallback(() => {
    Alert.alert(
      'Clear all history?',
      'This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            clearHistory();
            capture('history_cleared');
          },
        },
      ],
    );
  }, [clearHistory]);

  const handleSubscribe = useCallback(async () => {
    setIapBusy(true);
    capture('subscription_purchase_started', { source: 'settings' });
    try {
      await purchaseProSubscription();
    } catch (e) {
      const msg = userFacingIapError(e);
      if (msg) Alert.alert('Purchase failed', msg);
    } finally {
      setIapBusy(false);
    }
  }, []);

  const handleRestore = useCallback(async () => {
    setIapBusy(true);
    try {
      await restoreProSubscription();
    } catch (e) {
      const msg = userFacingIapError(e);
      if (msg) Alert.alert('Restore failed', msg);
    } finally {
      setIapBusy(false);
    }
  }, []);

  const handleRedeemCode = useCallback(async () => {
    setIapBusy(true);
    capture('offer_code_redemption_started', { source: 'settings' });
    try {
      const granted = await redeemOfferCode();
      if (granted) {
        Alert.alert(
          'Pro unlocked',
          'Your promo code was applied. Enjoy TechEase Pro!',
        );
      }
    } catch (e) {
      const msg = userFacingIapError(e);
      if (msg) Alert.alert('Could not redeem code', msg);
    } finally {
      setIapBusy(false);
    }
  }, []);

  const handleManageSubscription = useCallback(async () => {
    try {
      await openSubscriptionManagement();
    } catch (e) {
      const msg = userFacingIapError(e);
      if (msg) Alert.alert('Could not open subscriptions', msg);
    }
  }, []);

  const subscribeLabel = subscribePrimaryButtonLabel(priceLabel);

  const disclosurePriceLine =
    priceLabel != null && priceLabel.trim().length > 0
      ? formatDisplayPriceWithMonthlyPeriod(priceLabel.trim())
      : PRO_MARKETING_PRICE_MONTHLY;

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: c.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
    >
      <Text style={[styles.sectionHeader, { color: c.secondaryText }]}>
        SUBSCRIPTION
      </Text>
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <View style={styles.row}>
          <View style={styles.rowLabel}>
            <Ionicons name="star" size={22} color={c.accent} />
            <Text style={[styles.rowText, { color: c.primaryText }]}>
              TechEase Pro
            </Text>
          </View>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: isPro ? c.surface : c.divider },
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                { color: isPro ? c.accent : c.secondaryText },
              ]}
            >
              {isPro ? 'Active' : 'Free'}
            </Text>
          </View>
        </View>

        <Text style={[styles.footnote, { color: c.secondaryText }]}>
          Pro includes up to 20 questions per day and 90-day history. Billed
          through your Apple ID. {PRO_SUBSCRIPTION_CANCEL_HINT}
        </Text>

        {isPro ? (
          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              { borderColor: c.accent, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={handleManageSubscription}
            disabled={iapBusy}
            accessibilityRole="button"
            accessibilityLabel="Manage subscription"
          >
            <Text style={[styles.secondaryButtonText, { color: c.accent }]}>
              Manage subscription
            </Text>
          </Pressable>
        ) : (
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={handleSubscribe}
            disabled={iapBusy}
            accessibilityRole="button"
            accessibilityLabel={subscribeLabel}
          >
            {iapBusy ? (
              <ActivityIndicator color={c.white} />
            ) : (
              <Text
                style={[styles.primaryButtonText, { color: c.white }]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {subscribeLabel}
              </Text>
            )}
          </Pressable>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.linkRow,
            { opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={handleRestore}
          disabled={iapBusy}
          accessibilityRole="button"
          accessibilityLabel="Restore purchases"
        >
          <Text style={[styles.linkText, { color: c.accent }]}>
            Restore purchases
          </Text>
        </Pressable>

        {!isPro && (
          <Pressable
            style={({ pressed }) => [
              styles.linkRow,
              { opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={handleRedeemCode}
            disabled={iapBusy}
            accessibilityRole="button"
            accessibilityLabel="Redeem promo code"
          >
            <Text style={[styles.linkText, { color: c.accent }]}>
              Have a promo code?
            </Text>
          </Pressable>
        )}

        {!isPro && (
          <Text style={[styles.legalDisclosure, { color: c.secondaryText }]}>
            <Text style={{ fontWeight: '600', color: c.primaryText }}>
              {PRO_SUBSCRIPTION_TITLE} (auto-renewing subscription).{' '}
            </Text>
            Length: {PRO_SUBSCRIPTION_LENGTH_LABEL}. Price:{' '}
            {disclosurePriceLine} (Apple shows your localized price before
            purchase). During each period: {PRO_SUBSCRIPTION_INCLUDES_EACH_PERIOD}{' '}
            {PRO_SUBSCRIPTION_CANCEL_HINT}{' '}
            <Text
              style={{ color: c.accent }}
              onPress={() => Linking.openURL('https://tech-ease.vercel.app/privacy')}
              accessibilityRole="link"
            >
              Privacy Policy
            </Text>
            {'  ·  '}
            <Text
              style={{ color: c.accent }}
              onPress={() => Linking.openURL('https://tech-ease.vercel.app/terms')}
              accessibilityRole="link"
            >
              Terms of Use (EULA)
            </Text>
          </Text>
        )}
      </View>

      <Text style={[styles.sectionHeader, { color: c.secondaryText }]}>
        DAILY TIPS
      </Text>
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <View style={styles.row}>
          <View style={styles.rowLabel}>
            <Ionicons name="notifications-outline" size={22} color={c.accent} />
            <Text style={[styles.rowText, { color: c.primaryText }]}>
              Daily iPhone Tip
            </Text>
          </View>
          <Switch
            value={tipsEnabled}
            onValueChange={handleToggleTips}
            trackColor={{ true: c.accent, false: c.divider }}
            accessibilityLabel="Toggle daily tips"
          />
        </View>
        <Text style={[styles.footnote, { color: c.secondaryText }]}>
          One short, useful tip each morning at 10:00 AM.
        </Text>
      </View>

      <Text style={[styles.sectionHeader, { color: c.secondaryText }]}>
        DATA
      </Text>
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <Pressable
          style={styles.destructiveRow}
          onPress={handleClearHistory}
          accessibilityRole="button"
          accessibilityLabel="Clear all history"
        >
          <Ionicons name="trash-outline" size={22} color={c.error} />
          <Text style={[styles.rowText, { color: c.error }]}>
            Clear All History
          </Text>
        </Pressable>
      </View>

      <Text style={[styles.sectionHeader, { color: c.secondaryText }]}>
        LEGAL
      </Text>
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <Pressable
          style={styles.row}
          onPress={() => Linking.openURL('https://tech-ease.vercel.app/privacy')}
          accessibilityRole="link"
        >
          <Text style={[styles.rowText, { color: c.accent }]}>
            Privacy Policy
          </Text>
          <Ionicons name="open-outline" size={18} color={c.accent} />
        </Pressable>
        <View style={[styles.separator, { backgroundColor: c.divider }]} />
        <Pressable
          style={styles.row}
          onPress={() => Linking.openURL('https://tech-ease.vercel.app/terms')}
          accessibilityRole="link"
        >
          <Text style={[styles.rowText, { color: c.accent }]}>
            Terms of Service
          </Text>
          <Ionicons name="open-outline" size={18} color={c.accent} />
        </Pressable>
      </View>

      <Pressable
        onLongPress={() => {
          const setPro = useQuotaStore.getState().setPro;
          const current = useQuotaStore.getState().isPro;
          setPro(!current);
          Alert.alert('Debug', `Pro mode ${!current ? 'ON' : 'OFF'} (screenshot only)`);
        }}
        accessibilityLabel="App version"
      >
        <Text style={[styles.version, { color: c.secondaryText }]}>
          TechEase v1.0.3
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: {
    padding: spacing.screenEdge,
    gap: spacing.base,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginTop: spacing.listItem,
  },
  card: {
    borderRadius: layout.cornerCard,
    padding: spacing.cardPadding,
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: layout.minTapTarget,
  },
  rowLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.iconLabel,
  },
  rowText: {
    fontSize: fontSizes.answerBody,
    fontWeight: '500',
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: layout.cornerInput,
  },
  statusPillText: {
    fontSize: fontSizes.caption,
    fontWeight: '600',
  },
  footnote: {
    fontSize: fontSizes.caption,
    lineHeight: fontSizes.caption * 1.4,
  },
  primaryButton: {
    minHeight: layout.buttonMinHeight,
    borderRadius: layout.cornerButton,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  primaryButtonText: {
    fontSize: fontSizes.buttonLabel,
    fontWeight: '600',
    textAlign: 'center',
  },
  secondaryButton: {
    minHeight: layout.buttonMinHeight,
    borderRadius: layout.cornerButton,
    borderWidth: layout.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: fontSizes.buttonLabel,
    fontWeight: '600',
  },
  linkRow: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
    minHeight: layout.minTapTarget,
    justifyContent: 'center',
  },
  linkText: {
    fontSize: fontSizes.answerBody,
    fontWeight: '600',
  },
  destructiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.iconLabel,
    minHeight: layout.minTapTarget,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  legalDisclosure: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  version: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: spacing.section,
  },
});
