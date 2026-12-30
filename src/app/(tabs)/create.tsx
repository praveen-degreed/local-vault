import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconButton, PrimaryButton, SecondaryButton } from '@/components/buttons';
import { Card, Divider, SwitchRow } from '@/components/card';
import { StrengthMeter } from '@/components/fields';
import { TabScreen } from '@/components/screen';
import { Text } from '@/components/text';
import { Mono } from '@/constants/theme';
import { useNotice } from '@/hooks/use-notice';
import { useTheme } from '@/hooks/use-theme';
import { copySecret } from '@/vault/clipboard';
import {
  DEFAULT_GENERATOR,
  generatePassword,
  MAX_LENGTH,
  MIN_LENGTH,
  type GeneratorOptions,
} from '@/vault/generator';
import { usePreferences } from '@/vault/preferences';
import { rateStrength } from '@/vault/strength';

const KINDS = [
  { option: 'upper', label: 'Capital letters (A–Z)' },
  { option: 'lower', label: 'Small letters (a–z)' },
  { option: 'digits', label: 'Numbers (2–9)' },
  { option: 'symbols', label: 'Symbols (!@#$…)' },
] as const;

export default function CreateScreen() {
  const theme = useTheme();
  const seconds = usePreferences().preferences.clipboardSeconds;
  const [options, setOptions] = useState<GeneratorOptions>(DEFAULT_GENERATOR);
  const [password, setPassword] = useState(() => generatePassword(DEFAULT_GENERATOR));
  const [notice, setNotice] = useNotice();
  const block = theme.tiles[1];

  function change(changes: Partial<GeneratorOptions>) {
    const next = { ...options, ...changes };
    // At least one kind of character has to stay on.
    if (!KINDS.some(({ option }) => next[option])) return;
    setOptions(next);
    setPassword(generatePassword(next));
  }

  async function copy() {
    await copySecret(password, seconds);
    setNotice(`Copied. The clipboard clears in ${seconds} seconds.`);
  }

  return (
    <TabScreen title="Create" notice={notice}>
      <View style={[styles.result, { backgroundColor: block.background, borderRadius: theme.radius.card }]}>
        <Text
          accessibilityLabel={`Password: ${password.split('').join(' ')}`}
          style={[styles.password, { color: block.text }]}>
          {password}
        </Text>
        <IconButton
          icon="refresh"
          label="Make another"
          color={block.onButton}
          background={block.button}
          onPress={() => setPassword(generatePassword(options))}
        />
      </View>
      <StrengthMeter strength={rateStrength(password)} />
      <Card>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Length</Text>
          <StepButton
            label="Shorter"
            sign="−"
            disabled={options.length <= MIN_LENGTH}
            onPress={() => change({ length: options.length - 1 })}
          />
          <Text accessibilityLabel={`${options.length} characters`} style={styles.length}>
            {options.length}
          </Text>
          <StepButton
            label="Longer"
            sign="+"
            disabled={options.length >= MAX_LENGTH}
            onPress={() => change({ length: options.length + 1 })}
          />
        </View>
        {KINDS.map(({ option, label }) => (
          <View key={option}>
            <Divider />
            <SwitchRow label={label} value={options[option]} onChange={(on) => change({ [option]: on })} />
          </View>
        ))}
      </Card>
      <PrimaryButton label="Copy" onPress={copy} />
      <SecondaryButton
        label="Save as a new password"
        onPress={() => router.push({ pathname: '/entry/form', params: { password } })}
      />
    </TabScreen>
  );
}

type StepButtonProps = { label: string; sign: string; disabled: boolean; onPress: () => void };

function StepButton({ label, sign, disabled, onPress }: StepButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.step, { backgroundColor: theme.background, borderRadius: Math.min(22, theme.radius.button) }]}>
      <Text style={[styles.sign, disabled && styles.off]}>{sign}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 116, padding: 20 },
  password: { flex: 1, fontFamily: Mono, fontSize: 23, lineHeight: 31 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 66, gap: 10 },
  rowLabel: { flex: 1, fontSize: 16, fontWeight: '600' },
  step: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  sign: { fontSize: 22, fontWeight: '600' },
  off: { opacity: 0.35 },
  length: { fontSize: 20, fontWeight: '700', minWidth: 34, textAlign: 'center' },
});
