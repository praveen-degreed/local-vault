import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EntryTile } from '@/components/entry-tile';
import { HeroScreen } from '@/components/screen';
import { Brand, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useEntries } from '@/vault/entries-context';
import { assessVault, describeProblems } from '@/vault/safety';

export default function SafetyScreen() {
  const theme = useTheme();
  const { entries } = useEntries();
  const report = assessVault(entries);
  const fixCount = report.toFix.length;

  return (
    <HeroScreen
      hero={
        <View>
          <Text style={styles.heroLabel}>Safety score</Text>
          <Text style={styles.heroValue}>{report.score == null ? 'No passwords yet' : `${report.score} out of 100`}</Text>
          <Text style={styles.heroLabel}>
            {report.score == null
              ? 'Add a password to see your score'
              : fixCount === 0
                ? 'Nothing to fix'
                : `${fixCount} ${fixCount === 1 ? 'password needs' : 'passwords need'} changing`}
          </Text>
        </View>
      }>
      {report.score != null && fixCount === 0 && (
        <Text style={[styles.lead, { color: theme.textSecondary }]}>
          Every password is strong and used only once.
        </Text>
      )}
      {fixCount > 0 && (
        <Text style={[styles.lead, { color: theme.textSecondary }]}>
          Change these on the website or app first, then save the new password here.
        </Text>
      )}
      {report.toFix.map(({ entry, problems, names }) => {
        const problem = describeProblems(problems);
        // An entry with several passwords says which ones to change.
        const why = entry.extras.some((extra) => extra.secret) ? `${names.join(', ')}: ${problem.toLowerCase()}` : problem;
        return (
          <Pressable
            key={entry.id}
            accessibilityRole="button"
            accessibilityLabel={`${entry.title}: ${why}. Change password.`}
            onPress={() => router.push({ pathname: '/entry/form', params: { id: entry.id } })}
            style={[styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <EntryTile title={entry.title} website={entry.website} color={entry.color} icon={entry.icon} />
            <View style={styles.grow}>
              <Text numberOfLines={1} style={[styles.rowTitle, { color: theme.text }]}>
                {entry.title}
              </Text>
              <Text style={[styles.rowSub, { color: theme.danger }]}>{why}</Text>
            </View>
            <Text style={[styles.fix, { color: theme.accentText }]}>Change</Text>
          </Pressable>
        );
      })}
    </HeroScreen>
  );
}

const styles = StyleSheet.create({
  heroLabel: { color: Brand.onBrandSoft, fontSize: 13 },
  heroValue: { color: Brand.onBrand, fontSize: 26, fontWeight: '600' },
  lead: { fontSize: 15, lineHeight: 21 },
  grow: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    minHeight: 68,
    borderWidth: 1,
    borderRadius: Radius.card,
  },
  rowTitle: { fontSize: 16, fontWeight: '600' },
  rowSub: { fontSize: 14, marginTop: 2 },
  fix: { fontSize: 15, fontWeight: '600' },
});
