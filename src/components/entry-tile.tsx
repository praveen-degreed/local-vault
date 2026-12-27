import { StyleSheet, Text, View } from 'react-native';

/** The coloured square with the entry's first letter. */
export function EntryTile({ title, color, size = 44 }: { title: string; color: string; size?: number }) {
  return (
    <View style={[styles.tile, { backgroundColor: color, width: size, height: size, borderRadius: size * 0.28 }]}>
      <Text style={[styles.letter, { fontSize: size * 0.45 }]}>{title.trim().charAt(0).toUpperCase() || '?'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
  letter: { color: '#FFFFFF', fontWeight: '600' },
});
