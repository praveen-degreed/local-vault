import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/buttons';
import { Chip } from '@/components/chip';
import { ErrorText, PasswordField, StrengthMeter, TextField } from '@/components/fields';
import { Icon } from '@/components/icon';
import { PlainScreen } from '@/components/plain-screen';
import { useTheme } from '@/hooks/use-theme';
import { useEntries } from '@/vault/entries-context';
import { CATEGORIES, TILE_COLORS, type EntryInput } from '@/vault/entry';
import { rateStrength } from '@/vault/strength';

const BLANK: EntryInput = {
  title: '',
  username: '',
  password: '',
  website: '',
  notes: '',
  category: 'Home',
  color: TILE_COLORS[1],
};

/** Adds a password, or edits the one named by the `id` parameter. */
export default function EntryFormScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { entries, add, update } = useEntries();
  const existing = entries.find((entry) => entry.id === id);
  const [form, setForm] = useState<EntryInput>(() => existing ?? BLANK);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (changes: Partial<EntryInput>) => setForm({ ...form, ...changes });
  const ready = form.title.trim() !== '' && form.password !== '';

  async function save() {
    setSaving(true);
    setError('');
    const input = { ...form, title: form.title.trim(), username: form.username.trim(), website: form.website.trim() };
    try {
      if (existing) await update(existing.id, input);
      else await add(input);
      router.back();
    } catch {
      setError('Could not save. Try again.');
      setSaving(false);
    }
  }

  return (
    <PlainScreen
      onBack={() => router.back()}
      footer={<PrimaryButton label={saving ? 'Saving…' : 'Save'} disabled={!ready || saving} onPress={save} />}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        {existing ? 'Edit password' : 'Add a password'}
      </Text>
      <TextField label="Name" placeholder="Gmail" value={form.title} onChangeText={(title) => set({ title })} />
      <TextField
        label="Username or email"
        value={form.username}
        onChangeText={(username) => set({ username })}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
      />
      <PasswordField label="Password" value={form.password} onChangeText={(password) => set({ password })} />
      <StrengthMeter strength={rateStrength(form.password)} />
      <TextField
        label="Website (optional)"
        value={form.website}
        onChangeText={(website) => set({ website })}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <TextField label="Notes (optional)" value={form.notes} onChangeText={(notes) => set({ notes })} multiline />
      <Text style={[styles.label, { color: theme.textSecondary }]}>Category</Text>
      <View style={styles.wrap}>
        {CATEGORIES.map((name) => (
          <Chip key={name} label={name} selected={form.category === name} onPress={() => set({ category: name })} />
        ))}
      </View>
      <Text style={[styles.label, { color: theme.textSecondary }]}>Colour</Text>
      <View style={styles.wrap}>
        {TILE_COLORS.map((color, index) => (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityLabel={`Colour ${index + 1}`}
            accessibilityState={{ selected: form.color === color }}
            onPress={() => set({ color })}
            style={[styles.swatch, { backgroundColor: color }]}>
            {form.color === color && <Icon name="check" color="#FFFFFF" size={20} />}
          </Pressable>
        ))}
      </View>
      <ErrorText message={error} />
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  label: { fontSize: 13 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
