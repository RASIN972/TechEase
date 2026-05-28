import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PostHogProvider } from 'posthog-react-native';
import RootNavigator from '@/navigation/root-navigator';
import { configureForegroundHandler, scheduleDailyTip, cancelDailyTip } from '@/services/notification-service';
import { useSettingsStore } from '@/stores/settings-store';
import {
  attachIapListeners,
  initializeIap,
  syncProEntitlementFromStore,
} from '@/services/subscription-service';
import { posthog } from '@/config/posthog';
import { captureException } from '@/services/analytics-service';

// Forward unhandled JS errors to PostHog error tracking
const previousHandler = ErrorUtils.getGlobalHandler();
ErrorUtils.setGlobalHandler((error, isFatal) => {
  captureException(error, { is_fatal: isFatal ?? false });
  previousHandler(error, isFatal);
});

export default function App() {
  useEffect(() => {
    configureForegroundHandler();

    const syncDailyTips = () => {
      const enabled = useSettingsStore.getState().dailyTipsEnabled;
      void (enabled ? scheduleDailyTip() : cancelDailyTip());
    };

    const unsubscribe = useSettingsStore.persist.onFinishHydration(syncDailyTips);
    if (useSettingsStore.persist.hasHydrated()) {
      syncDailyTips();
    }

    return unsubscribe;
  }, []);

  useEffect(() => {
    const detachListeners = attachIapListeners();
    void initializeIap();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        void syncProEntitlementFromStore();
        if (useSettingsStore.getState().dailyTipsEnabled) {
          void scheduleDailyTip();
        }
      }
    });
    return () => {
      detachListeners();
      sub.remove();
    };
  }, []);

  return (
    <PostHogProvider
      client={posthog}
      autocapture={{ captureScreens: false, captureTouches: true }}
    >
      <SafeAreaProvider>
        <StatusBar style="auto" />
        <RootNavigator />
      </SafeAreaProvider>
    </PostHogProvider>
  );
}
