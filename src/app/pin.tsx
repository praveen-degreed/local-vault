import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { ErrorText, PasswordField } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { useTheme } from '@/hooks/use-theme';
import { findPinProblem, PIN_MAX_LENGTH, PIN_MIN_LENGTH, PIN_TRIES } from '@/vault/pin';
import { useVault } from '@/vault/session';

export default function PinScreen() {
  const theme = useTheme();
  const vault = useVault();
  const [pin, setPin] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const problem = findPinProblem(pin);
  const mismatch = repeat.length > 0 && repeat !== pin;
  const ready = problem == null && repeat === pin;

  async function save() {
    setBusy(true);
    setError('');
    try {
      await vault.setPin(pin);
      router.back();
      return;
    } catch {
      setError('The PIN could not be saved.');
    }
    setBusy(false);
  }

  async function remove() {
    await vault.removePin();
    router.back();
  }

  return (
    <PlainScreen
      onBack={() => router.back()}
      footer={
        <>
          <PrimaryButton
            label={busy ? 'Saving…' : vault.pinOn ? 'Change PIN' : 'Turn on PIN unlock'}
            disabled={busy || !ready}
            onPress={save}
          />
          {vault.pinOn && <SecondaryButton label="Remove PIN" color={theme.danger} disabled={busy} onPress={remove} />}
        </>
      }>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        PIN unlock
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        A PIN opens the vault faster than the master password. It is easier to guess, so after {PIN_TRIES} wrong
        PINs in a row it is removed and only the master password opens the vault.
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        The PIN works on this phone only. Backups and restoring still use the master password. Do not reuse your
        phone or bank PIN.
      </Text>
      <PasswordField
        label={`New PIN (${PIN_MIN_LENGTH} to ${PIN_MAX_LENGTH} digits)`}
        value={pin}
        onChangeText={setPin}
        keyboardType="number-pad"
        maxLength={PIN_MAX_LENGTH}
      />
      <PasswordField
        label="Type the PIN again"
        value={repeat}
        onChangeText={setRepeat}
        keyboardType="number-pad"
        maxLength={PIN_MAX_LENGTH}
      />
      <ErrorText message={error || (mismatch ? 'The two PINs do not match.' : pin.length > 0 && problem ? problem : '')} />
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
});
