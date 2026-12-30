import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import type { Block } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { TILE_COLORS } from '@/vault/entry';

type Props = {
  /** How each of `TILE_COLORS` looks here, in the same order. */
  blocks: readonly Block[];
  /** Which of them is chosen. */
  index: number;
  onChange: (color: string) => void;
};

/** The colours an entry or card can have, as the theme shows them. */
export function ColorPicker({ blocks, index: chosen, onChange }: Props) {
  const theme = useTheme();

  return (
    <>
      <Text style={[styles.label, { color: theme.textSecondary }]}>Colour</Text>
      <View style={styles.wrap}>
        {blocks.map((block, index) => {
          // A theme with fewer colours uses one for several choices. Show each once.
          if (blocks.indexOf(block) !== index) return null;
          const selected = blocks[chosen] === block;
          return (
            <Pressable
              key={block.background}
              accessibilityRole="button"
              accessibilityLabel={`Colour ${index + 1}`}
              accessibilityState={{ selected }}
              onPress={() => onChange(TILE_COLORS[index])}
              style={[
                styles.swatch,
                { backgroundColor: block.background, borderRadius: Math.min(22, theme.radius.button) },
              ]}>
              {selected && <Icon name="check" color={block.text} size={20} />}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
