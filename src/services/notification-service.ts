import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const DAILY_TIPS: string[] = [
  'Tip: You can make text bigger in Settings → Display & Brightness → Text Size.',
  'Tip: Swipe down from the top-right corner to open Control Center.',
  'Tip: Press and hold an app icon to rearrange or delete apps.',
  'Tip: Go to Settings → Wi-Fi to connect to a wireless network.',
  'Tip: Take a screenshot by pressing the Side button and Volume Up at the same time.',
  'Tip: You can ask Siri by holding the Side button or saying "Hey Siri".',
  'Tip: Turn on Do Not Disturb in Settings → Focus to silence calls at night.',
  'Tip: Go to Settings → Battery to see which apps use the most power.',
  'Tip: Double-tap the back of your iPhone to take a screenshot (Settings → Accessibility → Touch → Back Tap).',
  'Tip: Pinch outward on a photo to zoom in, pinch inward to zoom out.',
  'Tip: Swipe right on the Lock Screen to access your camera quickly.',
  'Tip: In Settings → General → Keyboard, you can turn on one-handed keyboard.',
  'Tip: If your iPhone is slow, try restarting it — hold the Side button and Volume button, then slide to power off.',
  'Tip: Go to Settings → Sounds & Haptics to change your ringtone volume.',
];

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleDailyTip(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const tip = DAILY_TIPS[Math.floor(Math.random() * DAILY_TIPS.length)];

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Your Daily iPhone Tip',
      body: tip,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 10,
      minute: 0,
    },
  });
}

export function configureForegroundHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}
