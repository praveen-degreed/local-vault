import { router } from 'expo-router';
import { useState } from 'react';

import { Card, ChoiceRow, Divider, LinkRow, SwitchRow } from '@/components/card';
import { ErrorText } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { Title } from '@/components/text';
import { AUTO_LOCK_CHOICES, usePreferences } from '@/vault/preferences';
import { useVault } from '@/vault/session';

export default function UnlockingScreen() {
  const vault = useVault();
  const { preferences, change } = usePreferences();
  const [error, setError] = useState('');

  async function toggleBiometrics(on: boolean) {
    setError('');
    try {
      await vault.setBiometrics(on);
    } catch {
      setError('Fingerprint was not confirmed, so nothing changed.');
    }
  }

  return (
    <PlainScreen onBack={() => router.back()}>
      <Title>Unlocking</Title>
      <Card>
        <SwitchRow
          label="Fingerprint unlock"
          hint={vault.biometricsAvailable ? undefined : "Set up a fingerprint or face in the phone's settings first."}
          disabled={!vault.biometricsAvailable}
          value={vault.biometricsOn}
          onChange={(on) => void toggleBiometrics(on)}
        />
        <Divider />
        <LinkRow
          label="PIN unlock"
          hint={vault.pinOn ? 'On. Tap to change or remove the PIN.' : 'Off. Tap to set a PIN for this phone.'}
          opens
          onPress={() => router.push('/pin')}
        />
        <Divider />
        <ChoiceRow
          label="Lock after leaving the app"
          choices={AUTO_LOCK_CHOICES}
          value={preferences.autoLockSeconds}
          onChange={(autoLockSeconds) => change({ autoLockSeconds })}
        />
        <Divider />
        <LinkRow label="Change master password" opens onPress={() => router.push('/change-password')} />
      </Card>
      <ErrorText message={error} />
    </PlainScreen>
  );
}
