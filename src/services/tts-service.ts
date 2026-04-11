import * as Speech from 'expo-speech';

/** expo-speech: `1.0` = normal; lower = slower (better for seniors). */
const READ_ALOUD_RATE = 0.72;

export async function speakText(text: string): Promise<void> {
  const isSpeaking = await Speech.isSpeakingAsync();
  if (isSpeaking) {
    await Speech.stop();
    return;
  }
  Speech.speak(text, {
    language: 'en-US',
    rate: READ_ALOUD_RATE,
    pitch: 1.0,
  });
}

export async function stopSpeaking(): Promise<void> {
  await Speech.stop();
}

export async function isSpeaking(): Promise<boolean> {
  return Speech.isSpeakingAsync();
}
