import { router } from 'expo-router';
import { useState } from 'react';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { ErrorText, PasswordField } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { RecoveryCodeCard } from '@/components/recovery-code-card';
import { Body, Title } from '@/components/text';
import { decryptAnyBackup, UnreadableEnvelopeError, WrongPasswordError } from '@/crypto/envelope';
import { createRecoveryCode } from '@/crypto/recovery-code';
import { parseBackup, UnreadableBackupError } from '@/vault/backup';
import { pickBackupFile } from '@/vault/backup-files';
import { describeContents, type VaultContents } from '@/vault/contents';
import { downloadDriveBackup, DriveError } from '@/vault/drive';
import { connectDrive, withDrive } from '@/vault/drive-account';
import { useVault } from '@/vault/session';

/** Starts a vault on this phone from a backup file. The backup's master password becomes the vault's. */
export default function RestoreScreen() {
  const vault = useVault();
  const [password, setPassword] = useState('');
  const [restored, setRestored] = useState<VaultContents | null>(null);
  const [recoveryCode] = useState(createRecoveryCode);
  const [codeSaved, setCodeSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  /** The encrypted backup from Google Drive, after signing in. Null when the person backs out. */
  async function fetchFromDrive(): Promise<string | null> {
    if ((await connectDrive()) == null) return null;
    const text = await withDrive((token) => downloadDriveBackup(token));
    if (text == null) setError('There is no LocalVault backup in that Google account.');
    return text;
  }

  async function openBackup(fromDrive = false) {
    setBusy(true);
    setError('');
    try {
      const text = fromDrive ? await fetchFromDrive() : ((await pickBackupFile())?.text ?? null);
      if (text != null) setRestored(parseBackup(await decryptAnyBackup(password, text)));
    } catch (problem) {
      if (problem instanceof DriveError) {
        setError(problem.reason === 'offline' ? 'No connection.' : 'Google Drive could not be reached.');
      } else if (problem instanceof WrongPasswordError) setError('That password does not open this backup.');
      else if (problem instanceof UnreadableEnvelopeError || problem instanceof UnreadableBackupError) {
        setError('That file is not a LocalVault backup.');
      } else setError('The backup could not be opened.');
    }
    setBusy(false);
  }

  async function finish(contents: VaultContents) {
    setBusy(true);
    setError('');
    try {
      // On success the vault opens and the app moves to the Vault tab by itself.
      await vault.createVault(password, recoveryCode, false, contents);
    } catch {
      setError('The vault could not be created.');
      setBusy(false);
    }
  }

  if (restored == null) {
    return (
      <PlainScreen
        onBack={() => router.back()}
        footer={
          <>
            <PrimaryButton
              label={busy ? 'Opening…' : 'Choose the backup file'}
              disabled={busy || password === ''}
              onPress={() => openBackup()}
            />
            <SecondaryButton
              label="Get it from Google Drive"
              disabled={busy || password === ''}
              onPress={() => openBackup(true)}
            />
          </>
        }>
        <Title>Restore from a backup file</Title>
        <Body>
          Enter the master password the backup was made with, then choose the file or get it from Google Drive. That password becomes the
          master password on this phone.
        </Body>
        <PasswordField label="Master password of the backup" value={password} onChangeText={setPassword} />
        <ErrorText message={error} />
      </PlainScreen>
    );
  }

  return (
    <PlainScreen
      onBack={busy ? undefined : () => setRestored(null)}
      footer={
        <PrimaryButton
          label={busy ? 'Restoring…' : `Restore ${describeContents(restored)}`}
          disabled={busy || !codeSaved}
          onPress={() => finish(restored)}
        />
      }>
      <Title>Write down your new recovery code</Title>
      <Body>
        The backup opened. This phone gets a new recovery code, and any older code stops working here. Write it
        on paper and keep it somewhere safe at home.
      </Body>
      <RecoveryCodeCard code={recoveryCode} saved={codeSaved} onSavedChange={setCodeSaved} />
      <ErrorText message={error} />
    </PlainScreen>
  );
}

