import { Stack } from 'expo-router';
import * as ScreenCapture from 'expo-screen-capture';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { SPLASH_COLORS } from '@/constants/theme';
import { useIsDark } from '@/hooks/use-theme';
import { UpdatesProvider } from '@/updates/updates-context';
import { DriveSync } from '@/vault/drive-sync';
import { EntriesProvider } from '@/vault/entries-context';
import { PreferencesProvider, usePreferences } from '@/vault/preferences';
import { useVault, VaultProvider } from '@/vault/session';

/** Which screens exist depends on the vault: none yet, locked, or unlocked. Changing state moves the person. */
function RootNavigator() {
  const { status } = useVault();
  const splashColor = useIsDark() ? SPLASH_COLORS.dark : SPLASH_COLORS.light;

  if (status === 'loading') return <View style={{ flex: 1, backgroundColor: splashColor }} />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={status !== 'unlocked'}>
        <Stack.Screen name="index" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'new'}>
        <Stack.Screen name="setup" />
        <Stack.Screen name="restore" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'locked'}>
        <Stack.Screen name="forgot" />
        <Stack.Screen name="recover" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'unlocked'}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="entry/[id]" />
        <Stack.Screen name="entry/form" />
        <Stack.Screen name="card/[id]" />
        <Stack.Screen name="card/form" />
        <Stack.Screen name="account/[id]" />
        <Stack.Screen name="account/form" />
        <Stack.Screen name="account/share" />
        <Stack.Screen name="deleted" />
        <Stack.Screen name="change-password" />
        <Stack.Screen name="pin" />
        <Stack.Screen name="backup" />
        <Stack.Screen name="settings/appearance" />
        <Stack.Screen name="settings/unlocking" />
        <Stack.Screen name="settings/autofill" />
        <Stack.Screen name="settings/protection" />
        <Stack.Screen name="settings/updates" />
        <Stack.Screen name="settings/whats-new" />
        <Stack.Screen name="import" />
      </Stack.Protected>
    </Stack>
  );
}

/** Keeps the app out of screenshots, screen recordings and the recent-apps preview while the setting is on. */
function ScreenshotGuard() {
  const { blockScreenshots } = usePreferences().preferences;

  useEffect(() => {
    if (blockScreenshots) void ScreenCapture.preventScreenCaptureAsync();
    else void ScreenCapture.allowScreenCaptureAsync();
  }, [blockScreenshots]);

  return null;
}

export default function RootLayout() {
  return (
    <PreferencesProvider>
      <ScreenshotGuard />
      <VaultProvider>
        <StatusBar style="auto" />
        <EntriesProvider>
          <DriveSync />
          <UpdatesProvider>
            <RootNavigator />
          </UpdatesProvider>
        </EntriesProvider>
      </VaultProvider>
    </PreferencesProvider>
  );
}
