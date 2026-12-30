import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native';

import { Chip } from '@/components/chip';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';

type CardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Read out as one thing, instead of everything inside. */
  spokenLabel?: string;
};

/** A filled area that groups things. */
export function Card({ children, style, spokenLabel }: CardProps) {
  const theme = useTheme();

  return (
    <View
      accessible={spokenLabel != null}
      accessibilityLabel={spokenLabel}
      style={[styles.card, { backgroundColor: theme.card, borderRadius: theme.radius.card }, style]}>
      {children}
    </View>
  );
}

/** The line between two rows of a card. */
export function Divider() {
  return <View style={[styles.divider, { backgroundColor: useTheme().border }]} />;
}

type SwitchRowProps = {
  label: string;
  /** What a screen reader says, when the label alone is not enough. */
  spokenLabel?: string;
  hint?: string;
  value: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
};

/** A row of a card with an on and off switch. */
export function SwitchRow({ label, spokenLabel = label, hint, value, disabled, onChange }: SwitchRowProps) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.grow}>
        <Text style={styles.label}>{label}</Text>
        {hint != null && <Text style={[styles.hint, { color: theme.textSecondary }]}>{hint}</Text>}
      </View>
      <Switch
        accessibilityLabel={spokenLabel}
        disabled={disabled}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: theme.switchOn, false: theme.border }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

type LinkRowProps = {
  label: string;
  hint?: string;
  hintColor?: string;
  icon?: IconName;
  /** Of the label, for an action that deletes something. */
  color?: string;
  /** Without it the row only tells something. */
  onPress?: () => void;
  /** Opens another screen, so the row ends in an arrow. */
  opens?: boolean;
};

/** A row of a card that does something when tapped. */
export function LinkRow({ label, hint, hintColor, icon, color, onPress, opens = false }: LinkRowProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole={onPress && 'button'}
      accessibilityLabel={hint == null ? label : `${label}. ${hint}`}
      disabled={onPress == null}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {icon && <Icon name={icon} color={color ?? theme.text} />}
      <View style={styles.grow}>
        <Text style={[styles.label, { color: color ?? theme.text }]}>{label}</Text>
        {hint != null && <Text style={[styles.hint, { color: hintColor ?? theme.textSecondary }]}>{hint}</Text>}
      </View>
      {opens && <Icon name="next" color={theme.textSecondary} size={20} />}
    </Pressable>
  );
}

type ChoiceRowProps<T> = {
  label: string;
  hint?: string;
  choices: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** A row of a card with a few choices, of which one is on. */
export function ChoiceRow<T extends string | number>({ label, hint, choices, value, onChange }: ChoiceRowProps<T>) {
  const theme = useTheme();

  return (
    <View style={styles.block}>
      <View>
        <Text style={styles.label}>{label}</Text>
        {hint != null && <Text style={[styles.hint, { color: theme.textSecondary }]}>{hint}</Text>}
      </View>
      <View style={styles.choices}>
        {choices.map((choice) => (
          <Chip
            key={choice.value}
            onCard
            label={choice.label}
            selected={choice.value === value}
            onPress={() => onChange(choice.value)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 18, overflow: 'hidden' },
  divider: { height: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, gap: 12, paddingVertical: 10 },
  pressed: { opacity: 0.6 },
  block: { paddingVertical: 16, gap: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grow: { flex: 1 },
  label: { fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 14, lineHeight: 19, marginTop: 2 },
});
