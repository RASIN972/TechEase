import React, { useEffect } from 'react';
import { ScrollView, Text, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing } from '@/theme/tokens';
import AnswerCard from '@/components/answer-card';
import ReadAloudButton from '@/components/read-aloud-button';
import type { QuestionAnswer } from '@/types/question';
import { getPlainSpeechText } from '@/utils/format-answer';
import { capture } from '@/services/analytics-service';

type DetailRoute = RouteProp<{ HistoryDetail: { item: QuestionAnswer } }, 'HistoryDetail'>;

interface Props {
  route: DetailRoute;
}

export default function HistoryDetailScreen({ route }: Props) {
  const { item } = route.params;
  const c = useThemeColors();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    capture('history_item_viewed');
  }, []);

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: c.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
    >
      <Text style={[styles.question, { color: c.primaryText }]}>
        {item.question}
      </Text>
      <View style={[styles.divider, { backgroundColor: c.divider }]} />
      <AnswerCard answerText={item.answerPlainText} />
      <ReadAloudButton text={getPlainSpeechText(item.answerPlainText)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: {
    padding: spacing.screenEdge,
    gap: spacing.section,
  },
  question: {
    fontSize: fontSizes.questionInput,
    fontWeight: '600',
    lineHeight: fontSizes.questionInput * 1.3,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
