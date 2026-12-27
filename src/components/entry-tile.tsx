import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { findBrandIcon, pickGlyphColor } from '@/vault/brand-icons';

type Props = { title: string; website: string; color: string; size?: number };

/** The entry's square: a built-in brand icon when one matches, else the first letter on its colour. */
export function EntryTile({ title, website, color, size = 44 }: Props) {
  const brand = findBrandIcon(title, website);
  const shape = { width: size, height: size, borderRadius: size * 0.28 };

  if (brand) {
    return (
      <View style={[styles.tile, shape, { backgroundColor: brand.color }]}>
        <Svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24">
          <Path d={brand.path} fill={pickGlyphColor(brand.color)} />
        </Svg>
      </View>
    );
  }

  return (
    <View style={[styles.tile, shape, { backgroundColor: color }]}>
      <Text style={[styles.letter, { fontSize: size * 0.45 }]}>{title.trim().charAt(0).toUpperCase() || '?'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
  letter: { color: '#FFFFFF', fontWeight: '600' },
});
