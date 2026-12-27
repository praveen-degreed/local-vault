import { Pressable, StyleSheet, Text } from 'react-native';

import { Brand, Radius } from '@/constants/theme';

type Props = { label: string; onPress: () => void; color?: string; disabled?: boolean };

export function PrimaryButton({ label, onPress, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.base, styles.primary, pressed && styles.pressed, disabled && styles.disabled]}>
      <Text style={[styles.label, { color: Brand.onPrimary }]}>{label}</Text>
    </Pressable>
  );
}

/** Outlined button. `color` sets both the border and the label. */
export function SecondaryButton({ label, onPress, color = Brand.onBrand, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { borderWidth: 1, borderColor: color },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Text style={[styles.label, { color, fontWeight: '500' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 52, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: Brand.primary },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.4 },
  label: { fontSize: 16, fontWeight: '600' },
});
