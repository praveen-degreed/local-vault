import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Card, Divider } from '@/components/card';
import { EntryRow } from '@/components/entry-row';
import { TabScreen } from '@/components/screen';
import { Body, Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { useEntries } from '@/vault/entries-context';
import { assessVault, describeProblems } from '@/vault/safety';

export default function SafetyScreen() {
  const theme = useTheme();
  const { entries } = useEntries();
  const report = assessVault(entries);
  const fixCount = report.toFix.length;
  const block = fixCount === 0 ? theme.good : theme.attention;

  if (report.score == null) {
    return (
      <TabScreen title="Safety">
        <Body>Add a password to see your score.</Body>
      </TabScreen>
    );
  }

  return (
    <TabScreen title="Safety">
      <View accessible style={[styles.score, { backgroundColor: block.background, borderRadius: theme.radius.card }]}>
        <Text style={[styles.label, { color: block.text }]}>Safety score out of 100</Text>
        <Text style={[styles.value, { color: block.text, fontWeight: theme.titleWeight }]}>{report.score}</Text>
        <Text style={[styles.label, { color: block.text }]}>
          {fixCount === 0
            ? 'Every password is strong and used only once.'
            : `${fixCount} ${fixCount === 1 ? 'password needs' : 'passwords need'} changing`}
        </Text>
      </View>
      {fixCount > 0 && (
        <>
          <Body>Change these on the website or app first, then save the new password here.</Body>
          <Card style={styles.list}>
            {report.toFix.map(({ entry, problems, names }, index) => {
              const problem = describeProblems(problems);
              // An entry with several passwords says which ones to change.
              const several = entry.extras.some((extra) => extra.secret);
              const why = several ? `${names.join(', ')}: ${problem.toLowerCase()}` : problem;
              return (
                <View key={entry.id}>
                  {index > 0 && <Divider />}
                  <EntryRow
                    entry={entry}
                    detail={why}
                    detailColor={theme.danger}
                    label={`${entry.title}: ${why}. Change password.`}
                    onPress={() => router.push({ pathname: '/entry/form', params: { id: entry.id } })}
                  />
                </View>
              );
            })}
          </Card>
        </>
      )}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  score: { padding: 20 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  value: { fontSize: 72, lineHeight: 82, letterSpacing: -2 },
  list: { paddingLeft: 14 },
});
