import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing, layout } from '@/theme/tokens';
import { ASK_TOPICS, type AskTopicId } from '@/constants/ask-topics';

type TopicChipsProps = {
  selectedId: AskTopicId | null;
  onSelect: (id: AskTopicId) => void;
  disabled?: boolean;
};

export default function TopicChips({
  selectedId,
  onSelect,
  disabled = false,
}: TopicChipsProps) {
  const c = useThemeColors();

  return (
    <View style={styles.row}>
      {ASK_TOPICS.map((topic) => {
        const selected = selectedId === topic.id;
        return (
          <Pressable
            key={topic.id}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: selected ? c.accent : c.background,
                borderColor: selected ? c.accent : c.divider,
                opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
              },
            ]}
            onPress={() => onSelect(topic.id)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`Topic: ${topic.label}`}
            accessibilityState={{ selected, disabled }}
          >
            <Text
              style={[
                styles.chipText,
                { color: selected ? c.white : c.secondaryText },
              ]}
            >
              {topic.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: layout.cornerInput,
    borderWidth: layout.borderWidth,
    justifyContent: 'center',
  },
  chipText: {
    fontSize: fontSizes.caption,
    fontWeight: '600',
  },
});
