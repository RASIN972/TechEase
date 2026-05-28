import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const DAILY_TIP_ID_PREFIX = 'daily-tip-';
const DAYS_AHEAD = 21;
const TIP_HOUR = 10;
const TIP_MINUTE = 0;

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
  'Tip: Swipe up from the bottom edge to go home, or swipe up and pause to see open apps.',
  'Tip: Long-press the space bar on the keyboard to move the cursor anywhere in your text.',
  'Tip: In Settings → Face ID & Passcode, you can turn off Control Center on the Lock Screen for extra security.',
  'Tip: Pull down on the Home Screen and type to search for apps, contacts, or web results.',
  'Tip: In Photos, tap Select to choose multiple pictures, then share or delete them together.',
  'Tip: Turn on Low Power Mode in Settings → Battery when your charge is running low.',
  'Tip: In Settings → Accessibility → Display & Text Size, turn on Bold Text for easier reading.',
  'Tip: Swipe left on a notification to clear it, or swipe right for quick actions.',
  'Tip: In Settings → General → AirDrop, choose who can send you files nearby.',
  'Tip: Press and hold the flashlight icon on the Lock Screen to turn the light on or off.',
  'Tip: In Settings → Camera, turn on Grid to help keep photos level.',
  'Tip: Use the Magnifier in Settings → Accessibility → Magnifier to read small print.',
  'Tip: In Messages, press and hold the send button to schedule a text for later.',
  'Tip: In Settings → Emergency SOS, add emergency contacts who get alerted if you call for help.',
  'Tip: Shake your iPhone to undo typing — turn this on in Settings → Accessibility → Touch.',
  'Tip: In Settings → General → iPhone Storage, you can offload unused apps to save space.',
  'Tip: Swipe down on a photo in Messages to add a fun reaction without typing.',
  'Tip: In Settings → Privacy & Security → Location Services, see which apps know where you are.',
  'Tip: Press and hold the volume buttons in Control Center to adjust ringer and media volume separately.',
  'Tip: In Settings → Display & Brightness → Auto-Lock, choose how soon your screen turns off.',
  'Tip: Ask TechEase anytime you are stuck — type your question in plain language and get step-by-step help.',
];

function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Picks a different tip for each calendar day, cycling through the full list. */
function tipForDate(date: Date): string {
  const yearStart = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor(
    (date.getTime() - yearStart.getTime()) / (1000 * 60 * 60 * 24),
  );
  return DAILY_TIPS[dayOfYear % DAILY_TIPS.length];
}

function upcomingTipDates(count: number): Date[] {
  const dates: Date[] = [];
  const cursor = new Date();
  cursor.setHours(TIP_HOUR, TIP_MINUTE, 0, 0);

  if (cursor.getTime() <= Date.now()) {
    cursor.setDate(cursor.getDate() + 1);
  }

  for (let i = 0; i < count; i++) {
    dates.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return dates;
}

async function getScheduledDailyTipIds(): Promise<string[]> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled
    .map((n) => n.identifier)
    .filter((id): id is string => id.startsWith(DAILY_TIP_ID_PREFIX));
}

async function cancelScheduledDailyTips(): Promise<void> {
  const ids = await getScheduledDailyTipIds();
  await Promise.all(
    ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Queues one notification per day for the next few weeks, each with a unique tip.
 * Re-running tops up missing days without reshuffling tips already scheduled.
 * Pass reset: true when the user toggles tips on to replace legacy repeating schedules.
 */
export async function scheduleDailyTip(options?: { reset?: boolean }): Promise<void> {
  if (Platform.OS === 'web') return;

  if (options?.reset) {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((n) => n.content.title === 'Your Daily iPhone Tip' && n.identifier)
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier!)),
    );
  }

  const scheduledIds = await getScheduledDailyTipIds();
  const scheduledKeys = new Set(
    scheduledIds.map((id) => id.slice(DAILY_TIP_ID_PREFIX.length)),
  );

  const targetDates = upcomingTipDates(DAYS_AHEAD);
  const missingDates = targetDates.filter((date) => !scheduledKeys.has(dateKey(date)));

  if (missingDates.length === 0) return;

  await Promise.all(
    missingDates.map((date) =>
      Notifications.scheduleNotificationAsync({
        identifier: `${DAILY_TIP_ID_PREFIX}${dateKey(date)}`,
        content: {
          title: 'Your Daily iPhone Tip',
          body: tipForDate(date),
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
        },
      }),
    ),
  );
}

export async function cancelDailyTip(): Promise<void> {
  if (Platform.OS === 'web') return;
  await cancelScheduledDailyTips();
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
