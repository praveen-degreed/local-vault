import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Share, StyleSheet } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { Card } from '@/components/card';
import { ErrorText } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Text, Title } from '@/components/text';
import { TickRow } from '@/components/tick-row';
import { useNotice } from '@/hooks/use-notice';
import { useTheme } from '@/hooks/use-theme';
import { listDetails, writeMessage } from '@/vault/bank-account';
import { copySecret } from '@/vault/clipboard';
import { useEntries } from '@/vault/entries-context';
import { usePreferences } from '@/vault/preferences';

/** Picks which details of a bank account to send, and shows the message before it leaves the app. */
export default function ShareAccountScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const account = useEntries().accounts.find((candidate) => candidate.id === id);
  const seconds = usePreferences().preferences.clipboardSeconds;
  const [left, setLeft] = useState<readonly string[]>([]);
  const [notice, setNotice] = useNotice();
  const [error, setError] = useState('');

  const details = account == null ? [] : listDetails(account);
  const message = writeMessage(details.filter(({ label }) => !left.includes(label)));

  async function share() {
    setError('');
    try {
      await Share.share({ message });
    } catch {
      setError('Could not open the list of apps. Use Copy instead.');
    }
  }

  async function copy() {
    await copySecret(message, seconds);
    setNotice(`Copied. The clipboard clears in ${seconds} seconds.`);
  }

  if (account == null) {
    return (
      <PlainScreen onBack={() => router.back()}>
        <Body>This bank account is no longer in the vault.</Body>
      </PlainScreen>
    );
  }

  return (
    <PlainScreen
      onBack={() => router.back()}
      footer={
        <>
          {error !== '' && <ErrorText message={error} />}
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.notice, { color: theme.success }, notice === '' && styles.noNotice]}>
            {notice}
          </Text>
          <PrimaryButton icon="share" label="Choose an app" disabled={message === ''} onPress={share} />
          <SecondaryButton label="Copy" disabled={message === ''} onPress={copy} />
        </>
      }>
      <Title>Share {account.bank}</Title>
      <Card style={styles.message}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>The message</Text>
        <Text style={styles.text}>{message || 'Nothing to send.'}</Text>
      </Card>
      <Body>Untick what you do not want to send.</Body>
      {details.map(({ label }) => (
        <TickRow
          key={label}
          label={label}
          checked={!left.includes(label)}
          onChange={(checked) => setLeft(checked ? left.filter((other) => other !== label) : [...left, label])}
        />
      ))}
      <Body>Send it only to someone you trust. Nobody needs your PIN, password or a one-time code to pay you.</Body>
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  message: { paddingVertical: 16, gap: 6 },
  label: { fontSize: 14 },
  text: { fontSize: 17, lineHeight: 26, fontWeight: '500' },
  notice: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  noNotice: { height: 0 },
});
