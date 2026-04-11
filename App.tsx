import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from '@/navigation/root-navigator';
import { configureForegroundHandler } from '@/services/notification-service';
import {
  attachIapListeners,
  initializeIap,
  syncProEntitlementFromStore,
} from '@/services/subscription-service';

export default function App() {
  useEffect(() => {
    configureForegroundHandler();
  }, []);

  useEffect(() => {
    const detachListeners = attachIapListeners();
    void initializeIap();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void syncProEntitlementFromStore();
    });
    return () => {
      detachListeners();
      sub.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <RootNavigator />
    </SafeAreaProvider>
  );
}
