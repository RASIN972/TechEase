import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  useWindowDimensions,
  StyleSheet,
  ViewToken,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing, layout } from '@/theme/tokens';
import { useSettingsStore } from '@/stores/settings-store';
import { capture } from '@/services/analytics-service';

const ONBOARDING_STEPS = [
  {
    icon: 'chatbubble-ellipses-outline' as const,
    title: 'Type your question',
    subtitle: 'Use plain words — there is no wrong question.',
  },
  {
    icon: 'document-text-outline' as const,
    title: 'Get a clear answer',
    subtitle: 'Short steps you can follow at your own pace.',
  },
  {
    icon: 'list-outline' as const,
    title: 'Follow along step by step',
    subtitle: 'Take it one step at a time.',
  },
];

const SUGGESTIONS = [
  'How do I make my text bigger?',
  'How do I connect to Wi-Fi?',
  'Why is my battery draining fast?',
];

type PageData =
  | { key: 'welcome' }
  | { key: 'how' }
  | { key: 'suggest' };

const PAGES: PageData[] = [
  { key: 'welcome' },
  { key: 'how' },
  { key: 'suggest' },
];

export default function OnboardingScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const flatListRef = useRef<FlatList<PageData>>(null);
  const setOnboardingComplete = useSettingsStore((s) => s.setOnboardingComplete);
  const setPendingSuggestion = useSettingsStore((s) => s.setPendingSuggestion);

  const goNext = useCallback(() => {
    if (page < PAGES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: page + 1, animated: true });
    }
  }, [page]);

  const finish = useCallback(
    (suggestion?: string) => {
      if (suggestion) setPendingSuggestion(suggestion);
      capture('onboarding_completed', {
        suggestion_used: suggestion !== undefined,
        pages_viewed: page + 1,
      });
      setOnboardingComplete();
    },
    [setOnboardingComplete, setPendingSuggestion, page],
  );

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken<PageData>[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setPage(viewableItems[0].index);
      }
    },
  ).current;

  const renderPage = ({ item }: { item: PageData }) => {
    if (item.key === 'welcome') {
      return (
        <View style={[styles.page, { width, paddingTop: insets.top + 60 }]}>
          <Ionicons name="help-circle" size={64} color={c.accent} />
          <Text
            style={[styles.headline, { color: c.primaryText }]}
            accessibilityRole="header"
          >
            iPhone Help, Made Simple
          </Text>
          <Text style={[styles.subheading, { color: c.secondaryText }]}>
            Ask any iPhone question.{'\n'}Get a clear answer in seconds.
          </Text>
          <View style={styles.spacer} />
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={goNext}
            accessibilityRole="button"
            accessibilityLabel="Get Started"
          >
            <Text style={[styles.primaryButtonText, { color: c.white }]}>
              Get Started
            </Text>
          </Pressable>
        </View>
      );
    }

    if (item.key === 'how') {
      return (
        <View style={[styles.page, { width, paddingTop: insets.top + 40 }]}>
          <Text
            style={[styles.headline, { color: c.primaryText }]}
            accessibilityRole="header"
          >
            How It Works
          </Text>
          <View style={styles.stepsContainer}>
            {ONBOARDING_STEPS.map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <View style={[styles.iconCircle, { backgroundColor: c.surface }]}>
                  <Ionicons name={step.icon} size={28} color={c.accent} />
                </View>
                <View style={styles.stepText}>
                  <Text
                    style={[styles.stepTitle, { color: c.primaryText }]}
                  >
                    {step.title}
                  </Text>
                  <Text style={[styles.stepSub, { color: c.secondaryText }]}>
                    {step.subtitle}
                  </Text>
                </View>
              </View>
            ))}
          </View>
          <View style={styles.spacer} />
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={goNext}
            accessibilityRole="button"
            accessibilityLabel="Try It Now"
          >
            <Text style={[styles.primaryButtonText, { color: c.white }]}>
              Try It Now
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={[styles.page, { width, paddingTop: insets.top + 40 }]}>
        <Text
          style={[styles.headline, { color: c.primaryText }]}
          accessibilityRole="header"
        >
          Try a first question
        </Text>
        <Text style={[styles.caption, { color: c.secondaryText }]}>
          Tap an example or type your own on the next screen.
        </Text>
        <View style={styles.suggestionsContainer}>
          {SUGGESTIONS.map((s) => (
            <Pressable
              key={s}
              style={({ pressed }) => [
                styles.suggestionCard,
                {
                  backgroundColor: c.surface,
                  borderColor: c.divider,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
              onPress={() => finish(s)}
              accessibilityRole="button"
              accessibilityLabel={s}
            >
              <Text style={[styles.suggestionText, { color: c.accent }]}>
                {s}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.spacer} />
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => finish()}
          accessibilityRole="button"
          accessibilityLabel="Continue"
        >
          <Text style={[styles.primaryButtonText, { color: c.white }]}>
            Continue
          </Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <FlatList
        ref={flatListRef}
        style={styles.pager}
        data={PAGES}
        renderItem={renderPage}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
      />
      <View
        style={[styles.dotsFooter, { paddingBottom: insets.bottom + 12 }]}
        accessibilityRole="none"
      >
        {PAGES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              { backgroundColor: i === page ? c.accent : c.divider },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pager: { flex: 1 },
  page: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.screenEdge,
  },
  headline: {
    fontSize: fontSizes.navHeader,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: spacing.section,
    letterSpacing: -0.5,
  },
  subheading: {
    fontSize: fontSizes.answerBody,
    textAlign: 'center',
    marginTop: spacing.base,
    lineHeight: fontSizes.answerBody * 1.5,
  },
  caption: {
    fontSize: fontSizes.caption,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  spacer: { flex: 1 },
  primaryButton: {
    width: '100%',
    height: layout.buttonMinHeight,
    borderRadius: layout.cornerButton,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  primaryButtonText: {
    fontSize: fontSizes.buttonLabel,
    fontWeight: '600',
  },
  stepsContainer: {
    width: '100%',
    marginTop: spacing.xl,
    gap: spacing.listItem,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { flex: 1, gap: 4 },
  stepTitle: {
    fontSize: fontSizes.questionInput,
    fontWeight: '600',
  },
  stepSub: { fontSize: fontSizes.caption, lineHeight: fontSizes.caption * 1.4 },
  suggestionsContainer: {
    width: '100%',
    marginTop: spacing.xl,
    gap: spacing.listItem,
  },
  suggestionCard: {
    width: '100%',
    padding: spacing.cardPadding,
    borderRadius: layout.cornerInput,
    borderWidth: layout.borderWidth,
  },
  suggestionText: { fontSize: fontSizes.answerBody },
  dotsFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
