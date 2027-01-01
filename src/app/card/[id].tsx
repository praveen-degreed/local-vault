import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { BankCardFace } from '@/components/bank-card-face';
import { SecondaryButton } from '@/components/buttons';
import { Card, Divider } from '@/components/card';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Text } from '@/components/text';
import { Mono } from '@/constants/theme';
import { useNotice } from '@/hooks/use-notice';
import { useTheme } from '@/hooks/use-theme';
import { formatCardNumber, isExpired, maskCardNumber, type BankCard } from '@/vault/bank-card';
import { copySecret } from '@/vault/clipboard';
import { KEPT_DAYS } from '@/vault/deleted';
import { useEntries } from '@/vault/entries-context';
import { usePreferences } from '@/vault/preferences';

export default function CardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const card = useEntries().cards.find((candidate) => candidate.id === id);

  if (card == null) {
    return (
      <PlainScreen onBack={() => router.back()}>
        <Body>This card is no longer in the vault.</Body>
      </PlainScreen>
    );
  }

  return <CardDetails card={card} />;
}

type Detail = {
  label: string;
  value: string;
  /** What to show while the value is hidden. Without it the value can always be read. */
  hidden?: string;
  /** What to copy, when it is not what is shown. */
  copy?: string;
};

function CardDetails({ card }: { card: BankCard }) {
  const theme = useTheme();
  const seconds = usePreferences().preferences.clipboardSeconds;
  const { remove } = useEntries();
  /** Which hidden detail is readable. Showing one hides the other. */
  const [shown, setShown] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const [notice, setNotice] = useNotice();

  const edit = () => router.push({ pathname: '/card/form', params: { id: card.id } });

  async function copy(label: string, text: string) {
    await copySecret(text, seconds);
    setNotice(`${label} copied. The clipboard clears in ${seconds} seconds.`);
  }

  function confirmDelete() {
    Alert.alert(`Delete ${card.name}?`, `It stays in Settings, Recently deleted, for ${KEPT_DAYS} days.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          router.back();
          await remove('card', card.id);
        },
      },
    ]);
  }

  const action = (label: string, spoken: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken} onPress={onPress} style={styles.action}>
      <Text style={[styles.actionText, { color: theme.accentText }]}>{label}</Text>
    </Pressable>
  );

  const details: Detail[] = [
    {
      label: 'Card number',
      value: formatCardNumber(card.number),
      hidden: maskCardNumber(card.number),
      copy: card.number,
    },
    { label: 'Name on the card', value: card.holder },
    { label: isExpired(card.expiry, now) ? 'Expiry date (passed)' : 'Expiry date', value: card.expiry },
    { label: 'Security code', value: card.code, hidden: '•••' },
  ].filter(({ label, value }) => value !== '' || label === 'Security code');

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
          <SecondaryButton label="Edit" onPress={edit} />
        </>
      }>
      <BankCardFace card={card} />
      <Card>
        {details.map(({ label, value, hidden, copy: text = value }, index) => {
          const spoken = label.toLowerCase();
          const readable = hidden == null || shown === label;
          return (
            <View key={label}>
              {index > 0 && <Divider />}
              <View style={styles.row}>
                <View style={styles.grow}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
                  <Text style={[styles.value, hidden != null && value !== '' && styles.mono]}>
                    {value === '' ? 'Not saved' : readable ? value : hidden}
                  </Text>
                </View>
                {value === '' ? (
                  action('Add', `Add ${spoken}`, edit)
                ) : (
                  <View style={styles.actions}>
                    {hidden != null &&
                      action(readable ? 'Hide' : 'Show', `${readable ? 'Hide' : 'Show'} ${spoken}`, () =>
                        setShown(readable ? null : label),
                      )}
                    {action('Copy', `Copy ${spoken}`, () => void copy(label, text))}
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </Card>
      {card.notes !== '' && (
        <Card style={styles.notes}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Notes</Text>
          <Text selectable style={styles.value}>
            {card.notes}
          </Text>
        </Card>
      )}
      <SecondaryButton label="Delete" color={theme.danger} onPress={confirmDelete} />
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  // The buttons move under the value when both do not fit, as with a long number or large text.
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', minHeight: 72, paddingVertical: 8 },
  grow: { flexGrow: 1, flexShrink: 1 },
  label: { fontSize: 14 },
  value: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  mono: { fontFamily: Mono, fontWeight: '400' },
  actions: { flexDirection: 'row' },
  action: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  actionText: { fontSize: 16, fontWeight: '700' },
  notes: { paddingVertical: 14 },
  notice: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  noNotice: { height: 0 },
});
