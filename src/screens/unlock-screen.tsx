import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { ErrorText, PasswordField } from '@/components/fields';
import { KeyholeArt } from '@/components/keyhole-art';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Text, Title } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { PIN_MAX_LENGTH, PIN_MIN_LENGTH } from '@/vault/pin';
import { useVault } from '@/vault/session';

function formatWait(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  if (seconds < 60) return `${seconds} s`;
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

type Method = 'fingerprint' | 'pin' | 'password';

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
  const [chosen, setChosen] = useState<Method | null>(null);

  const waitMs = Math.max(0, lockedUntil - now);
  const method = findMethod();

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

  /** What the person chose, as long as it still works: a wrong PIN or a changed fingerprint can turn one off. */
  function findMethod(): Method {
    if (chosen === 'password') return 'password';
    if (chosen === 'pin' && vault.pinOn) return 'pin';
    if (vault.biometricsOn) return 'fingerprint';
    return vault.pinOn ? 'pin' : 'password';
  }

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

  function switchTo(next: Method) {
    setMessage('');
    setPin('');
    setPassword('');
    setChosen(next);
  }

  async function unlockWithBiometrics() {
    setMessage('');
    const result = await vault.unlockWithBiometrics();
    if (result === 'stale') {
      setMessage('The fingerprints on this phone changed. Use your master password, then turn fingerprint unlock on again in Settings.');
    }
  }

  const link = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <Text style={[styles.linkText, { color: theme.accentText }]}>{label}</Text>
    </Pressable>
  );

  const purpose = fillInto == null ? ' to open it.' : ` to fill in ${fillInto}.`;

  if (method === 'fingerprint') {
    return (
      <PlainScreen
        top={<KeyholeArt />}
        footer={
          <>
            <PrimaryButton label="Use fingerprint" icon="fingerprint" onPress={unlockWithBiometrics} />
            <View style={styles.choices}>
              {vault.pinOn && (
                <View style={styles.choice}>
                  <SecondaryButton label="PIN" onPress={() => switchTo('pin')} />
                </View>
              )}
              <View style={styles.choice}>
                <SecondaryButton label="Master password" onPress={() => switchTo('password')} />
              </View>
            </View>
          </>
        }>
        <Title>Vault locked</Title>
        <Body>Use your fingerprint{purpose}</Body>
        <ErrorText message={message} />
      </PlainScreen>
    );
  }

  const usingPin = method === 'pin';

  return (
    <PlainScreen
      top={<KeyholeArt compact />}
      footer={
        <PrimaryButton
          label={busy ? 'Unlocking…' : 'Unlock'}
          disabled={busy || (usingPin ? pin.length < PIN_MIN_LENGTH : waitMs > 0 || password.length === 0)}
          onPress={usingPin ? unlockWithPin : unlockWithPassword}
        />
      }>
      <Title>Vault locked</Title>
      <Body>
        {usingPin ? 'Enter your PIN' : 'Enter your master password'}
        {purpose}
      </Body>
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
      {vault.biometricsOn && link('Use fingerprint instead', () => switchTo('fingerprint'))}
      {vault.pinOn && !usingPin && link('Use PIN instead', () => switchTo('pin'))}
      {usingPin && link('Use master password instead', () => switchTo('password'))}
      {fillInto == null && link('Forgot your master password?', () => router.push('/forgot'))}
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', gap: 12 },
  choice: { flex: 1 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 16, fontWeight: '600' },
});
