import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useThemeColors } from '@/theme/use-theme';
import { fontSizes } from '@/theme/tokens';
import HistoryScreen from '@/screens/history-screen';
import HistoryDetailScreen from '@/screens/history-detail-screen';
import type { QuestionAnswer } from '@/types/question';

export type HistoryStackParamList = {
  HistoryList: undefined;
  HistoryDetail: { item: QuestionAnswer };
};

const Stack = createNativeStackNavigator<HistoryStackParamList>();

export default function HistoryStack() {
  const c = useThemeColors();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: c.background },
        headerTintColor: c.accent,
        headerTitleStyle: {
          fontSize: fontSizes.navHeader,
          fontWeight: '700',
          color: c.primaryText,
        },
        headerBackTitle: 'Back',
      }}
    >
      <Stack.Screen
        name="HistoryList"
        component={HistoryScreen}
        options={{ title: 'History' }}
      />
      <Stack.Screen
        name="HistoryDetail"
        component={HistoryDetailScreen}
        options={{ title: 'Answer' }}
      />
    </Stack.Navigator>
  );
}
