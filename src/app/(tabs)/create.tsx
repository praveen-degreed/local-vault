import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { StrengthMeter } from '@/components/fields';
import { Icon } from '@/components/icon';
import { HeroScreen } from '@/components/screen';
import { Brand, Mono, Radius } from '@/constants/theme';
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
  { key: 'upper', label: 'Capital letters (A–Z)' },
  { key: 'lower', label: 'Small letters (a–z)' },
  { key: 'digits', label: 'Numbers (2–9)' },
  { key: 'symbols', label: 'Symbols (!@#$…)' },
] as const;

export default function CreateScreen() {
  const theme = useTheme();
  const seconds = usePreferences().preferences.clipboardSeconds;
  const [options, setOptions] = useState<GeneratorOptions>(DEFAULT_GENERATOR);
  const [password, setPassword] = useState(() => generatePassword(DEFAULT_GENERATOR));
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (notice === '') return;
    const timer = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  function change(changes: Partial<GeneratorOptions>) {
    const next = { ...options, ...changes };
    // At least one kind of character has to stay on.
    if (!KINDS.some((kind) => next[kind.key])) return;
    setOptions(next);
    setPassword(generatePassword(next));
  }

  async function copy() {
    await copySecret(password, seconds);
    setNotice(`Copied. The clipboard clears in ${seconds} seconds.`);
  }

  return (
    <HeroScreen
      hero={
        <View>
          <Text style={styles.heroLabel}>Create a password</Text>
          <View style={styles.heroRow}>
            <Text accessibilityLabel={`Password: ${password.split('').join(' ')}`} style={styles.password}>
              {password}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Make another"
              onPress={() => setPassword(generatePassword(options))}
              style={styles.refresh}>
              <Icon name="refresh" color={Brand.onPrimary} />
            </Pressable>
          </View>
        </View>
      }>
      <StrengthMeter strength={rateStrength(password)} />
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: theme.text }]}>Length</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Shorter"
            disabled={options.length <= MIN_LENGTH}
            onPress={() => change({ length: options.length - 1 })}
            style={[styles.step, { borderColor: theme.border }]}>
            <Text style={[styles.stepText, { color: theme.accentText }]}>−</Text>
          </Pressable>
          <Text accessibilityLabel={`${options.length} characters`} style={[styles.length, { color: theme.text }]}>
            {options.length}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Longer"
            disabled={options.length >= MAX_LENGTH}
            onPress={() => change({ length: options.length + 1 })}
            style={[styles.step, { borderColor: theme.border }]}>
            <Text style={[styles.stepText, { color: theme.accentText }]}>+</Text>
          </Pressable>
        </View>
        {KINDS.map((kind) => (
          <View key={kind.key} style={[styles.row, styles.divider, { borderTopColor: theme.border }]}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>{kind.label}</Text>
            <Switch
              accessibilityLabel={kind.label}
              value={options[kind.key]}
              onValueChange={(on) => change({ [kind.key]: on })}
              trackColor={{ true: Brand.gradientEnd, false: theme.border }}
              thumbColor="#FFFFFF"
            />
          </View>
        ))}
      </View>
      <Text accessibilityLiveRegion="polite" style={[styles.notice, { color: theme.success }]}>
        {notice}
      </Text>
      <PrimaryButton label="Copy" onPress={copy} />
      <SecondaryButton
        label="Save as a new password"
        color={theme.accentText}
        onPress={() => router.push({ pathname: '/entry/form', params: { password } })}
      />
    </HeroScreen>
  );
}

const styles = StyleSheet.create({
  heroLabel: { color: Brand.onBrandSoft, fontSize: 13 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  password: { flex: 1, color: Brand.onBrand, fontFamily: Mono, fontSize: 22, lineHeight: 30 },
  refresh: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { borderWidth: 1, borderRadius: Radius.card, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 10 },
  divider: { borderTopWidth: 1 },
  rowLabel: { flex: 1, fontSize: 16 },
  step: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 22, fontWeight: '600' },
  length: { fontSize: 18, fontWeight: '600', minWidth: 30, textAlign: 'center' },
  notice: { fontSize: 14, minHeight: 20 },
});
