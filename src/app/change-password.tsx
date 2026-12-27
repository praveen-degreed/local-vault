import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '@/components/buttons';
import { ErrorText, PasswordField, StrengthMeter } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { useTheme } from '@/hooks/use-theme';
import { useEntries } from '@/vault/entries-context';
import { useVault } from '@/vault/session';
import { findMasterPasswordProblem, rateStrength } from '@/vault/strength';

export default function ChangePasswordScreen() {
  const theme = useTheme();
  const vault = useVault();
  const { markChanged } = useEntries();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const problem = findMasterPasswordProblem(password);
  const mismatch = repeat.length > 0 && repeat !== password;
  const ready = current.length > 0 && problem == null && repeat === password;

  async function save() {
    setBusy(true);
    setError('');
    try {
      if (await vault.changePassword(current, password)) {
        // The Drive backup opens with the master password, so it is saved again under the new one.
        markChanged();
        router.back();
        return;
      }
      setError('The current master password is not right.');
    } catch {
      setError('Could not change the master password.');
    }
    setBusy(false);
  }

  return (
    <PlainScreen
      onBack={() => router.back()}
      footer={
        <PrimaryButton label={busy ? 'Changing…' : 'Change master password'} disabled={busy || !ready} onPress={save} />
      }>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        Change master password
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        Your saved passwords and your recovery code stay the same. Backup files made earlier still need the old
        master password.
      </Text>
      <PasswordField label="Current master password" value={current} onChangeText={setCurrent} />
      <PasswordField label="New master password" value={password} onChangeText={setPassword} />
      <StrengthMeter strength={rateStrength(password)} />
      <PasswordField label="Type the new one again" value={repeat} onChangeText={setRepeat} />
      <ErrorText
        message={
          error || (mismatch ? 'The two passwords do not match.' : password.length > 0 && problem ? problem : '')
        }
      />
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
});
