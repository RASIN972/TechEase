import React, { useState, useCallback, useEffect } from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes, spacing, layout } from '@/theme/tokens';
import { speakText, stopSpeaking, isSpeaking as checkSpeaking } from '@/services/tts-service';
import { capture } from '@/services/analytics-service';

interface Props {
  text: string;
}

export default function ReadAloudButton({ text }: Props) {
  const c = useThemeColors();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handlePress = useCallback(async () => {
    const current = await checkSpeaking();
    if (current) {
      await stopSpeaking();
      setSpeaking(false);
    } else {
      capture('read_aloud_started');
      setSpeaking(true);
      await speakText(text);
      const interval = setInterval(async () => {
        const stillSpeaking = await checkSpeaking();
        if (!stillSpeaking) {
          setSpeaking(false);
          clearInterval(interval);
        }
      }, 500);
    }
  }, [text]);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        {
          borderColor: c.accent,
          backgroundColor: c.background,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={speaking ? 'Stop reading' : 'Read answer aloud'}
    >
      <Ionicons
        name={speaking ? 'stop-circle-outline' : 'volume-high-outline'}
        size={22}
        color={c.accent}
      />
      <Text style={[styles.label, { color: c.accent }]}>
        {speaking ? 'Stop' : 'Read Aloud'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: layout.readAloudHeight,
    borderRadius: layout.cornerInput,
    borderWidth: layout.borderWidth,
    gap: spacing.iconLabel,
  },
  label: {
    fontSize: fontSizes.buttonLabel,
    fontWeight: '600',
  },
});
