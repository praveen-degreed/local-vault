import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { findBrandIcon, pickGlyphColor } from '@/vault/brand-icons';
import { getTileIndex, type Entry } from '@/vault/entry';

type Look = Pick<Entry, 'title' | 'website' | 'color' | 'icon'>;

const getLetter = (title: string) => title.trim().charAt(0).toUpperCase() || '?';

/** The entry's square: a built-in brand icon when one matches, else a downloaded site icon, else the first letter. */
export function EntryTile({ entry, size = 44 }: { entry: Look; size?: number }) {
  const theme = useTheme();
  const brand = findBrandIcon(entry.title, entry.website);
  const shape = { width: size, height: size, borderRadius: theme.radius.card / 2 };

  if (brand) {
    return (
      <View style={[styles.tile, shape, { backgroundColor: brand.color }]}>
        <Svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24">
          <Path d={brand.path} fill={pickGlyphColor(brand.color)} />
        </Svg>
      </View>
    );
  }

  if (entry.icon) {
    return (
      <View style={[styles.tile, styles.downloaded, shape]}>
        <Image source={{ uri: entry.icon }} style={{ width: size * 0.7, height: size * 0.7 }} resizeMode="contain" />
      </View>
    );
  }

  const block = theme.tiles[getTileIndex(entry)];
  return (
    <View style={[styles.tile, shape, { backgroundColor: block.background }]}>
      <Text maxFontSizeMultiplier={1} style={{ color: block.text, fontSize: size * 0.48, fontWeight: theme.titleWeight }}>
        {getLetter(entry.title)}
      </Text>
    </View>
  );
}

/** The same mark without a square, in one colour, for on top of a coloured block. */
export function EntryMark({ entry, size, color }: { entry: Look; size: number; color: string }) {
  const theme = useTheme();
  const brand = findBrandIcon(entry.title, entry.website);

  if (brand) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={brand.path} fill={color} />
      </Svg>
    );
  }

  return (
    <Text
      maxFontSizeMultiplier={1}
      style={{ color, fontSize: size * 1.2, lineHeight: size * 1.25, fontWeight: theme.titleWeight }}>
      {getLetter(entry.title)}
    </Text>
  );
}

const styles = StyleSheet.create({
  // The thin edge keeps a near-black or near-white brand tile visible on a card of the same shade.
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(128, 140, 148, 0.45)',
  },
  downloaded: { backgroundColor: '#FFFFFF' },
});
