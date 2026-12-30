import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { ErrorText, PasswordField, StrengthMeter } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { RecoveryCodeCard } from '@/components/recovery-code-card';
import { Body, Text, Title } from '@/components/text';
import { TickRow } from '@/components/tick-row';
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
        <Title>Create your master password</Title>
        <Body>
          This one password opens your vault. Make it long. Four unrelated words work well.
        </Body>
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
        <Title>There is no reset</Title>
        <Body>
          Your master password is never stored and never leaves this phone. Nobody can send you a reset link,
          because nobody else has it.
        </Body>
        <Body>
          If you forget it, the recovery code on the next step is the only way back in. Without the code, the
          vault has to be erased.
        </Body>
        <TickRow
          label="I understand that nobody can reset my master password for me."
          checked={understood}
          onChange={setUnderstood}
        />
      </PlainScreen>
    );
  }

  if (step === 'recovery') {
    return (
      <PlainScreen
        onBack={goBack}
        footer={<PrimaryButton label="Continue" disabled={!codeSaved} onPress={() => setStep('biometrics')} />}>
        {stepLabel}
        <Title>Write down your recovery code</Title>
        <Body>
          If you forget your master password, this code opens the vault and lets you choose a new one. It is
          shown only now. Write it on paper and keep it somewhere safe at home, not on this phone.
        </Body>
        <RecoveryCodeCard code={recoveryCode} saved={codeSaved} onSavedChange={setCodeSaved} />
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
            <SecondaryButton label="Not now" disabled={busy} onPress={() => finish(false)} />
          </>
        ) : (
          <PrimaryButton label="Create my vault" disabled={busy} onPress={() => finish(false)} />
        )
      }>
      {stepLabel}
      <Title>Unlock with your fingerprint</Title>
      <Body>
        {vault.biometricsAvailable
          ? 'Open the vault with a touch. The master password still works, and is asked for again if the fingerprints on this phone change.'
          : 'This phone has no fingerprint or face set up, so the vault will open with your master password. You can turn this on later in Settings.'}
      </Body>
      <Text accessibilityLiveRegion="polite" style={[styles.body, { color: theme.textSecondary }]}>
        {busy ? 'Creating your vault…' : ''}
      </Text>
      <ErrorText message={error} />
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  step: { fontSize: 14 },
  body: { fontSize: 16, lineHeight: 23 },
});
