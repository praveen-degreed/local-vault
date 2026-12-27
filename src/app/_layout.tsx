import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { Brand } from '@/constants/theme';
import { EntriesProvider } from '@/vault/entries-context';
import { useVault, VaultProvider } from '@/vault/session';

/** Which screens exist depends on the vault: none yet, locked, or unlocked. Changing state moves the person. */
function RootNavigator() {
  const { status } = useVault();

  if (status === 'loading') return <View style={{ flex: 1, backgroundColor: Brand.gradientStart }} />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={status !== 'unlocked'}>
        <Stack.Screen name="index" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'new'}>
        <Stack.Screen name="setup" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'locked'}>
        <Stack.Screen name="forgot" />
        <Stack.Screen name="recover" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'unlocked'}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="entry/[id]" />
        <Stack.Screen name="entry/form" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <VaultProvider>
      <StatusBar style="auto" />
      <EntriesProvider>
        <RootNavigator />
      </EntriesProvider>
    </VaultProvider>
  );
}
