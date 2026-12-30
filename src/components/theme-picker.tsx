import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { THEMES, type ThemeName } from '@/constants/theme';
import { useIsDark, useTheme } from '@/hooks/use-theme';

type Props = { value: ThemeName; onChange: (theme: ThemeName) => void };

/** The themes side by side, each as a small picture of the vault in that theme. */
export function ThemePicker({ value, onChange }: Props) {
  const theme = useTheme();
  const mode = useIsDark() ? 'dark' : 'light';

  return (
    <View style={styles.row}>
      {(Object.keys(THEMES) as ThemeName[]).map((name) => {
        const sample = THEMES[name][mode];
        const selected = name === value;
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={`${THEMES[name].label} theme`}
            accessibilityState={{ selected }}
            onPress={() => onChange(name)}
            style={[
              styles.choice,
              {
                backgroundColor: theme.card,
                borderColor: selected ? theme.text : 'transparent',
                borderRadius: theme.radius.field,
              },
            ]}>
            <View
              style={[
                styles.sample,
                { backgroundColor: sample.background, borderRadius: Math.max(0, theme.radius.field - 6) },
              ]}>
              <View style={[styles.title, { backgroundColor: sample.primary, borderRadius: sample.radius.card / 4 }]} />
              <View style={styles.tiles}>
                {sample.tiles.slice(0, 4).map((block, index) => (
                  <View
                    key={index}
                    style={[styles.tile, { backgroundColor: block.background, borderRadius: sample.radius.card / 4 }]}
                  />
                ))}
              </View>
            </View>
            <Text style={styles.label}>{THEMES[name].label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  choice: { flex: 1, padding: 6, borderWidth: 3, alignItems: 'center', gap: 8 },
  sample: { alignSelf: 'stretch', padding: 10, gap: 10 },
  title: { width: '60%', height: 9 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tile: { flexBasis: '40%', flexGrow: 1, height: 30 },
  label: { fontSize: 15, fontWeight: '600', paddingBottom: 4 },
});
