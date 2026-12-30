import * as Application from 'expo-application';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { ChangeList } from '@/components/change-list';
import { PlainScreen } from '@/components/plain-screen';
import { Text, Title } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import releases from '@/updates/changes.json';

/** "2026-12-30" as "30 December 2026", in the language of the phone. It is a day, so the time zone must not move it. */
const formatDay = (date: string) =>
  new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** What changed in each version. Comes with the app, so it works without a connection. */
export default function WhatsNewScreen() {
  const theme = useTheme();

  return (
    <PlainScreen onBack={() => router.back()}>
      <Title>What’s new</Title>
      {releases.map(({ version, date, changes }) => (
        <Card key={version} style={styles.release}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[theme.heading, styles.version]}>
              {version}
            </Text>
            {version === Application.nativeApplicationVersion && (
              <Text
                style={[
                  styles.badge,
                  {
                    backgroundColor: theme.primary,
                    color: theme.onPrimary,
                    borderRadius: Math.min(14, theme.radius.button),
                  },
                ]}>
                On your phone
              </Text>
            )}
          </View>
          <Text style={[styles.date, { color: theme.textSecondary }]}>{formatDay(date)}</Text>
          <ChangeList changes={changes} />
        </Card>
      ))}
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  release: { paddingVertical: 18 },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  version: { fontSize: 22 },
  badge: { overflow: 'hidden', paddingHorizontal: 11, paddingVertical: 4, fontSize: 13, fontWeight: '700' },
  date: { fontSize: 14, marginBottom: 12 },
});
