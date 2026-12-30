import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/tab-bar';

const tabs = [
  { name: 'vault', title: 'Vault' },
  { name: 'create', title: 'Create' },
  { name: 'safety', title: 'Safety' },
  { name: 'settings', title: 'Settings' },
];

export default function TabLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      {tabs.map(({ name, title }) => (
        <Tabs.Screen key={name} name={name} options={{ title }} />
      ))}
    </Tabs>
  );
}
