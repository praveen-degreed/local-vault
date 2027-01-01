import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, PrimaryButton, SecondaryButton } from '@/components/buttons';
import { Card } from '@/components/card';
import { EntryMark } from '@/components/entry-tile';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Text } from '@/components/text';
import { Mono, Spacing, type Block } from '@/constants/theme';
import { useNotice } from '@/hooks/use-notice';
import { useTheme } from '@/hooks/use-theme';
import { copySecret } from '@/vault/clipboard';
import { KEPT_DAYS } from '@/vault/deleted';
import { useEntries } from '@/vault/entries-context';
import { getTileIndex, type Entry } from '@/vault/entry';
import { describeAge, getPasswordChangedAt } from '@/vault/history';
import { usePreferences } from '@/vault/preferences';
import { rateStrength } from '@/vault/strength';

export default function EntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useEntries().entries.find((candidate) => candidate.id === id);

  if (entry == null) {
    return (
      <PlainScreen onBack={() => router.back()}>
        <Body>This password is no longer in the vault.</Body>
      </PlainScreen>
    );
  }

  return <EntryDetails entry={entry} />;
}

function EntryDetails({ entry }: { entry: Entry }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const seconds = usePreferences().preferences.clipboardSeconds;
  const { remove, setApps, clearHistory } = useEntries();
  /** Which password is readable. Showing one hides the others. */
  const [shownKey, setShownKey] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [now] = useState(() => Date.now());
  const [notice, setNotice] = useNotice();

  const hero = theme.headers[getTileIndex(entry)];
  const strength = rateStrength(entry.password);

  async function copy(label: string, text: string) {
    await copySecret(text, seconds);
    setNotice(`${label} copied. The clipboard clears in ${seconds} seconds.`);
  }

  function confirmDelete() {
    Alert.alert(`Delete ${entry.title}?`, `It stays in Settings, Recently deleted, for ${KEPT_DAYS} days.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          router.back();
          await remove('password', entry.id);
        },
      },
    ]);
  }

  function confirmClearHistory() {
    Alert.alert('Delete the past passwords?', 'The current passwords stay. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void clearHistory(entry.id) },
    ]);
  }

  const field = (label: string, value: string, options: { secret?: boolean; copy?: boolean; key?: string } = {}) => {
    if (value === '') return null;
    const key = options.key ?? label;
    const shown = shownKey === key;
    return (
      <Card key={key} style={styles.field}>
        <View style={styles.grow}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
          <Text selectable={!options.secret} style={[styles.value, options.secret && styles.mono]}>
            {options.secret && !shown ? '•'.repeat(12) : value}
          </Text>
        </View>
        {options.secret && (
          <IconButton
            icon="eye"
            kind="plain"
            label={`${shown ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            onPress={() => setShownKey(shown ? null : key)}
          />
        )}
        {options.copy && (
          <IconButton
            icon="copy"
            kind="plain"
            label={`Copy ${label.toLowerCase()}`}
            onPress={() => void copy(label, value)}
          />
        )}
      </Card>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar style={hero.onDark ? 'light' : 'dark'} />
      <ScrollView>
        <View
          style={[
            styles.hero,
            {
              paddingTop: insets.top + Spacing.sm,
              backgroundColor: hero.background,
              borderBottomLeftRadius: theme.radius.header,
              borderBottomRightRadius: theme.radius.header,
            },
          ]}>
          <View style={styles.ghost} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <EntryMark entry={entry} size={170} color={hero.shade} />
          </View>
          <View style={styles.bar}>
            <IconButton
              icon="back"
              label="Back"
              color={hero.onButton}
              background={hero.button}
              onPress={() => router.back()}
            />
            <IconButton
              icon="edit"
              label="Edit"
              color={hero.onButton}
              background={hero.button}
              onPress={() => router.push({ pathname: '/entry/form', params: { id: entry.id } })}
            />
          </View>
          <Text style={[styles.category, { color: hero.detail }]}>{entry.category}</Text>
          <Text
            accessibilityRole="header"
            style={[styles.title, theme.heading, { color: hero.text }]}>
            {entry.title}
          </Text>
        </View>
        <View style={styles.content}>
          {field('Username', entry.username, { copy: true })}
          {field('Password', entry.password, { secret: true, copy: true })}
          <View style={styles.stats}>
            <Stat label="Strength" value={strength.label} block={strength.score >= 3 ? theme.good : theme.attention} />
            <Stat
              label="Last changed"
              value={describeAge(getPasswordChangedAt(entry), now)}
              block={{ background: theme.card, text: theme.text }}
            />
          </View>
          {entry.extras.map((extra, index) =>
            field(extra.name, extra.value, { secret: extra.secret, copy: true, key: `extra-${index}` }),
          )}
          {field('Website', entry.website)}
          {field('Notes', entry.notes)}
          {entry.apps.map((app) => (
            <Card key={`${app.packageName} ${app.signer}`} style={styles.field}>
              <View style={styles.grow}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Fills in the app</Text>
                <Text style={styles.value}>{app.name}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Stop filling in ${app.name}`}
                onPress={() => void setApps(entry.id, entry.apps.filter((other) => other !== app))}
                style={styles.remove}>
                <Text style={[styles.linkText, { color: theme.danger }]}>Remove</Text>
              </Pressable>
            </Card>
          ))}
          {entry.history.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: historyOpen }}
              onPress={() => setHistoryOpen(!historyOpen)}
              style={styles.link}>
              <Text style={[styles.linkText, { color: theme.accentText }]}>
                {historyOpen ? 'Hide past passwords' : `Past passwords (${entry.history.length})`}
              </Text>
            </Pressable>
          )}
          {historyOpen &&
            entry.history.map((past, index) =>
              field(`${past.name} until ${new Date(past.replacedAt).toLocaleDateString()}`, past.value, {
                secret: true,
                copy: true,
                key: `past-${index}`,
              }),
            )}
          {historyOpen && entry.history.length > 0 && (
            <Pressable accessibilityRole="button" onPress={confirmClearHistory} style={styles.link}>
              <Text style={[styles.linkText, { color: theme.danger }]}>Delete past passwords</Text>
            </Pressable>
          )}
          <SecondaryButton label="Delete" color={theme.danger} onPress={confirmDelete} />
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        {/* Always there, so a screen reader notices when the text changes. */}
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.notice, { color: theme.success }, notice === '' && styles.noNotice]}>
          {notice}
        </Text>
        <PrimaryButton label="Copy password" icon="copy" onPress={() => void copy('Password', entry.password)} />
      </View>
    </View>
  );
}

type StatProps = { label: string; value: string; block: Pick<Block, 'background' | 'text'> };

function Stat({ label, value, block }: StatProps) {
  const theme = useTheme();

  return (
    <View accessible style={[styles.stat, { backgroundColor: block.background, borderRadius: theme.radius.card }]}>
      <Text style={[styles.label, { color: block.text }]}>{label}</Text>
      <Text style={[styles.statValue, { color: block.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hero: { minHeight: 250, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxl, overflow: 'hidden' },
  ghost: { position: 'absolute', right: -24, bottom: -20 },
  bar: { flexDirection: 'row', justifyContent: 'space-between' },
  category: { marginTop: 'auto', paddingTop: Spacing.xxl, fontSize: 16, fontWeight: '500' },
  title: { fontSize: 42, lineHeight: 48, letterSpacing: -0.8 },
  content: { padding: Spacing.lg, gap: Spacing.md },
  grow: { flex: 1 },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 74, paddingRight: 6, paddingVertical: 12 },
  label: { fontSize: 14 },
  value: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  mono: { fontFamily: Mono, fontWeight: '400' },
  stats: { flexDirection: 'row', gap: Spacing.md },
  stat: { flex: 1, minHeight: 88, padding: 18, justifyContent: 'space-between' },
  statValue: { fontSize: 20, fontWeight: '700' },
  remove: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 16, fontWeight: '600' },
  footer: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.sm },
  notice: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  noNotice: { height: 0 },
});
