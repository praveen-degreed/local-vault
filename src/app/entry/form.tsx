import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PrimaryButton } from '@/components/buttons';
import { Chip } from '@/components/chip';
import { ExtraFields } from '@/components/extra-fields';
import { ErrorText, PasswordField, StrengthMeter, TextField } from '@/components/fields';
import { Icon } from '@/components/icon';
import { PlainScreen } from '@/components/plain-screen';
import { Text, Title } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { useEntries } from '@/vault/entries-context';
import { CATEGORIES, getTileIndex, TILE_COLORS, tidyExtras, type EntryInput } from '@/vault/entry';
import { DEFAULT_GENERATOR, generatePassword } from '@/vault/generator';
import { rateStrength } from '@/vault/strength';

const BLANK: EntryInput = {
  title: '',
  username: '',
  password: '',
  extras: [],
  website: '',
  notes: '',
  category: 'Home',
  color: TILE_COLORS[0],
};

/** Adds a password (optionally starting from a generated one), or edits the one named by `id`. */
export default function EntryFormScreen() {
  const theme = useTheme();
  const { id, password: suggested } = useLocalSearchParams<{ id?: string; password?: string }>();
  const { entries, add, update } = useEntries();
  const existing = entries.find((entry) => entry.id === id);
  const [form, setForm] = useState<EntryInput>(
    () =>
      existing ?? { ...BLANK, color: TILE_COLORS[entries.length % TILE_COLORS.length], password: suggested ?? '' },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (changes: Partial<EntryInput>) => setForm({ ...form, ...changes });
  const swatches = theme.tileMark === 'square' ? theme.squares : theme.tiles;
  const ready = form.title.trim() !== '' && form.password !== '';

  async function save() {
    setSaving(true);
    setError('');
    const input = {
      ...form,
      title: form.title.trim(),
      username: form.username.trim(),
      website: form.website.trim(),
      extras: tidyExtras(form.extras),
    };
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
      <Title>{existing ? 'Edit password' : 'Add a password'}</Title>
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
      <Pressable
        accessibilityRole="button"
        onPress={() => set({ password: generatePassword(DEFAULT_GENERATOR) })}
        style={styles.generate}>
        <Icon name="refresh" color={theme.accentText} size={18} />
        <Text style={[styles.generateText, { color: theme.accentText }]}>Generate a strong password</Text>
      </Pressable>
      <ExtraFields extras={form.extras} onChange={(extras) => set({ extras })} />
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
        {swatches.map((block, index) => {
          // A theme with fewer colours uses one for several choices. Show each once.
          if (swatches.indexOf(block) !== index) return null;
          const selected = swatches[getTileIndex(form)] === block;
          return (
            <Pressable
              key={block.background}
              accessibilityRole="button"
              accessibilityLabel={`Colour ${index + 1}`}
              accessibilityState={{ selected }}
              onPress={() => set({ color: TILE_COLORS[index] })}
              style={[
                styles.swatch,
                { backgroundColor: block.background, borderRadius: Math.min(22, theme.radius.button) },
              ]}>
              {selected && <Icon name="check" color={block.text} size={20} />}
            </Pressable>
          );
        })}
      </View>
      <ErrorText message={error} />
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14 },
  generate: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, alignSelf: 'flex-start' },
  generateText: { fontSize: 15, fontWeight: '500' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
