import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import type { AnswerLine } from '@/utils/format-answer';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing, layout } from '@/theme/tokens';
import {
  parseAnswerLines,
  parseAnswerSections,
  splitBoldSegments,
} from '@/utils/format-answer';

interface Props {
  answerText: string;
}

function RichText({
  content,
  baseStyle,
  boldWeight,
  accessibilityLabel,
}: {
  content: string;
  baseStyle: StyleProp<TextStyle>;
  boldWeight: '600' | '700';
  accessibilityLabel?: string;
}) {
  const flat = StyleSheet.flatten(baseStyle) ?? {};
  const segs = splitBoldSegments(content);
  return (
    <Text style={baseStyle} accessibilityLabel={accessibilityLabel}>
      {segs.map((s, i) => (
        <Text
          key={i}
          style={s.bold ? { ...flat, fontWeight: boldWeight } : undefined}
        >
          {s.text}
        </Text>
      ))}
    </Text>
  );
}

function StepLines({
  lines,
  primaryText,
  accent,
}: {
  lines: AnswerLine[];
  primaryText: string;
  accent: string;
}) {
  return (
    <>
      {lines.map((line) =>
        line.stepNumber != null ? (
          <View key={line.id} style={styles.stepRow}>
            <Text
              style={[styles.stepNumber, { color: accent }]}
              accessibilityLabel={`Step ${line.stepNumber}`}
            >
              {line.stepNumber}.
            </Text>
            <RichText
              content={line.body}
              baseStyle={[styles.stepBody, { color: primaryText }]}
              boldWeight="700"
            />
          </View>
        ) : (
          <RichText
            key={line.id}
            content={line.body}
            baseStyle={[styles.bodyLine, { color: primaryText }]}
            boldWeight="700"
          />
        ),
      )}
    </>
  );
}

export default function AnswerCard({ answerText }: Props) {
  const c = useThemeColors();
  const { summary, fullText } = parseAnswerSections(answerText);
  const lines = parseAnswerLines(summary == null ? answerText : fullText);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: c.surface,
          shadowColor: c.isDark ? 'transparent' : '#000',
        },
      ]}
      accessibilityLabel="Answer"
      accessibilityRole="text"
    >
      {summary != null && (
        <>
          <Text style={[styles.sectionLabel, { color: c.secondaryText }]}>
            Quick summary
          </Text>
          <View
            style={[
              styles.summaryBox,
              {
                backgroundColor: c.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                borderColor: c.divider,
              },
            ]}
          >
            <RichText
              content={summary}
              baseStyle={[styles.summaryText, { color: c.primaryText }]}
              boldWeight="700"
              accessibilityLabel={`Quick summary: ${summary.replace(/\*\*/g, '')}`}
            />
          </View>
          <Text
            style={[styles.scrollHint, { color: c.secondaryText }]}
            accessibilityHint="Full steps are below"
          >
            Scroll down for the full steps.
          </Text>
        </>
      )}
      {summary != null && (
        <Text style={[styles.sectionLabel, styles.fullStepsLabel, { color: c.secondaryText }]}>
          Full steps
        </Text>
      )}
      <StepLines lines={lines} primaryText={c.primaryText} accent={c.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: layout.cornerCard,
    padding: spacing.cardPadding,
    gap: spacing.listItem,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionLabel: {
    fontSize: fontSizes.caption,
    fontWeight: '600',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  fullStepsLabel: {
    marginTop: spacing.sm,
  },
  summaryBox: {
    borderRadius: layout.cornerCard - 4,
    borderWidth: 1,
    padding: spacing.md,
  },
  summaryText: {
    fontSize: fontSizes.answerSummary,
    lineHeight: fontSizes.answerSummary * 1.45,
    fontWeight: '600',
  },
  scrollHint: {
    fontSize: fontSizes.caption,
    marginTop: -4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  stepNumber: {
    fontSize: fontSizes.stepNumber,
    fontWeight: '700',
    minWidth: 32,
  },
  stepBody: {
    flex: 1,
    fontSize: fontSizes.answerBody,
    lineHeight: fontSizes.answerBody * 1.6,
  },
  bodyLine: {
    fontSize: fontSizes.answerBody,
    lineHeight: fontSizes.answerBody * 1.6,
  },
});
