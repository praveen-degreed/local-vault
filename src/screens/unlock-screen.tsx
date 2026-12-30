import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { ErrorText, PasswordField } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { Brand } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { PIN_MAX_LENGTH, PIN_MIN_LENGTH } from '@/vault/pin';
import { useVault } from '@/vault/session';

function formatWait(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  if (seconds < 60) return `${seconds} s`;
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

type Props = {
  /** Where a login is about to be filled in. Given by the autofill screen, which has no other screens to go to. */
  fillInto?: string;
};

export function UnlockScreen({ fillInto }: Props) {
  const theme = useTheme();
  const vault = useVault();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const [pin, setPin] = useState('');
  const [preferPassword, setPreferPassword] = useState(false);

  const waitMs = Math.max(0, lockedUntil - now);
  const usingPin = vault.pinOn && !preferPassword;

  useEffect(() => {
    void vault.getUnlockWaitMs().then(startWait);
    // Only on first show: the wait is then tracked from the unlock results.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // The person just tapped "Fill in with LocalVault", so ask for the fingerprint without another tap.
    if (fillInto != null && vault.biometricsOn) void unlockWithBiometrics();
    // Only on first show; after that the button asks again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (lockedUntil === 0) return;
    const timer = setInterval(() => {
      if (Date.now() >= lockedUntil) setLockedUntil(0);
      else setNow(Date.now());
    }, 500);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  function startWait(ms: number) {
    setNow(Date.now());
    setLockedUntil(ms > 0 ? Date.now() + ms : 0);
  }

  async function unlockWithPassword() {
    setBusy(true);
    setMessage('');
    try {
      // On success the vault opens and the app moves to the Vault tab by itself.
      const result = await vault.unlockWithPassword(password);
      if (result.outcome === 'unlocked') return;
      setPassword('');
      startWait(result.waitMs);
      setMessage(result.outcome === 'wrong' ? 'That is not the master password.' : '');
    } catch {
      setMessage('The vault could not be opened.');
    }
    setBusy(false);
  }

  async function unlockWithPin() {
    setBusy(true);
    setMessage('');
    try {
      const result = await vault.unlockWithPin(pin);
      if (result.outcome === 'unlocked') return;
      setPin('');
      if (result.outcome === 'wrong') {
        const tries = result.triesLeft === 1 ? '1 try' : `${result.triesLeft} tries`;
        setMessage(`That is not the PIN. ${tries} left before the PIN is removed.`);
      } else {
        setMessage('Too many wrong PINs, so the PIN was removed. Use your master password, then set a PIN again in Settings.');
      }
    } catch {
      setMessage('The vault could not be opened.');
    }
    setBusy(false);
  }

  function switchMethod() {
    setMessage('');
    setPin('');
    setPassword('');
    setPreferPassword(!preferPassword);
  }

  async function unlockWithBiometrics() {
    setMessage('');
    const result = await vault.unlockWithBiometrics();
    if (result === 'stale') {
      setMessage('The fingerprints on this phone changed. Use your master password, then turn fingerprint unlock on again in Settings.');
    }
  }

  return (
    <PlainScreen
      footer={
        <>
          {usingPin ? (
            <PrimaryButton
              label={busy ? 'Unlocking…' : 'Unlock'}
              disabled={busy || pin.length < PIN_MIN_LENGTH}
              onPress={unlockWithPin}
            />
          ) : (
            <PrimaryButton
              label={busy ? 'Unlocking…' : 'Unlock'}
              disabled={busy || waitMs > 0 || password.length === 0}
              onPress={unlockWithPassword}
            />
          )}
          {vault.biometricsOn && (
            <SecondaryButton
              label="Use fingerprint"
              color={theme.accentText}
              disabled={busy}
              onPress={unlockWithBiometrics}
            />
          )}
        </>
      }>
      <View style={styles.badge}>
        <Image source={require('../../assets/images/brand-mark.png')} style={styles.mark} />
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        Vault locked
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        {usingPin ? 'Enter your PIN' : 'Enter your master password'}
        {fillInto == null ? ' to open it.' : ` to fill in ${fillInto}.`}
      </Text>
      {usingPin ? (
        <>
          <PasswordField
            label="PIN"
            value={pin}
            onChangeText={setPin}
            editable={!busy}
            keyboardType="number-pad"
            maxLength={PIN_MAX_LENGTH}
            onSubmitEditing={unlockWithPin}
          />
          <ErrorText message={message} />
        </>
      ) : (
        <>
          <PasswordField
            label="Master password"
            value={password}
            onChangeText={setPassword}
            editable={!busy && waitMs === 0}
            onSubmitEditing={unlockWithPassword}
          />
          <ErrorText message={waitMs > 0 ? `Too many wrong tries. Try again in ${formatWait(waitMs)}.` : message} />
        </>
      )}
      {vault.pinOn && (
        <Pressable accessibilityRole="link" onPress={switchMethod} style={styles.link}>
          <Text style={[styles.linkText, { color: theme.accentText }]}>
            {usingPin ? 'Use master password instead' : 'Use PIN instead'}
          </Text>
        </Pressable>
      )}
      {fillInto == null && (
        <Pressable accessibilityRole="link" onPress={() => router.push('/forgot')} style={styles.link}>
          <Text style={[styles.linkText, { color: theme.accentText }]}>Forgot your master password?</Text>
        </Pressable>
      )}
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: Brand.gradientStart,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
  },
  mark: { width: 36, height: 36 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 15, fontWeight: '500' },
});
