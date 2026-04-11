import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Keyboard,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing, layout } from '@/theme/tokens';
import {
  FREE_DAILY_LIMIT,
  PRO_DAILY_LIMIT,
  useQuotaStore,
} from '@/stores/quota-store';
import { useHistoryStore } from '@/stores/history-store';
import { useSettingsStore } from '@/stores/settings-store';
import { getBuildTimeApiKey } from '@/services/ai-config';
import { askGemini } from '@/services/gemini-service';
import AnswerCard from '@/components/answer-card';
import ReadAloudButton from '@/components/read-aloud-button';
import LimitBanner from '@/components/limit-banner';
import UpgradeModal from '@/components/upgrade-modal';
import { v4 as uuid } from '@/utils/uuid';
import { getPlainSpeechText } from '@/utils/format-answer';

export default function AskScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [upgradeModalVisible, setUpgradeModalVisible] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const canAsk = useQuotaStore((s) => s.canAsk());
  const hasHitLimit = useQuotaStore((s) => s.hasHitLimit());
  const remainingToday = useQuotaStore((s) => s.getRemainingToday());
  const isPro = useQuotaStore((s) => s.isPro);
  const registerQuestion = useQuotaStore((s) => s.registerQuestion);
  const appendHistory = useHistoryStore((s) => s.append);
  const pendingSuggestion = useSettingsStore((s) => s.pendingSuggestion);
  const setPendingSuggestion = useSettingsStore((s) => s.setPendingSuggestion);

  useEffect(() => {
    if (pendingSuggestion) {
      setQuestion(pendingSuggestion);
      setPendingSuggestion(null);
    }
  }, [pendingSuggestion, setPendingSuggestion]);

  const handleSubmit = useCallback(async () => {
    const q = question.trim();
    if (!q) {
      setError('Please type a question first.');
      return;
    }
    if (!canAsk) {
      if (!isPro) {
        setUpgradeModalVisible(true);
        setError(null);
        return;
      }
      setError(
        `You've reached today's limit (${PRO_DAILY_LIMIT} questions). Try again tomorrow.`,
      );
      return;
    }

    const beforeRemaining = useQuotaStore.getState().getRemainingToday();
    Keyboard.dismiss();
    setError(null);
    setLoading(true);
    setAnswer(null);

    try {
      const result = await askGemini(q, getBuildTimeApiKey());
      setAnswer(result);
      registerQuestion();
      if (!isPro && beforeRemaining === 1) {
        setUpgradeModalVisible(true);
      }
      appendHistory({
        id: uuid(),
        question: q,
        answerPlainText: result,
        createdAt: Date.now(),
      });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Something went wrong. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [question, canAsk, isPro, registerQuestion, appendHistory]);

  /** Free users at limit can tap to reopen the upgrade modal; Pro users stay blocked. */
  const isDisabled = loading || (hasHitLimit && isPro);

  const goToSubscriptionSettings = useCallback(() => {
    navigation.navigate('Settings' as never);
  }, [navigation]);

  return (
    <>
    <UpgradeModal
      visible={upgradeModalVisible}
      onClose={() => setUpgradeModalVisible(false)}
    />
    <ScrollView
      ref={scrollRef}
      style={[styles.scroll, { backgroundColor: c.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      {hasHitLimit && (
        <LimitBanner
          variant={isPro ? 'pro' : 'free'}
          onUpgrade={isPro ? undefined : goToSubscriptionSettings}
        />
      )}

      <Text style={[styles.label, { color: c.secondaryText }]}>
        Your question
      </Text>
      {!hasHitLimit && (
        <Text style={[styles.quotaHint, { color: c.secondaryText }]}>
          {isPro
            ? `${remainingToday} question${remainingToday === 1 ? '' : 's'} left today (max ${PRO_DAILY_LIMIT})`
            : remainingToday === FREE_DAILY_LIMIT
              ? `${FREE_DAILY_LIMIT} free questions today`
              : `${remainingToday} free question${remainingToday === 1 ? '' : 's'} left today`}
        </Text>
      )}

      <TextInput
        style={[
          styles.input,
          {
            color: c.primaryText,
            backgroundColor: c.background,
            borderColor: focused ? c.accent : c.divider,
            borderWidth: focused ? layout.borderFocused : layout.borderWidth,
          },
        ]}
        value={question}
        onChangeText={setQuestion}
        placeholder="What's your iPhone question?"
        placeholderTextColor={c.placeholder}
        multiline
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel="Question field"
        editable={!loading}
      />

      <Pressable
        style={({ pressed }) => [
          styles.submitButton,
          {
            backgroundColor: isDisabled ? c.disabledButton : c.accent,
            opacity: pressed && !isDisabled ? 0.85 : 1,
          },
        ]}
        onPress={handleSubmit}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel="Get Answer"
        accessibilityState={{ disabled: isDisabled }}
      >
        <Text style={[styles.submitText, { color: c.white }]}>
          Get Answer
        </Text>
      </Pressable>

      {loading && (
        <View style={styles.loadingBlock}>
          <ActivityIndicator size="large" color={c.accent} />
          <Text style={[styles.loadingText, { color: c.secondaryText }]}>
            Getting your answer…
          </Text>
        </View>
      )}

      {error && (
        <Text
          style={[styles.errorText, { color: c.error }]}
          accessibilityRole="alert"
        >
          {error}
        </Text>
      )}

      {answer && (
        <>
          <AnswerCard answerText={answer} />
          <ReadAloudButton text={getPlainSpeechText(answer)} />
        </>
      )}
    </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: {
    padding: spacing.screenEdge,
    gap: spacing.listItem,
  },
  label: {
    fontSize: fontSizes.caption,
    fontWeight: '500',
  },
  quotaHint: {
    fontSize: fontSizes.caption,
    marginTop: -4,
  },
  input: {
    fontSize: fontSizes.questionInput,
    minHeight: layout.inputMinHeight,
    borderRadius: layout.cornerInput,
    padding: spacing.cardPadding,
    textAlignVertical: 'top',
  },
  submitButton: {
    height: layout.buttonMinHeight,
    borderRadius: layout.cornerButton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    fontSize: fontSizes.buttonLabel,
    fontWeight: '600',
  },
  loadingBlock: {
    alignItems: 'center',
    gap: spacing.iconLabel,
    paddingVertical: spacing.base,
  },
  loadingText: {
    fontSize: fontSizes.caption,
  },
  errorText: {
    fontSize: fontSizes.caption,
  },
});
