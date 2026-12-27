import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Stand-in for a tab whose real screen arrives in a later work item. */
export function Placeholder({ title, note }: { title: string; note: string }) {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: theme.background }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        {title}
      </Text>
      <Text style={[styles.note, { color: theme.textSecondary }]}>{note}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, padding: Spacing.xl, gap: Spacing.sm },
  title: { fontSize: 30, fontWeight: '600', marginTop: Spacing.xl },
  note: { fontSize: 15 },
});
