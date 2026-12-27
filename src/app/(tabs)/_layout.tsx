import { Tabs } from 'expo-router';

import { Icon, type IconName } from '@/components/icon';
import { useTheme } from '@/hooks/use-theme';

const tabs: { name: string; title: string; icon: IconName }[] = [
  { name: 'vault', title: 'Vault', icon: 'home' },
  { name: 'create', title: 'Create', icon: 'key' },
  { name: 'safety', title: 'Safety', icon: 'shield' },
  { name: 'settings', title: 'Settings', icon: 'settings' },
];

export default function TabLayout() {
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accentText,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.tabBar, borderTopColor: theme.border },
      }}>
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{ title: tab.title, tabBarIcon: ({ color }) => <Icon name={tab.icon} color={color} /> }}
        />
      ))}
    </Tabs>
  );
}
