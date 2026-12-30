import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';

/** What changed in a version, one line each. */
export function ChangeList({ changes }: { changes: readonly string[] }) {
  return (
    <View style={styles.list}>
      {changes.map((change) => (
        <View key={change} accessible style={styles.row}>
          <Text style={styles.text}>•</Text>
          <Text style={[styles.text, styles.grow]}>{change}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 6 },
  row: { flexDirection: 'row', gap: 10 },
  grow: { flex: 1 },
  text: { fontSize: 16, lineHeight: 22 },
});
