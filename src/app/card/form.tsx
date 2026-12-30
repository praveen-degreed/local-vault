import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BankCardFace } from '@/components/bank-card-face';
import { PrimaryButton } from '@/components/buttons';
import { Chip } from '@/components/chip';
import { ColorPicker } from '@/components/color-picker';
import { ErrorText, PasswordField, TextField } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Text, Title } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import {
  BLANK_CARD,
  CARD_KINDS,
  findCardProblem,
  formatCardNumber,
  formatExpiry,
  getDigits,
  isExpired,
  looksMistyped,
  type BankCardInput,
} from '@/vault/bank-card';
import { useEntries } from '@/vault/entries-context';
import { getTileIndex, TILE_COLORS } from '@/vault/entry';

/** Keeps other apps that fill in or remember forms away from card details. */
const PRIVATE = { autoComplete: 'off', importantForAutofill: 'no', autoCorrect: false } as const;

/** Adds a bank card, or edits the one named by `id`. */
export default function CardFormScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { cards, addCard, updateCard } = useEntries();
  const existing = cards.find((card) => card.id === id);
  const [form, setForm] = useState<BankCardInput>(
    () => existing ?? { ...BLANK_CARD, color: TILE_COLORS[(cards.length + 1) % TILE_COLORS.length] },
  );
  const [now] = useState(() => Date.now());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function set(changes: Partial<BankCardInput>) {
    setForm({ ...form, ...changes });
    setError('');
  }

  async function save() {
    const problem = findCardProblem(form);
    if (problem != null) {
      setError(problem);
      return;
    }
    setSaving(true);
    const input = { ...form, name: form.name.trim(), holder: form.holder.trim(), notes: form.notes.trim() };
    try {
      if (existing) await updateCard(existing.id, input);
      else await addCard(input);
      router.back();
    } catch {
      setError('Could not save. Try again.');
      setSaving(false);
    }
  }

  return (
    <PlainScreen
      onBack={() => router.back()}
      footer={
        <>
          {error !== '' && <ErrorText message={error} />}
          <PrimaryButton label={saving ? 'Saving…' : 'Save'} disabled={saving} onPress={save} />
        </>
      }>
      <Title>{existing ? 'Edit card' : 'Add a card'}</Title>
      <BankCardFace card={form} />
      <TextField
        label="Card name"
        placeholder="My bank"
        value={form.name}
        onChangeText={(name) => set({ name })}
        {...PRIVATE}
      />
      <View style={styles.kinds}>
        {CARD_KINDS.map((kind) => (
          <Chip key={kind} label={kind} selected={form.kind === kind} onPress={() => set({ kind })} />
        ))}
      </View>
      <TextField
        label="Card number"
        value={formatCardNumber(form.number)}
        onChangeText={(number) => set({ number: getDigits(formatCardNumber(number)) })}
        keyboardType="number-pad"
        {...PRIVATE}
      />
      {looksMistyped(form.number) && (
        <Text accessibilityLiveRegion="polite" style={[styles.warning, { color: theme.danger }]}>
          Check the number. It looks mistyped.
        </Text>
      )}
      <TextField
        label="Name on the card"
        value={form.holder}
        onChangeText={(holder) => set({ holder })}
        autoCapitalize="words"
        {...PRIVATE}
      />
      <TextField
        label="Expiry date"
        placeholder="MM/YY"
        value={form.expiry}
        onChangeText={(expiry) => set({ expiry: formatExpiry(expiry) })}
        keyboardType="number-pad"
        {...PRIVATE}
      />
      {isExpired(form.expiry, now) && (
        <Text accessibilityLiveRegion="polite" style={[styles.warning, { color: theme.danger }]}>
          This date has passed. Check it.
        </Text>
      )}
      <PasswordField
        label="Security code (optional)"
        value={form.code}
        onChangeText={(code) => set({ code: getDigits(code).slice(0, 4) })}
        keyboardType="number-pad"
        importantForAutofill="no"
      />
      <Body>
        Safer to leave empty. Without the code, someone who opens your vault still lacks something most online shops
        ask for.
      </Body>
      <TextField
        label="Notes (optional)"
        value={form.notes}
        onChangeText={(notes) => set({ notes })}
        multiline
        importantForAutofill="no"
      />
      <ColorPicker
        blocks={theme.cards}
        index={getTileIndex({ title: form.name, color: form.color })}
        onChange={(color) => set({ color })}
      />
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  warning: { fontSize: 14 },
});
