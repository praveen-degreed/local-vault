import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { SecondaryButton } from '@/components/buttons';
import { Card, Divider } from '@/components/card';
import { ErrorText } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Text, Title } from '@/components/text';
import { useNotice } from '@/hooks/use-notice';
import { useTheme } from '@/hooks/use-theme';
import { countDaysLeft, KEPT_DAYS, type DeletedItem } from '@/vault/deleted';
import { useEntries } from '@/vault/entries-context';

const KIND_NAMES = { password: 'Password', card: 'Bank card', account: 'Bank account' } as const;

/** What was deleted in the last days, to bring back or to delete for good. */
export default function DeletedScreen() {
  const theme = useTheme();
  const { deleted, bringBack, forget, forgetAll } = useEntries();
  const [now] = useState(() => Date.now());
  const [notice, setNotice] = useNotice();
  const [error, setError] = useState('');

  async function run(task: () => Promise<void>, done: string) {
    setError('');
    try {
      await task();
      setNotice(done);
    } catch {
      setError('That did not work. Try again.');
    }
  }

  function confirmForget(title: string, task: () => Promise<void>, done: string) {
    Alert.alert(title, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete for good', style: 'destructive', onPress: () => void run(task, done) },
    ]);
  }

  const action = (label: string, item: DeletedItem, color: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${item.name}`}
      onPress={onPress}
      style={styles.action}>
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </Pressable>
  );

  return (
    <PlainScreen
      onBack={() => router.back()}
      footer={
        <>
          {error !== '' && <ErrorText message={error} />}
          {/* Always there, so a screen reader notices when the text changes. */}
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.notice, { color: theme.success }, notice === '' && styles.noNotice]}>
            {notice}
          </Text>
        </>
      }>
      <Title>Recently deleted</Title>
      <Body>
        {deleted.length === 0
          ? `Nothing here. What you delete stays for ${KEPT_DAYS} days, so you can bring it back.`
          : `What you delete stays here for ${KEPT_DAYS} days. It is not in your backups.`}
      </Body>
      {deleted.length > 0 && (
        <Card>
          {deleted.map((item, index) => {
            const days = countDaysLeft(item.deletedAt, now);
            return (
              <View key={item.id}>
                {index > 0 && <Divider />}
                <View style={styles.item}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={[styles.detail, { color: theme.textSecondary }]}>
                    {KIND_NAMES[item.kind]}, {days === 1 ? '1 day left' : `${days} days left`}
                  </Text>
                  <View style={styles.actions}>
                    {action('Bring back', item, theme.accentText, () =>
                      void run(() => bringBack(item.id), `${item.name} is back in the vault.`),
                    )}
                    {action('Delete for good', item, theme.danger, () =>
                      confirmForget(`Delete ${item.name} for good?`, () => forget(item.id), `${item.name} is gone.`),
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </Card>
      )}
      {deleted.length > 1 && (
        <SecondaryButton
          label="Delete all for good"
          color={theme.danger}
          onPress={() => confirmForget(`Delete all ${deleted.length} for good?`, forgetAll, 'All gone.')}
        />
      )}
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  item: { paddingTop: 14, paddingBottom: 4 },
  name: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  detail: { fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
  action: { minHeight: 48, justifyContent: 'center' },
  actionText: { fontSize: 16, fontWeight: '700' },
  notice: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  noNotice: { height: 0 },
});
