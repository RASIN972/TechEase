import React, { useRef } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSettingsStore } from '@/stores/settings-store';
import OnboardingScreen from '@/screens/onboarding-screen';
import TabNavigator from './tab-navigator';
import { screen } from '@/services/analytics-service';

const Stack = createNativeStackNavigator();

function getActiveRouteName(
  state: ReturnType<NavigationContainerRef<object>['getState']>,
): string | undefined {
  if (!state) return undefined;
  const route = state.routes[state.index];
  if (route.state) {
    return getActiveRouteName(
      route.state as ReturnType<NavigationContainerRef<object>['getState']>,
    );
  }
  return route.name;
}

export default function RootNavigator() {
  const hasCompletedOnboarding = useSettingsStore(
    (s) => s.hasCompletedOnboarding,
  );
  const navigationRef = useRef<NavigationContainerRef<object>>(null);
  const previousRoute = useRef<string | undefined>(undefined);

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        const state = navigationRef.current?.getState();
        const current = state ? getActiveRouteName(state) : undefined;
        if (current) {
          previousRoute.current = current;
          screen(current);
        }
      }}
      onStateChange={(state) => {
        const current = state ? getActiveRouteName(state) : undefined;
        if (current && current !== previousRoute.current) {
          screen(current, { previous_screen: previousRoute.current ?? null });
          previousRoute.current = current;
        }
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {hasCompletedOnboarding ? (
          <Stack.Screen name="Main" component={TabNavigator} />
        ) : (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
