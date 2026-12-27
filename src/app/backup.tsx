import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { ErrorText, PasswordField } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { decryptBackup, encryptBackup, UnreadableEnvelopeError, WrongPasswordError } from '@/crypto/envelope';
import { useTheme } from '@/hooks/use-theme';
import { nameBackupFile, parseBackup, serializeBackup, UnreadableBackupError } from '@/vault/backup';
import { pickBackupFile, saveBackupFile } from '@/vault/backup-files';
import { downloadDriveBackup, DriveError, uploadDriveBackup } from '@/vault/drive';
import { connectDrive, disconnectDrive, withDrive } from '@/vault/drive-account';
import { useEntries } from '@/vault/entries-context';
import { usePreferences } from '@/vault/preferences';
import { useVault } from '@/vault/session';

const count = (n: number) => `${n} ${n === 1 ? 'password' : 'passwords'}`;

/** Export the vault to an encrypted file, or replace the vault with the contents of one. */
export default function BackupScreen() {
  const theme = useTheme();
  const vault = useVault();
  const { entries, replaceAll } = useEntries();
  const { preferences, change } = usePreferences();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ text: '', good: false });

  const fail = (text: string) => setMessage({ text, good: false });

  async function exportBackup() {
    setBusy(true);
    setMessage({ text: '', good: false });
    try {
      if (!(await vault.verifyPassword(password))) {
        fail('That is not the master password.');
        return;
      }
      const now = Date.now();
      const encrypted = await encryptBackup(password, serializeBackup(entries, now));
      const name = nameBackupFile(now);
      const outcome = await vault.withoutAutoLock(() => saveBackupFile(name, encrypted));
      if (outcome === 'cancelled') return;
      change({ lastBackupAt: now });
      setPassword('');
      setMessage({
        text:
          outcome === 'saved'
            ? `Saved as ${name}. Copy it somewhere other than this phone.`
            : 'Backup file made. Check that it was saved where you sent it.',
        good: true,
      });
    } catch {
      fail('The backup could not be made.');
    } finally {
      setBusy(false);
    }
  }

  const failDrive = (error: unknown) => {
    const reason = error instanceof DriveError ? error.reason : 'failed';
    if (reason === 'offline') fail('No connection. Nothing was changed.');
    else if (reason === 'signed-out') {
      change({ driveEmail: null });
      fail('Google sign-in has expired. Connect Google Drive again.');
    } else fail('Google Drive did not accept the request. Nothing was changed.');
  };

  async function connect() {
    setBusy(true);
    setMessage({ text: '', good: false });
    try {
      const email = await vault.withoutAutoLock(connectDrive);
      if (email != null) change({ driveEmail: email });
    } catch {
      fail('Google sign-in did not finish.');
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    await disconnectDrive().catch(() => {});
    change({ driveEmail: null, lastDriveBackupAt: null });
    setMessage({ text: 'Disconnected. The backup already in Drive was left there.', good: true });
    setBusy(false);
  }

  async function backUpToDrive() {
    setBusy(true);
    setMessage({ text: '', good: false });
    try {
      if (!(await vault.verifyPassword(password))) {
        fail('That is not the master password.');
        return;
      }
      const now = Date.now();
      const encrypted = await encryptBackup(password, serializeBackup(entries, now));
      await vault.withoutAutoLock(() => withDrive((token) => uploadDriveBackup(token, encrypted)));
      change({ lastDriveBackupAt: now, lastBackupAt: now });
      setPassword('');
      setMessage({ text: `Saved ${count(entries.length)} to Google Drive, encrypted.`, good: true });
    } catch (error) {
      failDrive(error);
    } finally {
      setBusy(false);
    }
  }

  async function restoreBackup(fromDrive = false) {
    setBusy(true);
    setMessage({ text: '', good: false });
    try {
      let picked: { name: string; text: string } | null;
      if (fromDrive) {
        const text = await vault.withoutAutoLock(() => withDrive((token) => downloadDriveBackup(token)));
        if (text == null) {
          fail('There is no backup in Google Drive yet.');
          return;
        }
        picked = { name: 'Google Drive', text };
      } else picked = await vault.withoutAutoLock(pickBackupFile);
      if (picked == null) return;
      const from = picked.name;
      const restored = parseBackup(await decryptBackup(password, picked.text));
      Alert.alert(
        'Replace this vault?',
        `Everything in the vault now (${count(entries.length)}) will be replaced by what is in ${from} (${count(restored.length)}). This cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Replace',
            style: 'destructive',
            onPress: async () => {
              await replaceAll(restored);
              setPassword('');
              setMessage({ text: `Restored ${count(restored.length)}.`, good: true });
            },
          },
        ],
      );
    } catch (error) {
      if (error instanceof DriveError) failDrive(error);
      else if (error instanceof WrongPasswordError) fail('That password does not open this backup.');
      else if (error instanceof UnreadableEnvelopeError || error instanceof UnreadableBackupError) {
        fail('That file is not a LocalVault backup.');
      } else fail('The backup could not be restored.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PlainScreen
      onBack={() => router.back()}
      footer={
        <>
          <PrimaryButton
            label={busy ? 'Working…' : 'Export a backup file'}
            disabled={busy || password === ''}
            onPress={exportBackup}
          />
          <SecondaryButton
            label="Restore from a backup file"
            color={theme.accentText}
            disabled={busy || password === ''}
            onPress={() => restoreBackup()}
          />
        </>
      }>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        Backup file
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        A backup is one encrypted file with every password in it. Nobody can read it without the master password
        it was made with. Save it somewhere other than this phone.
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        To export, enter your master password. To restore, enter the master password the backup was made with.
      </Text>
      <PasswordField label="Master password" value={password} onChangeText={setPassword} />
      {message.good ? (
        <Text accessibilityLiveRegion="polite" style={[styles.good, { color: theme.success }]}>
          {message.text}
        </Text>
      ) : (
        <ErrorText message={message.text} />
      )}
      <View style={[styles.drive, { borderTopColor: theme.border }]}>
        <Text accessibilityRole="header" style={[styles.subtitle, { color: theme.text }]}>
          Google Drive
        </Text>
        {preferences.driveEmail == null ? (
          <>
            <Text style={[styles.body, { color: theme.textSecondary }]}>
              Optional. Keeps the same encrypted backup in a hidden folder of your Google Drive that only this app
              can open. Google cannot read it, and the app cannot see anything else in your Drive.
            </Text>
            <SecondaryButton label="Connect Google Drive" color={theme.accentText} disabled={busy} onPress={connect} />
          </>
        ) : (
          <>
            <Text style={[styles.body, { color: theme.textSecondary }]}>
              Connected as {preferences.driveEmail}.{' '}
              {preferences.lastDriveBackupAt == null
                ? 'Nothing saved to Drive from this phone yet.'
                : `Last saved ${new Date(preferences.lastDriveBackupAt).toLocaleString()}.`}{' '}
              It is saved only when you tap the button, so do it after adding or changing passwords.
            </Text>
            <SecondaryButton
              label="Back up to Google Drive"
              color={theme.accentText}
              disabled={busy || password === ''}
              onPress={backUpToDrive}
            />
            <SecondaryButton
              label="Restore from Google Drive"
              color={theme.accentText}
              disabled={busy || password === ''}
              onPress={() => restoreBackup(true)}
            />
            <SecondaryButton label="Disconnect Google Drive" color={theme.danger} disabled={busy} onPress={disconnect} />
          </>
        )}
      </View>
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
  good: { fontSize: 14, minHeight: 18 },
  subtitle: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  drive: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 20, gap: 12 },
});
