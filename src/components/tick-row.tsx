import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';

type Props = { label: string; checked: boolean; onChange: (checked: boolean) => void };

/** A sentence to agree to, with a tick box. */
export function TickRow({ label, checked, onChange }: Props) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={[styles.row, { backgroundColor: theme.card, borderRadius: theme.radius.card }]}>
      <View
        style={[
          styles.tick,
          {
            borderColor: theme.accentText,
            backgroundColor: checked ? theme.accentText : 'transparent',
            borderRadius: Math.min(8, theme.radius.card),
          },
        ]}>
        {checked && <Icon name="check" color={theme.background} size={18} />}
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  tick: { width: 26, height: 26, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontSize: 16, lineHeight: 22 },
});
