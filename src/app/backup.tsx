import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { ErrorText, PasswordField } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { decryptBackup, encryptBackup, UnreadableEnvelopeError, WrongPasswordError } from '@/crypto/envelope';
import { useTheme } from '@/hooks/use-theme';
import { nameBackupFile, parseBackup, serializeBackup, UnreadableBackupError } from '@/vault/backup';
import { pickBackupFile, saveBackupFile } from '@/vault/backup-files';
import { useEntries } from '@/vault/entries-context';
import { usePreferences } from '@/vault/preferences';
import { useVault } from '@/vault/session';

const count = (n: number) => `${n} ${n === 1 ? 'password' : 'passwords'}`;

/** Export the vault to an encrypted file, or replace the vault with the contents of one. */
export default function BackupScreen() {
  const theme = useTheme();
  const vault = useVault();
  const { entries, replaceAll } = useEntries();
  const { change } = usePreferences();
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

  async function restoreBackup() {
    setBusy(true);
    setMessage({ text: '', good: false });
    try {
      const picked = await vault.withoutAutoLock(pickBackupFile);
      if (picked == null) return;
      const restored = parseBackup(await decryptBackup(password, picked.text));
      Alert.alert(
        'Replace this vault?',
        `Everything in the vault now (${count(entries.length)}) will be replaced by what is in ${picked.name} (${count(restored.length)}). This cannot be undone.`,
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
      if (error instanceof WrongPasswordError) fail('That password does not open this backup file.');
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
            onPress={restoreBackup}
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
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
  good: { fontSize: 14, minHeight: 18 },
});
