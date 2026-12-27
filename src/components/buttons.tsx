import { Pressable, StyleSheet, Text } from 'react-native';

import { Brand, Radius } from '@/constants/theme';

type Props = { label: string; onPress: () => void; color?: string };

export function PrimaryButton({ label, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.base, styles.primary, pressed && styles.pressed]}>
      <Text style={[styles.label, { color: Brand.onPrimary }]}>{label}</Text>
    </Pressable>
  );
}

/** Outlined button. `color` sets both the border and the label. */
export function SecondaryButton({ label, onPress, color = Brand.onBrand }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.base, { borderWidth: 1, borderColor: color }, pressed && styles.pressed]}>
      <Text style={[styles.label, { color, fontWeight: '500' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 52, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: Brand.primary },
  pressed: { opacity: 0.75 },
  label: { fontSize: 16, fontWeight: '600' },
});
