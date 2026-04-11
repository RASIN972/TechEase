import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing, layout } from '@/theme/tokens';
import { useHistoryStore } from '@/stores/history-store';
import type { QuestionAnswer } from '@/types/question';

type HistoryNavProp = NativeStackNavigationProp<{
  HistoryList: undefined;
  HistoryDetail: { item: QuestionAnswer };
}>;

export default function HistoryScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const items = useHistoryStore((s) => s.items);
  const remove = useHistoryStore((s) => s.remove);
  const navigation = useNavigation<HistoryNavProp>();

  const handleDelete = useCallback(
    (item: QuestionAnswer) => {
      Alert.alert(
        'Delete question?',
        'This will remove this question and answer from your history.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => remove(item.id),
          },
        ],
      );
    },
    [remove],
  );

  const formatDate = useCallback((ts: number) => {
    const d = new Date(ts);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }, []);

  if (items.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: c.background }]}>
        <Ionicons name="time-outline" size={48} color={c.accent} />
        <Text style={[styles.emptyTitle, { color: c.primaryText }]}>
          What's giving you trouble today?
        </Text>
        <Text style={[styles.emptySubtitle, { color: c.secondaryText }]}>
          Your past questions and answers will appear here.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      style={{ backgroundColor: c.background }}
      contentContainerStyle={{
        paddingBottom: insets.bottom + spacing.xl,
      }}
      renderItem={({ item }) => (
        <Pressable
          style={({ pressed }) => [
            styles.row,
            {
              backgroundColor: pressed ? c.surface : c.background,
              borderBottomColor: c.divider,
            },
          ]}
          onPress={() =>
            navigation.navigate('HistoryDetail', { item })
          }
          onLongPress={() => handleDelete(item)}
          accessibilityRole="button"
          accessibilityLabel={`Question: ${item.question}`}
        >
          <Text
            style={[styles.rowQuestion, { color: c.primaryText }]}
            numberOfLines={2}
          >
            {item.question}
          </Text>
          <Text style={[styles.rowDate, { color: c.secondaryText }]}>
            {formatDate(item.createdAt)}
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.screenEdge,
    gap: spacing.listItem,
  },
  emptyTitle: {
    fontSize: fontSizes.questionInput,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: fontSizes.caption,
    textAlign: 'center',
  },
  row: {
    paddingHorizontal: spacing.screenEdge,
    paddingVertical: spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  rowQuestion: {
    fontSize: fontSizes.answerBody,
    fontWeight: '500',
  },
  rowDate: {
    fontSize: fontSizes.caption,
  },
});
