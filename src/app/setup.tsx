import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { ErrorText, PasswordField, StrengthMeter } from '@/components/fields';
import { Icon } from '@/components/icon';
import { PlainScreen } from '@/components/plain-screen';
import { Mono, Radius } from '@/constants/theme';
import { createRecoveryCode } from '@/crypto/recovery-code';
import { useTheme } from '@/hooks/use-theme';
import { useVault } from '@/vault/session';
import { findMasterPasswordProblem, rateStrength } from '@/vault/strength';

type Step = 'password' | 'warning' | 'recovery' | 'biometrics';

const STEPS: Step[] = ['password', 'warning', 'recovery', 'biometrics'];

export default function SetupScreen() {
  const theme = useTheme();
  const vault = useVault();
  const [step, setStep] = useState<Step>('password');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [recoveryCode] = useState(createRecoveryCode);
  const [codeSaved, setCodeSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const problem = findMasterPasswordProblem(password);
  const mismatch = repeat.length > 0 && repeat !== password;
  const passwordReady = problem == null && repeat === password;

  function goBack() {
    setError('');
    if (step === 'password') router.back();
    else setStep(STEPS[STEPS.indexOf(step) - 1]);
  }

  async function finish(useBiometrics: boolean) {
    setBusy(true);
    setError('');
    try {
      // On success the vault opens and the app moves to the Vault tab by itself.
      await vault.createVault(password, recoveryCode, useBiometrics);
    } catch {
      setError(useBiometrics ? 'Fingerprint was not confirmed. Try again or skip.' : 'Could not create the vault.');
      setBusy(false);
    }
  }

  const stepLabel = (
    <Text style={[styles.step, { color: theme.textSecondary }]}>
      Step {STEPS.indexOf(step) + 1} of {STEPS.length}
    </Text>
  );

  if (step === 'password') {
    return (
      <PlainScreen
        onBack={goBack}
        footer={<PrimaryButton label="Continue" disabled={!passwordReady} onPress={() => setStep('warning')} />}>
        {stepLabel}
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Create your master password
        </Text>
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          This one password opens your vault. Make it long. Four unrelated words work well.
        </Text>
        <PasswordField label="Master password" value={password} onChangeText={setPassword} autoFocus />
        <StrengthMeter strength={rateStrength(password)} />
        <PasswordField label="Type it again" value={repeat} onChangeText={setRepeat} />
        <ErrorText
          message={mismatch ? 'The two passwords do not match.' : password.length > 0 && problem ? problem : ''}
        />
      </PlainScreen>
    );
  }

  if (step === 'warning') {
    return (
      <PlainScreen
        onBack={goBack}
        footer={<PrimaryButton label="Continue" disabled={!understood} onPress={() => setStep('recovery')} />}>
        {stepLabel}
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          There is no reset
        </Text>
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          Your master password is never stored and never leaves this phone. Nobody can send you a reset link,
          because nobody else has it.
        </Text>
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          If you forget it, the recovery code on the next step is the only way back in. Without the code, the
          vault has to be erased.
        </Text>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: understood }}
          onPress={() => setUnderstood(!understood)}
          style={[styles.tickRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View
            style={[
              styles.tick,
              { borderColor: theme.accentText, backgroundColor: understood ? theme.accentText : 'transparent' },
            ]}>
            {understood && <Icon name="check" color={theme.background} size={18} />}
          </View>
          <Text style={[styles.tickLabel, { color: theme.text }]}>
            I understand that nobody can reset my master password for me.
          </Text>
        </Pressable>
      </PlainScreen>
    );
  }

  if (step === 'recovery') {
    return (
      <PlainScreen
        onBack={goBack}
        footer={<PrimaryButton label="Continue" disabled={!codeSaved} onPress={() => setStep('biometrics')} />}>
        {stepLabel}
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Write down your recovery code
        </Text>
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          If you forget your master password, this code opens the vault and lets you choose a new one. It is
          shown only now. Write it on paper and keep it somewhere safe at home, not on this phone.
        </Text>
        <View
          accessible
          accessibilityLabel={`Recovery code: ${recoveryCode.split('').join(' ')}`}
          style={[styles.codeBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {recoveryCode.split('-').map((group, index) => (
            <Text key={index} style={[styles.codeGroup, { color: theme.text }]}>
              {group}
            </Text>
          ))}
        </View>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: codeSaved }}
          onPress={() => setCodeSaved(!codeSaved)}
          style={[styles.tickRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View
            style={[
              styles.tick,
              { borderColor: theme.accentText, backgroundColor: codeSaved ? theme.accentText : 'transparent' },
            ]}>
            {codeSaved && <Icon name="check" color={theme.background} size={18} />}
          </View>
          <Text style={[styles.tickLabel, { color: theme.text }]}>I have written the code down.</Text>
        </Pressable>
      </PlainScreen>
    );
  }

  return (
    <PlainScreen
      onBack={busy ? undefined : goBack}
      footer={
        vault.biometricsAvailable ? (
          <>
            <PrimaryButton label="Turn on fingerprint unlock" disabled={busy} onPress={() => finish(true)} />
            <SecondaryButton
              label="Not now"
              color={theme.accentText}
              disabled={busy}
              onPress={() => finish(false)}
            />
          </>
        ) : (
          <PrimaryButton label="Create my vault" disabled={busy} onPress={() => finish(false)} />
        )
      }>
      {stepLabel}
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        Unlock with your fingerprint
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        {vault.biometricsAvailable
          ? 'Open the vault with a touch. The master password still works, and is asked for again if the fingerprints on this phone change.'
          : 'This phone has no fingerprint or face set up, so the vault will open with your master password. You can turn this on later in Settings.'}
      </Text>
      <Text accessibilityLiveRegion="polite" style={[styles.body, { color: theme.textSecondary }]}>
        {busy ? 'Creating your vault…' : ''}
      </Text>
      <ErrorText message={error} />
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  step: { fontSize: 13 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
  tickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderRadius: Radius.card,
    marginTop: 6,
  },
  codeBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 22,
    rowGap: 12,
    padding: 18,
    borderWidth: 1,
    borderRadius: Radius.card,
  },
  codeGroup: { fontFamily: Mono, fontSize: 22, letterSpacing: 2, width: '40%', textAlign: 'center' },
  tick: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tickLabel: { flex: 1, fontSize: 15, lineHeight: 21 },
});
