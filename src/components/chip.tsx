import { Pressable, StyleSheet, Text } from 'react-native';

import { Brand } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = { label: string; selected: boolean; onPress: () => void };

/** A pill that is either chosen or not. */
export function Chip({ label, selected, onPress }: Props) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        { borderColor: selected ? Brand.gradientStart : theme.border },
        { backgroundColor: selected ? Brand.gradientStart : theme.card },
      ]}>
      <Text style={[styles.label, { color: selected ? Brand.onBrand : theme.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '500' },
});
