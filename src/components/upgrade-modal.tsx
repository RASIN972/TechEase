import React, { useState, useCallback } from 'react';
import {
  Modal,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  Keyboard,
  Alert,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing, layout } from '@/theme/tokens';
import { PRO_MARKETING_PRICE_MONTHLY } from '@/constants/subscription';
import {
  purchaseProSubscription,
  userFacingIapError,
} from '@/services/subscription-service';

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
  const [busy, setBusy] = useState(false);

  const handleSubscribe = useCallback(async () => {
    Keyboard.dismiss();
    setBusy(true);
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
        onPress={busy ? undefined : onClose}
        accessibilityLabel="Dismiss"
      >
        <Pressable
          style={[styles.card, { backgroundColor: c.surface }]}
          onPress={(e) => e.stopPropagation()}
          accessibilityRole="none"
        >
          <Text
            style={[styles.title, { color: c.primaryText }]}
            accessibilityRole="header"
          >
            {"You've used today's free questions"}
          </Text>
          <Text style={[styles.body, { color: c.secondaryText }]}>
            Upgrade to TechEase Pro for up to 20 questions per day.
            {'\n\n'}
            <Text style={{ fontWeight: '600', color: c.primaryText }}>
              {PRO_MARKETING_PRICE_MONTHLY}
            </Text>
            <Text style={{ color: c.secondaryText }}>
              {' '}
              — billed through your Apple ID. Cancel anytime in Settings.
            </Text>
          </Text>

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
            accessibilityLabel={`Subscribe to Pro for ${PRO_MARKETING_PRICE_MONTHLY}`}
          >
            {busy ? (
              <ActivityIndicator color={c.white} />
            ) : (
              <Text style={[styles.primaryButtonText, { color: c.white }]}>
                Subscribe to Pro
              </Text>
            )}
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.secondaryButton, { opacity: pressed ? 0.7 : 1 }]}
            onPress={onClose}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Not now"
          >
            <Text style={[styles.secondaryButtonText, { color: c.accent }]}>
              Not now
            </Text>
          </Pressable>

          <Text style={[styles.legalText, { color: c.secondaryText }]}>
            Auto-renews monthly. Cancel anytime.{' '}
            <Text
              style={{ color: c.accent }}
              onPress={() =>
                Linking.openURL('https://rasin972.github.io/techease-legal/privacy-policy')
              }
            >
              Privacy
            </Text>
            {' · '}
            <Text
              style={{ color: c.accent }}
              onPress={() =>
                Linking.openURL('https://rasin972.github.io/techease-legal/terms-of-service')
              }
            >
              Terms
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
  body: {
    fontSize: fontSizes.answerBody,
    lineHeight: fontSizes.answerBody * 1.45,
    textAlign: 'center',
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
