import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';

import { colors } from '@/lib/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TABS: Array<{ name: string; title: string; icon: IconName; iconOn: IconName }> = [
  { name: 'index', title: 'Feed', icon: 'albums-outline', iconOn: 'albums' },
  { name: 'saved', title: 'Sačuvano', icon: 'bookmark-outline', iconOn: 'bookmark' },
  { name: 'stats', title: 'Statistika', icon: 'stats-chart-outline', iconOn: 'stats-chart' },
  { name: 'material', title: 'Materijal', icon: 'document-text-outline', iconOn: 'document-text' },
  { name: 'settings', title: 'Podešavanja', icon: 'settings-outline', iconOn: 'settings' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line },
        tabBarLabelStyle: { fontSize: 10.5 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ focused, color }) => (
              <Ionicons name={focused ? t.iconOn : t.icon} size={22} color={color as string} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
