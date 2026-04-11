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
} from '@/services/notification-service';
import {
  fetchProSubscriptionProducts,
  openSubscriptionManagement,
  purchaseProSubscription,
  restoreProSubscription,
  userFacingIapError,
} from '@/services/subscription-service';

export default function SettingsScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const isPro = useQuotaStore((s) => s.isPro);
  const clearHistory = useHistoryStore((s) => s.clear);
  const [tipsEnabled, setTipsEnabled] = useState(false);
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
        return;
      }
      await scheduleDailyTip();
    }
    setTipsEnabled(value);
  }, []);

  const handleClearHistory = useCallback(() => {
    Alert.alert(
      'Clear all history?',
      'This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: clearHistory,
        },
      ],
    );
  }, [clearHistory]);

  const handleSubscribe = useCallback(async () => {
    setIapBusy(true);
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

  const handleManageSubscription = useCallback(async () => {
    try {
      await openSubscriptionManagement();
    } catch (e) {
      const msg = userFacingIapError(e);
      if (msg) Alert.alert('Could not open subscriptions', msg);
    }
  }, []);

  const subscribeLabel = priceLabel
    ? `Subscribe — ${priceLabel}`
    : 'Subscribe to Pro';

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
          through your Apple ID. Cancel anytime in Settings → Apple ID →
          Subscriptions.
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
              <Text style={[styles.primaryButtonText, { color: c.white }]}>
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
          <Text style={[styles.legalDisclosure, { color: c.secondaryText }]}>
            TechEase Pro — $4.99/month (or local equivalent). Auto-renews
            monthly unless cancelled at least 24 hours before the end of the
            current period. Manage or cancel in your Apple ID subscription
            settings.{' '}
            <Text
              style={{ color: c.accent }}
              onPress={() => Linking.openURL('https://rasin972.github.io/techease-legal/privacy-policy')}
              accessibilityRole="link"
            >
              Privacy Policy
            </Text>
            {'  ·  '}
            <Text
              style={{ color: c.accent }}
              onPress={() => Linking.openURL('https://rasin972.github.io/techease-legal/terms-of-service')}
              accessibilityRole="link"
            >
              Terms of Use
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
          onPress={() => Linking.openURL('https://rasin972.github.io/techease-legal/privacy-policy')}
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
          onPress={() => Linking.openURL('https://rasin972.github.io/techease-legal/terms-of-service')}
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
          TechEase v1.0.0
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
