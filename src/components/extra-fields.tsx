import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/chip';
import { PasswordField, TextField } from '@/components/fields';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { EXTRA_FIELD_CHOICES, type ExtraField } from '@/vault/entry';

type Props = { extras: ExtraField[]; onChange(extras: ExtraField[]): void };

/** Edits the further details and passwords of an account, such as a bank's customer ID and profile password. */
export function ExtraFields({ extras, onChange }: Props) {
  const theme = useTheme();
  const unused = EXTRA_FIELD_CHOICES.filter(({ name }) => !extras.some((extra) => extra.name === name));

  const change = (index: number, changes: Partial<ExtraField>) =>
    onChange(extras.map((extra, i) => (i === index ? { ...extra, ...changes } : extra)));
  const add = (name: string, secret: boolean) => onChange([...extras, { name, value: '', secret }]);

  return (
    <View style={styles.group}>
      {extras.map((extra, index) => {
        const name = extra.name.trim() || (extra.secret ? 'Other password' : 'Other detail');
        return (
          <View key={index} style={[styles.card, { borderColor: theme.border }]}>
            <TextField
              label={`Name of extra ${index + 1}`}
              value={extra.name}
              onChangeText={(text) => change(index, { name: text })}
            />
            {extra.secret ? (
              <PasswordField label={name} value={extra.value} onChangeText={(value) => change(index, { value })} />
            ) : (
              <TextField
                label={name}
                value={extra.value}
                onChangeText={(value) => change(index, { value })}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
              />
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${name}`}
              onPress={() => onChange(extras.filter((_, i) => i !== index))}
              style={styles.remove}>
              <Text style={[styles.removeText, { color: theme.danger }]}>Remove</Text>
            </Pressable>
          </View>
        );
      })}
      <Text style={[styles.label, { color: theme.textSecondary }]}>Add more for this account (optional)</Text>
      <View style={styles.wrap}>
        {unused.map(({ name, secret }) => (
          <Chip key={name} label={name} selected={false} onPress={() => add(name, secret)} />
        ))}
        <Chip label="Other detail" selected={false} onPress={() => add('', false)} />
        <Chip label="Other password" selected={false} onPress={() => add('', true)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 12 },
  card: { borderWidth: 1, borderRadius: Radius.card, padding: 12, gap: 12 },
  label: { fontSize: 13 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  remove: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  removeText: { fontSize: 15, fontWeight: '500' },
});
