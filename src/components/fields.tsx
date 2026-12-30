import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { IconButton } from '@/components/buttons';
import { Text } from '@/components/text';
import { Mono } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Strength } from '@/vault/strength';

type FieldProps = Omit<TextInputProps, 'style'> & { label: string };

function useBoxStyle() {
  const theme = useTheme();
  return { backgroundColor: theme.card, borderColor: theme.border, borderRadius: theme.radius.field };
}

export function TextField({ label, ...input }: FieldProps) {
  const theme = useTheme();
  const box = useBoxStyle();

  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.textSecondary}
        style={[styles.box, styles.input, box, { color: theme.text, fontFamily: theme.font }]}
        {...input}
      />
    </View>
  );
}

/** A password box with a show and hide button. Suggestions and autocorrect are off. */
export function PasswordField({ label, ...input }: FieldProps) {
  const theme = useTheme();
  const box = useBoxStyle();
  const [shown, setShown] = useState(false);

  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <View style={[styles.box, styles.row, box]}>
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
        <IconButton
          icon="eye"
          kind="plain"
          label={shown ? 'Hide password' : 'Show password'}
          onPress={() => setShown(!shown)}
        />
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
            style={[styles.bar, { backgroundColor: step <= strength.score ? color : theme.border, borderRadius: Math.min(4, theme.radius.card) }]}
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
  label: { fontSize: 14 },
  box: { minHeight: 58, borderWidth: 1, paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 4 },
  input: { fontSize: 17, minHeight: 56 },
  grow: { flex: 1 },
  bars: { flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 7 },
  error: { fontSize: 14, minHeight: 18 },
});
