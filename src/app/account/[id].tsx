import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { Card, Divider } from '@/components/card';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Text, Title } from '@/components/text';
import { useNotice } from '@/hooks/use-notice';
import { useTheme } from '@/hooks/use-theme';
import { listDetails, type BankAccount } from '@/vault/bank-account';
import { maskCardNumber } from '@/vault/bank-card';
import { copySecret } from '@/vault/clipboard';
import { KEPT_DAYS } from '@/vault/deleted';
import { useEntries } from '@/vault/entries-context';
import { usePreferences } from '@/vault/preferences';

export default function AccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const account = useEntries().accounts.find((candidate) => candidate.id === id);

  if (account == null) {
    return (
      <PlainScreen onBack={() => router.back()}>
        <Body>This bank account is no longer in the vault.</Body>
      </PlainScreen>
    );
  }

  return <AccountDetails account={account} />;
}

function AccountDetails({ account }: { account: BankAccount }) {
  const theme = useTheme();
  const seconds = usePreferences().preferences.clipboardSeconds;
  const { remove } = useEntries();
  const [numberShown, setNumberShown] = useState(false);
  const [notice, setNotice] = useNotice();

  async function copy(label: string, text: string) {
    await copySecret(text, seconds);
    setNotice(`${label} copied. The clipboard clears in ${seconds} seconds.`);
  }

  function confirmDelete() {
    Alert.alert(`Delete ${account.bank}?`, `It stays in Settings, Recently deleted, for ${KEPT_DAYS} days.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          router.back();
          await remove('account', account.id);
        },
      },
    ]);
  }

  const action = (label: string, spoken: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken} onPress={onPress} style={styles.action}>
      <Text style={[styles.actionText, { color: theme.accentText }]}>{label}</Text>
    </Pressable>
  );

  return (
    <PlainScreen
      onBack={() => router.back()}
      footer={
        <>
          {/* Always there, so a screen reader notices when the text changes. */}
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.notice, { color: theme.success }, notice === '' && styles.noNotice]}>
            {notice}
          </Text>
          <PrimaryButton
            icon="share"
            label="Share"
            onPress={() => router.push({ pathname: '/account/share', params: { id: account.id } })}
          />
        </>
      }>
      <Title>{account.bank}</Title>
      <Card>
        {listDetails(account).map(({ label, value }, index) => {
          const isNumber = label === 'Account number';
          return (
            <View key={label}>
              {index > 0 && <Divider />}
              <View style={styles.row}>
                <View style={styles.grow}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
                  <Text style={styles.value}>{isNumber && !numberShown ? maskCardNumber(value) : value}</Text>
                </View>
                <View style={styles.actions}>
                  {isNumber &&
                    action(numberShown ? 'Hide' : 'Show', `${numberShown ? 'Hide' : 'Show'} account number`, () =>
                      setNumberShown(!numberShown),
                    )}
                  {action('Copy', `Copy ${label}`, () => void copy(label, value))}
                </View>
              </View>
            </View>
          );
        })}
      </Card>
      <SecondaryButton
        label="Edit"
        onPress={() => router.push({ pathname: '/account/form', params: { id: account.id } })}
      />
      <SecondaryButton label="Delete" color={theme.danger} onPress={confirmDelete} />
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  // The buttons move under the value when both do not fit, as with a long name or large text.
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', minHeight: 72, paddingVertical: 8 },
  grow: { flexGrow: 1, flexShrink: 1 },
  label: { fontSize: 14 },
  value: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  actions: { flexDirection: 'row' },
  action: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  actionText: { fontSize: 16, fontWeight: '700' },
  notice: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  noNotice: { height: 0 },
});
