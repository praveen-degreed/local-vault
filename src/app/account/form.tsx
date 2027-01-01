import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PrimaryButton } from '@/components/buttons';
import { Chip } from '@/components/chip';
import { ColorPicker } from '@/components/color-picker';
import { ErrorText, TextField } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Title } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import {
  ACCOUNT_KINDS,
  BLANK_ACCOUNT,
  findAccountProblem,
  tidyAccount,
  toAccountNumber,
  toIfsc,
  type BankAccountInput,
} from '@/vault/bank-account';
import { useEntries } from '@/vault/entries-context';
import { getTileIndex, TILE_COLORS } from '@/vault/entry';

/** Keeps other apps that fill in or remember forms away from bank details. */
const PRIVATE = { autoComplete: 'off', importantForAutofill: 'no', autoCorrect: false } as const;

/** Adds a bank account, or edits the one named by `id`. */
export default function AccountFormScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { accounts, addAccount, updateAccount } = useEntries();
  const existing = accounts.find((account) => account.id === id);
  const [form, setForm] = useState<BankAccountInput>(
    () => existing ?? { ...BLANK_ACCOUNT, color: TILE_COLORS[(accounts.length + 4) % TILE_COLORS.length] },
  );
  const [numberAgain, setNumberAgain] = useState(existing?.number ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function set(changes: Partial<BankAccountInput>) {
    setForm({ ...form, ...changes });
    setError('');
  }

  async function save() {
    const problem = findAccountProblem(form, numberAgain);
    if (problem != null) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      if (existing) await updateAccount(existing.id, tidyAccount(form));
      else await addAccount(tidyAccount(form));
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
      <Title>{existing ? 'Edit bank account' : 'Add a bank account'}</Title>
      <Body>Only what someone needs to send you money. Keep your bank password and PIN in a password entry, not here.</Body>
      <TextField label="Bank" value={form.bank} onChangeText={(bank) => set({ bank })} autoCapitalize="words" {...PRIVATE} />
      <TextField
        label="Account holder"
        value={form.holder}
        onChangeText={(holder) => set({ holder })}
        autoCapitalize="words"
        {...PRIVATE}
      />
      <TextField
        label="Account number"
        value={form.number}
        onChangeText={(number) => set({ number: toAccountNumber(number) })}
        keyboardType="number-pad"
        {...PRIVATE}
      />
      <TextField
        label="Account number again"
        value={numberAgain}
        onChangeText={(number) => {
          setNumberAgain(toAccountNumber(number));
          setError('');
        }}
        keyboardType="number-pad"
        {...PRIVATE}
      />
      <TextField
        label="IFSC code"
        placeholder="ABCD0123456"
        value={form.ifsc}
        onChangeText={(ifsc) => set({ ifsc: toIfsc(ifsc) })}
        autoCapitalize="characters"
        {...PRIVATE}
      />
      <TextField
        label="Branch (optional)"
        value={form.branch}
        onChangeText={(branch) => set({ branch })}
        autoCapitalize="words"
        {...PRIVATE}
      />
      <View style={styles.kinds}>
        {ACCOUNT_KINDS.map((kind) => (
          <Chip key={kind} label={kind} selected={form.kind === kind} onPress={() => set({ kind })} />
        ))}
      </View>
      <TextField
        label="UPI ID (optional)"
        placeholder="name@bank"
        value={form.upi}
        onChangeText={(upi) => set({ upi })}
        autoCapitalize="none"
        keyboardType="email-address"
        {...PRIVATE}
      />
      <ColorPicker
        blocks={theme.cards}
        index={getTileIndex({ title: form.bank, color: form.color })}
        onChange={(color) => set({ color })}
      />
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
