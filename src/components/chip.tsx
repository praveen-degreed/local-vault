import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Stands on a card, so it needs a fill of its own. */
  onCard?: boolean;
};

/** A pill that is either chosen or not. */
export function Chip({ label, selected, onPress, onCard = false }: Props) {
  const theme = useTheme();
  const rest = onCard ? theme.background : theme.card;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: selected ? theme.primary : rest, borderRadius: Math.min(22, theme.radius.button) },
      ]}>
      <Text style={[styles.label, { color: selected ? theme.onPrimary : theme.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: 44, paddingHorizontal: 17, justifyContent: 'center' },
  label: { fontSize: 15, fontWeight: '600' },
});
