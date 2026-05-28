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
import TopicChips from '@/components/topic-chips';
import {
  buildAskQuestion,
  findAskTopic,
  type AskTopicId,
} from '@/constants/ask-topics';
import { v4 as uuid } from '@/utils/uuid';
import { getPlainSpeechText } from '@/utils/format-answer';
import { capture, captureException } from '@/services/analytics-service';

export default function AskScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [question, setQuestion] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<AskTopicId | null>(null);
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

  const selectedTopic = findAskTopic(selectedTopicId);
  const inTopicFlow = selectedTopicId !== null;

  useEffect(() => {
    if (pendingSuggestion) {
      setQuestion(pendingSuggestion);
      setSelectedTopicId(null);
      setPendingSuggestion(null);
    }
  }, [pendingSuggestion, setPendingSuggestion]);

  const handleSelectTopic = useCallback((id: AskTopicId) => {
    setSelectedTopicId(id);
    setQuestion('');
    setAnswer(null);
    setError(null);
  }, []);

  const handleClearTopic = useCallback(() => {
    setSelectedTopicId(null);
    setQuestion('');
    setError(null);
  }, []);

  const handleSubmit = useCallback(async () => {
    const q = buildAskQuestion(selectedTopic, question);
    if (!q) {
      setError(
        inTopicFlow
          ? 'Please describe what is wrong so we can help.'
          : 'Please type a question first.',
      );
      return;
    }
    if (!canAsk) {
      if (!isPro) {
        capture('daily_limit_reached', { is_pro: false, limit: FREE_DAILY_LIMIT });
        setUpgradeModalVisible(true);
        capture('upgrade_modal_shown', { trigger: 'limit_hit' });
        setError(null);
        return;
      }
      capture('daily_limit_reached', { is_pro: true, limit: PRO_DAILY_LIMIT });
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

    capture('question_submitted', {
      is_pro: isPro,
      remaining_before: beforeRemaining,
      question_length: q.length,
      topic_id: selectedTopicId ?? 'none',
    });

    const startTime = Date.now();
    try {
      const result = await askGemini(q, getBuildTimeApiKey());
      const latencyMs = Date.now() - startTime;
      setAnswer(result);
      registerQuestion();
      capture('question_answered', {
        is_pro: isPro,
        latency_ms: latencyMs,
      });
      if (!isPro && beforeRemaining === 1) {
        setUpgradeModalVisible(true);
        capture('upgrade_modal_shown', { trigger: 'post_answer' });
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
      const errorType = e instanceof Error ? e.name : 'UnknownError';
      capture('question_failed', { is_pro: isPro, error_type: errorType });
      captureException(e, { screen: 'AskScreen' });
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [
    question,
    selectedTopic,
    selectedTopicId,
    inTopicFlow,
    canAsk,
    isPro,
    registerQuestion,
    appendHistory,
  ]);

  const isDisabled = loading || (hasHitLimit && isPro);

  const goToSubscriptionSettings = useCallback(() => {
    navigation.navigate('Settings' as never);
  }, [navigation]);

  const inputPlaceholder = inTopicFlow
    ? selectedTopic?.detailPlaceholder ?? 'Describe your problem…'
    : 'Type your question here…';

  const headline = inTopicFlow
    ? selectedTopic?.followUpPrompt
    : "What's your iPhone question?";

  const inputBorderColor = focused ? c.accent : '#99C7FF';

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

        <View style={styles.heroBlock}>
          <Text
            style={[styles.headline, { color: c.primaryText }]}
            accessibilityRole="header"
          >
            {headline}
          </Text>

          {!inTopicFlow && !answer && (
            <Text style={[styles.subheadline, { color: c.secondaryText }]}>
              Type below, or pick a topic if you are stuck.
            </Text>
          )}

          <View
            style={[
              styles.inputWrap,
              {
                backgroundColor: c.surface,
                borderColor: inputBorderColor,
                borderWidth: focused ? layout.borderFocused : 2,
              },
            ]}
          >
            <TextInput
              style={[styles.input, { color: c.primaryText }]}
              value={question}
              onChangeText={setQuestion}
              placeholder={inputPlaceholder}
              placeholderTextColor={c.placeholder}
              multiline
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              accessibilityLabel={inTopicFlow ? 'Problem details' : 'Question field'}
              editable={!loading}
            />
          </View>

          {error && (
            <Text
              style={[styles.errorText, { color: c.error }]}
              accessibilityRole="alert"
            >
              {error}
            </Text>
          )}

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
            <Text style={[styles.submitText, { color: c.white }]}>Get Answer</Text>
          </Pressable>

          {loading && (
            <View style={styles.loadingBlock}>
              <ActivityIndicator size="large" color={c.accent} />
              <Text style={[styles.loadingText, { color: c.secondaryText }]}>
                Getting your answer…
              </Text>
            </View>
          )}

          {inTopicFlow && !loading && (
            <Pressable
              onPress={handleClearTopic}
              accessibilityRole="button"
              accessibilityLabel="Pick a different topic"
              style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.changeTopic, { color: c.secondaryText }]}>
                Pick a different topic
              </Text>
            </Pressable>
          )}

          {!inTopicFlow && !loading && !answer && (
            <View style={[styles.topicSection, { borderTopColor: c.divider }]}>
              <Text style={[styles.topicSectionLabel, { color: c.secondaryText }]}>
                Pick a topic
              </Text>
              <TopicChips
                selectedId={selectedTopicId}
                onSelect={handleSelectTopic}
                disabled={loading}
              />
            </View>
          )}

          {!hasHitLimit && (
            <Text style={[styles.quotaFoot, { color: c.secondaryText }]}>
              {isPro
                ? `${remainingToday} question${remainingToday === 1 ? '' : 's'} left today`
                : remainingToday === FREE_DAILY_LIMIT
                  ? `${FREE_DAILY_LIMIT} free questions today`
                  : `${remainingToday} free question${remainingToday === 1 ? '' : 's'} left today`}
            </Text>
          )}
        </View>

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
    gap: spacing.section,
  },
  heroBlock: {
    gap: spacing.lg,
  },
  headline: {
    fontSize: fontSizes.navHeader,
    fontWeight: '700',
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  subheadline: {
    fontSize: fontSizes.caption,
    lineHeight: 24,
    marginTop: -spacing.sm,
  },
  inputWrap: {
    borderRadius: layout.cornerInput,
    overflow: 'hidden',
  },
  input: {
    fontSize: fontSizes.questionInput,
    minHeight: 100,
    padding: spacing.cardPadding,
    textAlignVertical: 'top',
  },
  topicSection: {
    gap: spacing.md,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
  },
  topicSectionLabel: {
    fontSize: fontSizes.caption,
    fontWeight: '500',
  },
  quotaFoot: {
    fontSize: fontSizes.caption,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  changeTopic: {
    fontSize: fontSizes.caption,
    fontWeight: '500',
    textAlign: 'center',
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
