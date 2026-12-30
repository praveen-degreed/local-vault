import { Pressable, StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/buttons';
import { EntryMark, EntryTile } from '@/components/entry-tile';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { getTileIndex, type Entry } from '@/vault/entry';

type Props = { entry: Entry; onOpen: () => void; onCopy: () => void };

/** One entry as a coloured block, for a grid of two columns. */
export function EntryBlock({ entry, onOpen, onCopy }: Props) {
  const theme = useTheme();
  const block = theme.tiles[getTileIndex(entry)];

  return (
    <View style={[styles.block, { backgroundColor: block.background, borderRadius: theme.radius.card }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[entry.title, entry.username].filter(Boolean).join(', ')}
        onPress={onOpen}
        style={styles.main}>
        {theme.tileMark === 'square' ? <EntryTile entry={entry} /> : <EntryMark entry={entry} size={36} color={block.text} />}
        <View>
          <Text numberOfLines={1} style={[theme.heading, { color: block.text, fontSize: theme.nameSize + 1 }]}>
            {entry.title}
          </Text>
          <Text numberOfLines={1} style={[styles.detail, { color: block.detail }]}>
            {entry.username || entry.category}
          </Text>
        </View>
      </Pressable>
      <View style={styles.copy}>
        <IconButton
          icon="copy"
          label={`Copy ${entry.title} password`}
          color={block.onButton}
          background={block.button}
          onPress={onCopy}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Two in a row. The last one of an odd number keeps its half.
  block: { flexBasis: '46%', flexGrow: 1, maxWidth: '50%', minHeight: 142 },
  main: { flex: 1, justifyContent: 'space-between', gap: 14, padding: 16 },
  copy: { position: 'absolute', top: 10, right: 10 },
  detail: { fontSize: 14 },
});
