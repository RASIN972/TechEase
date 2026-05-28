import React, { useState, useCallback, useEffect } from 'react';
import {
  Modal,
  Text,
  View,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  Keyboard,
  Alert,
  Linking,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing, layout } from '@/theme/tokens';
import {
  PRO_MARKETING_PRICE_MONTHLY,
  PRO_SUBSCRIPTION_TITLE,
  PRO_SUBSCRIPTION_LENGTH_LABEL,
  PRO_SUBSCRIPTION_INCLUDES_EACH_PERIOD,
  PRO_SUBSCRIPTION_CANCEL_HINT,
  subscribePrimaryButtonLabel,
  formatDisplayPriceWithMonthlyPeriod,
} from '@/constants/subscription';
import {
  purchaseProSubscription,
  userFacingIapError,
  fetchProSubscriptionProducts,
} from '@/services/subscription-service';
import { capture } from '@/services/analytics-service';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Called after a successful purchase (entitlement updated). */
  onSubscribeSuccess?: () => void;
}

export default function UpgradeModal({
  visible,
  onClose,
  onSubscribeSuccess,
}: Props) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  const [storeDisplayPrice, setStoreDisplayPrice] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    void (async () => {
      try {
        const products = await fetchProSubscriptionProducts();
        if (cancelled || products.length === 0) return;
        const first = products[0];
        if (
          first &&
          'displayPrice' in first &&
          typeof first.displayPrice === 'string' &&
          first.displayPrice.trim().length > 0
        ) {
          setStoreDisplayPrice(first.displayPrice.trim());
        }
      } catch {
        // Fallback: subscribePrimaryButtonLabel(null) uses PRO_MARKETING_PRICE_MONTHLY
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const subscribeCtaLabel = subscribePrimaryButtonLabel(storeDisplayPrice);
  const disclosureFormattedPrice =
    storeDisplayPrice != null && storeDisplayPrice.trim().length > 0
      ? formatDisplayPriceWithMonthlyPeriod(storeDisplayPrice.trim())
      : PRO_MARKETING_PRICE_MONTHLY;

  const handleSubscribe = useCallback(async () => {
    Keyboard.dismiss();
    setBusy(true);
    capture('subscription_purchase_started', { source: 'upgrade_modal' });
    try {
      await purchaseProSubscription();
      onSubscribeSuccess?.();
      onClose();
    } catch (e) {
      const msg = userFacingIapError(e);
      if (msg) {
        Alert.alert('Purchase could not complete', msg);
      }
    } finally {
      setBusy(false);
    }
  }, [onClose, onSubscribeSuccess]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      accessibilityViewIsModal
    >
      <Pressable
        style={[styles.backdrop, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
        onPress={busy ? undefined : () => { capture('upgrade_modal_dismissed'); onClose(); }}
        accessibilityLabel="Dismiss"
      >
        <Pressable
          style={[styles.card, { backgroundColor: c.surface }]}
          onPress={(e) => e.stopPropagation()}
          accessibilityRole="none"
        >
          <ScrollView
            style={{ maxHeight: Math.min(windowHeight * 0.72, 560) }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text
              style={[styles.title, { color: c.primaryText }]}
              accessibilityRole="header"
            >
              {"You've used today's free questions"}
            </Text>

            <View style={styles.priceHeroBlock} accessibilityRole="text">
              <Text
                style={[styles.priceHero, { color: c.accent }]}
                accessibilityLabel={`Price ${disclosureFormattedPrice}`}
              >
                {disclosureFormattedPrice}
              </Text>
              <Text style={[styles.priceHeroSubline, { color: c.secondaryText }]}>
                {PRO_SUBSCRIPTION_TITLE} · billed monthly through Apple
              </Text>
            </View>

            <View
              style={[
                styles.disclosureBlock,
                { borderColor: c.divider, backgroundColor: c.background },
              ]}
            >
              <Text
                style={[styles.disclosureHeading, { color: c.primaryText }]}
              >
                {PRO_SUBSCRIPTION_TITLE}
              </Text>
              <Text style={[styles.disclosureLine, { color: c.secondaryText }]}>
                <Text style={{ fontWeight: '600', color: c.primaryText }}>
                  Auto-renewing subscription:{' '}
                </Text>
                {PRO_SUBSCRIPTION_TITLE}. Billed through your Apple ID.
              </Text>
              <Text style={[styles.disclosureLine, { color: c.secondaryText }]}>
                <Text style={{ fontWeight: '600', color: c.primaryText }}>
                  Length:{' '}
                </Text>
                {PRO_SUBSCRIPTION_LENGTH_LABEL}. {PRO_SUBSCRIPTION_CANCEL_HINT}
              </Text>
              <Text style={[styles.disclosureLine, { color: c.secondaryText }]}>
                <Text style={{ fontWeight: '600', color: c.primaryText }}>
                  Price:{' '}
                </Text>
                {disclosureFormattedPrice}. Apple may show your localized price
                on the payment sheet before you confirm.
              </Text>
              <Text style={[styles.disclosureLine, { color: c.secondaryText }]}>
                <Text style={{ fontWeight: '600', color: c.primaryText }}>
                  During each subscription period:{' '}
                </Text>
                {PRO_SUBSCRIPTION_INCLUDES_EACH_PERIOD}
              </Text>
            </View>

            <Text style={[styles.body, { color: c.secondaryText }]}>
              Free tier includes 2 questions per day. Upgrade for Pro benefits
              above.
            </Text>
          </ScrollView>

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: busy ? c.disabledButton : c.accent,
                opacity: pressed && !busy ? 0.9 : 1,
              },
            ]}
            onPress={handleSubscribe}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={`${PRO_SUBSCRIPTION_TITLE}. ${subscribeCtaLabel}`}
          >
            {busy ? (
              <ActivityIndicator color={c.white} />
            ) : (
              <Text
                style={[styles.primaryButtonText, { color: c.white }]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {subscribeCtaLabel}
              </Text>
            )}
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.secondaryButton, { opacity: pressed ? 0.7 : 1 }]}
            onPress={() => { capture('upgrade_modal_dismissed'); onClose(); }}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Not now"
          >
            <Text style={[styles.secondaryButtonText, { color: c.accent }]}>
              Not now
            </Text>
          </Pressable>

          <Text style={[styles.legalText, { color: c.secondaryText }]}>
            {PRO_SUBSCRIPTION_CANCEL_HINT}{' '}
            <Text
              style={{ color: c.accent }}
              onPress={() =>
                Linking.openURL('https://tech-ease.vercel.app/privacy')
              }
              accessibilityRole="link"
            >
              Privacy Policy
            </Text>
            {' · '}
            <Text
              style={{ color: c.accent }}
              onPress={() =>
                Linking.openURL('https://tech-ease.vercel.app/terms')
              }
              accessibilityRole="link"
            >
              Terms of Use (EULA)
            </Text>
          </Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: spacing.screenEdge,
  },
  card: {
    borderRadius: layout.cornerCard,
    padding: spacing.xl,
    gap: spacing.base,
  },
  title: {
    fontSize: fontSizes.navHeader,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  priceHeroBlock: {
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  priceHero: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  priceHeroSubline: {
    fontSize: fontSizes.caption,
    lineHeight: fontSizes.caption * 1.35,
    textAlign: 'center',
  },
  body: {
    fontSize: fontSizes.answerBody,
    lineHeight: fontSizes.answerBody * 1.45,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  disclosureBlock: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: layout.cornerButton,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  disclosureHeading: {
    fontSize: fontSizes.buttonLabel,
    fontWeight: '700',
    textAlign: 'center',
  },
  disclosureLine: {
    fontSize: 13,
    lineHeight: 19,
  },
  primaryButton: {
    minHeight: layout.buttonMinHeight,
    borderRadius: layout.cornerButton,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  primaryButtonText: {
    fontSize: fontSizes.buttonLabel,
    fontWeight: '600',
    textAlign: 'center',
  },
  secondaryButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  secondaryButtonText: {
    fontSize: fontSizes.buttonLabel,
    fontWeight: '600',
  },
  legalText: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
});
