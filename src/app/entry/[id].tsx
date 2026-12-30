import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { EntryTile } from '@/components/entry-tile';
import { Icon } from '@/components/icon';
import { PlainScreen } from '@/components/plain-screen';
import { Mono, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { copySecret } from '@/vault/clipboard';
import { useEntries } from '@/vault/entries-context';
import { usePreferences } from '@/vault/preferences';

export default function EntryScreen() {
  const theme = useTheme();
  const seconds = usePreferences().preferences.clipboardSeconds;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { entries, remove, setApps, clearHistory } = useEntries();
  /** Which password is readable. Showing one hides the others. */
  const [shownKey, setShownKey] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [notice, setNotice] = useState('');

  const entry = entries.find((candidate) => candidate.id === id);

  useEffect(() => {
    if (notice === '') return;
    const timer = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  if (entry == null) {
    return (
      <PlainScreen onBack={() => router.back()}>
        <Text style={[styles.value, { color: theme.textSecondary }]}>This password is no longer in the vault.</Text>
      </PlainScreen>
    );
  }

  async function copy(label: string, text: string) {
    await copySecret(text, seconds);
    setNotice(`${label} copied. The clipboard clears in ${seconds} seconds.`);
  }

  function confirmDelete(title: string, entryId: string) {
    Alert.alert(`Delete ${title}?`, 'This password will be removed from the vault. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          router.back();
          await remove(entryId);
        },
      },
    ]);
  }

  function confirmClearHistory(entryId: string) {
    Alert.alert('Delete the past passwords?', 'The current passwords stay. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void clearHistory(entryId) },
    ]);
  }

  const field = (label: string, value: string, options: { secret?: boolean; copy?: boolean; key?: string } = {}) => {
    if (value === '') return null;
    const key = options.key ?? label;
    const shown = shownKey === key;
    return (
      <View key={key} style={[styles.field, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.grow}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
          <Text selectable={!options.secret} style={[styles.value, { color: theme.text }, options.secret && styles.mono]}>
            {options.secret && !shown ? '•'.repeat(12) : value}
          </Text>
        </View>
        {options.secret && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${shown ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            onPress={() => setShownKey(shown ? null : key)}
            style={styles.iconButton}>
            <Icon name="eye" color={theme.accentText} />
          </Pressable>
        )}
        {options.copy && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Copy ${label.toLowerCase()}`}
            onPress={() => copy(label, value)}
            style={styles.iconButton}>
            <Icon name="copy" color={theme.accentText} />
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <PlainScreen
      onBack={() => router.back()}
      footer={
        <>
          <PrimaryButton
            label="Edit"
            onPress={() => router.push({ pathname: '/entry/form', params: { id: entry.id } })}
          />
          <SecondaryButton
            label="Delete"
            color={theme.danger}
            onPress={() => confirmDelete(entry.title, entry.id)}
          />
        </>
      }>
      <View style={styles.header}>
        <EntryTile title={entry.title} website={entry.website} color={entry.color} icon={entry.icon} size={56} />
        <View style={styles.grow}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
            {entry.title}
          </Text>
          <Text style={[styles.label, { color: theme.textSecondary }]}>{entry.category}</Text>
        </View>
      </View>
      {field('Username', entry.username, { copy: true })}
      {field('Password', entry.password, { secret: true, copy: true })}
      {entry.extras.map((extra, index) =>
        field(extra.name, extra.value, { secret: extra.secret, copy: true, key: `extra-${index}` }),
      )}
      {field('Website', entry.website)}
      {field('Notes', entry.notes)}
      {entry.apps.map((app) => (
        <View
          key={`${app.packageName} ${app.signer}`}
          style={[styles.field, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.grow}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Fills in the app</Text>
            <Text style={[styles.value, { color: theme.text }]}>{app.name}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Stop filling in ${app.name}`}
            onPress={() => void setApps(entry.id, entry.apps.filter((other) => other !== app))}
            style={styles.textButton}>
            <Text style={[styles.linkText, { color: theme.danger }]}>Remove</Text>
          </Pressable>
        </View>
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
        <Pressable accessibilityRole="button" onPress={() => confirmClearHistory(entry.id)} style={styles.link}>
          <Text style={[styles.linkText, { color: theme.danger }]}>Delete past passwords</Text>
        </Pressable>
      )}
      <Text accessibilityLiveRegion="polite" style={[styles.notice, { color: theme.success }]}>
        {notice}
      </Text>
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 6 },
  grow: { flex: 1 },
  title: { fontSize: 24, fontWeight: '600' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingVertical: 10,
    minHeight: 64,
    borderWidth: 1,
    borderRadius: Radius.card,
  },
  label: { fontSize: 13 },
  value: { fontSize: 16, lineHeight: 22, marginTop: 2 },
  mono: { fontFamily: Mono },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  textButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 15, fontWeight: '500' },
  notice: { fontSize: 14, minHeight: 20 },
});
