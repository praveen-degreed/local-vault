import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '@/components/buttons';
import { ErrorText, PasswordField, StrengthMeter, TextField } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { normalizeRecoveryCode } from '@/crypto/recovery-code';
import { useTheme } from '@/hooks/use-theme';
import { useVault } from '@/vault/session';
import { findMasterPasswordProblem, rateStrength } from '@/vault/strength';

export default function RecoverScreen() {
  const theme = useTheme();
  const vault = useVault();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const problem = findMasterPasswordProblem(password);
  const mismatch = repeat.length > 0 && repeat !== password;
  const ready = normalizeRecoveryCode(code) != null && problem == null && repeat === password;

  async function recover() {
    setBusy(true);
    setError('');
    try {
      // On success the vault opens and the app moves to the Vault tab by itself.
      const result = await vault.recoverWithCode(code, password);
      if (result.outcome === 'unlocked') return;
      const seconds = Math.ceil(result.waitMs / 1000);
      setError(
        result.outcome === 'wrong' && seconds === 0
          ? 'That recovery code does not open this vault. Check each character.'
          : `Too many wrong tries. Try again in ${seconds} s.`,
      );
    } catch {
      setError('The vault could not be opened.');
    }
    setBusy(false);
  }

  return (
    <PlainScreen
      onBack={() => router.back()}
      footer={
        <PrimaryButton label={busy ? 'Opening…' : 'Open vault and set password'} disabled={busy || !ready} onPress={recover} />
      }>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        Use your recovery code
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        Type the 32-character code you wrote down. Dashes, spaces and capital letters do not matter.
      </Text>
      <TextField
        label="Recovery code"
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
      />
      <PasswordField label="New master password" value={password} onChangeText={setPassword} />
      <StrengthMeter strength={rateStrength(password)} />
      <PasswordField label="Type it again" value={repeat} onChangeText={setRepeat} />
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
