import { Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';

type Props = { label: string; onPress: () => void; icon?: IconName; disabled?: boolean };

export function PrimaryButton({ label, onPress, icon, disabled = false }: Props) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.primary, borderRadius: theme.radius.button },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      {icon && <Icon name={icon} color={theme.onPrimary} size={24} />}
      <Text style={[styles.label, { color: theme.onPrimary }]}>{label}</Text>
    </Pressable>
  );
}

/** A quieter button. `color` sets the label, for an action that deletes something. */
export function SecondaryButton({ label, onPress, color, disabled = false }: Omit<Props, 'icon'> & { color?: string }) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.card, borderRadius: theme.radius.button },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Text style={[styles.label, styles.quiet, { color: color ?? theme.text }]}>{label}</Text>
    </Pressable>
  );
}

type IconButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** `main` stands out, `plain` has no background. */
  kind?: 'quiet' | 'main' | 'plain';
  /** Instead of the colours of the theme, for a button on a coloured block. */
  color?: string;
  background?: string;
};

/** A round button with only an icon. `label` is what a screen reader says. */
export function IconButton({ icon, label, onPress, kind = 'quiet', color, background }: IconButtonProps) {
  const theme = useTheme();
  const look = {
    quiet: { fill: theme.card, ink: theme.text },
    main: { fill: theme.primary, ink: theme.onPrimary },
    plain: { fill: 'transparent', ink: theme.accentText },
  }[kind];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        { backgroundColor: background ?? look.fill, borderRadius: Math.min(24, theme.radius.button) },
        pressed && styles.pressed,
      ]}>
      <Icon name={icon} color={color ?? look.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 58, paddingHorizontal: 20, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' },
  round: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.4 },
  label: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  quiet: { fontSize: 16, fontWeight: '600' },
});
