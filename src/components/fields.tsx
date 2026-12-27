import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Icon } from '@/components/icon';
import { Mono, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Strength } from '@/vault/strength';

type FieldProps = Omit<TextInputProps, 'style'> & { label: string };

export function TextField({ label, ...input }: FieldProps) {
  const theme = useTheme();

  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textSecondary}
        style={[styles.box, styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
        {...input}
      />
    </View>
  );
}

/** A password box with a show and hide button. Suggestions and autocorrect are off. */
export function PasswordField({ label, ...input }: FieldProps) {
  const theme = useTheme();
  const [shown, setShown] = useState(false);

  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <View style={[styles.box, styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <TextInput
          accessibilityLabel={label}
          secureTextEntry={!shown}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, styles.grow, { color: theme.text, fontFamily: Mono }]}
          {...input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={shown ? 'Hide password' : 'Show password'}
          onPress={() => setShown(!shown)}
          style={styles.eye}>
          <Icon name="eye" color={theme.accentText} />
        </Pressable>
      </View>
    </View>
  );
}

export function StrengthMeter({ strength }: { strength: Strength }) {
  const theme = useTheme();
  const color = strength.score >= 3 ? theme.success : theme.danger;

  return (
    <View style={styles.group}>
      <View style={styles.bars}>
        {[1, 2, 3, 4].map((step) => (
          <View
            key={step}
            style={[styles.bar, { backgroundColor: step <= strength.score ? color : theme.border }]}
          />
        ))}
      </View>
      <Text accessibilityLiveRegion="polite" style={[styles.label, { color }]}>
        {strength.label}
      </Text>
    </View>
  );
}

/** One line for an error. Keeps its height when empty so the layout does not jump. */
export function ErrorText({ message }: { message: string }) {
  const theme = useTheme();

  return (
    <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  label: { fontSize: 13 },
  box: { minHeight: 52, borderWidth: 1, borderRadius: Radius.field, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 0 },
  input: { fontSize: 16, minHeight: 50 },
  grow: { flex: 1 },
  eye: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  bars: { flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 5, borderRadius: 3 },
  error: { fontSize: 13, minHeight: 18 },
});
