import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes } from '@/theme/tokens';
import AskScreen from '@/screens/ask-screen';
import HistoryStack from './history-stack';
import SettingsScreen from '@/screens/settings-screen';

const Tab = createBottomTabNavigator();

export default function TabNavigator() {
  const c = useThemeColors();

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.tabInactive,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarStyle: {
          backgroundColor: c.background,
          borderTopColor: c.divider,
        },
        headerStyle: {
          backgroundColor: c.background,
        },
        headerTitleStyle: {
          fontSize: fontSizes.navHeader,
          fontWeight: '700',
          color: c.primaryText,
        },
        headerShadowVisible: false,
      }}
    >
      <Tab.Screen
        name="Ask"
        component={AskScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="chatbubbles-outline" size={size} color={color} />
          ),
          tabBarLabel: 'Ask',
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryStack}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="time-outline" size={size} color={color} />
          ),
          tabBarLabel: 'History',
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={color} />
          ),
          tabBarLabel: 'Settings',
        }}
      />
    </Tab.Navigator>
  );
}
