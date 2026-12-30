import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EntryTile } from '@/components/entry-tile';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import type { Entry } from '@/vault/entry';

type Props = {
  entry: Entry;
  /** The line under the name. */
  detail: string;
  detailColor?: string;
  /** What a screen reader says. The name and the detail when not given. */
  label?: string;
  onPress: () => void;
  /** At the end of the row, such as a copy button. */
  end?: ReactNode;
};

/** One entry as a row, for on a card. */
export function EntryRow({ entry, detail, detailColor, label, onPress, end }: Props) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ?? [entry.title, detail].filter(Boolean).join(', ')}
        onPress={onPress}
        style={styles.main}>
        <EntryTile entry={entry} />
        <View style={styles.grow}>
          <Text numberOfLines={1} style={styles.title}>
            {entry.title}
          </Text>
          {detail !== '' && <Text style={[styles.detail, { color: detailColor ?? theme.textSecondary }]}>{detail}</Text>}
        </View>
      </Pressable>
      {end}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 70, paddingVertical: 10 },
  grow: { flex: 1 },
  title: { fontSize: 18, fontWeight: '700' },
  detail: { fontSize: 14, lineHeight: 19 },
});
