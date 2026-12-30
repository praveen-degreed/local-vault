import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { IconButton, PrimaryButton, SecondaryButton } from '@/components/buttons';
import { Card, Divider } from '@/components/card';
import { Chip } from '@/components/chip';
import { EntryBlock } from '@/components/entry-block';
import { EntryRow } from '@/components/entry-row';
import { TextField } from '@/components/fields';
import { TabScreen } from '@/components/screen';
import { Body, Text, Title } from '@/components/text';
import { UpdateBanner } from '@/components/update-banner';
import { Spacing } from '@/constants/theme';
import { useNotice } from '@/hooks/use-notice';
import { useTheme } from '@/hooks/use-theme';
import { copySecret } from '@/vault/clipboard';
import { useEntries } from '@/vault/entries-context';
import { CATEGORIES, type Category, type Entry } from '@/vault/entry';
import { filterEntries } from '@/vault/filter';
import { usePreferences } from '@/vault/preferences';
import { assessVault } from '@/vault/safety';

export default function VaultScreen() {
  const theme = useTheme();
  const { entries } = useEntries();
  const { vaultView, clipboardSeconds } = usePreferences().preferences;
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [notice, setNotice] = useNotice();

  const shown = filterEntries(entries, search, category);
  const report = assessVault(entries);
  const fixCount = report.toFix.length;

  function toggleSearch() {
    setSearch('');
    setSearching(!searching);
  }

  const open = (entry: Entry) => router.push({ pathname: '/entry/[id]', params: { id: entry.id } });

  async function copy(entry: Entry) {
    await copySecret(entry.password, clipboardSeconds);
    setNotice(`${entry.title} password copied. It clears in ${clipboardSeconds} seconds.`);
  }

  return (
    <TabScreen
      title="Vault"
      notice={notice}
      actions={
        <>
          {entries.length > 0 && (
            <IconButton icon="search" label={searching ? 'Close search' : 'Search'} onPress={toggleSearch} />
          )}
          <IconButton icon="plus" kind="main" label="Add a password" onPress={() => router.push('/entry/form')} />
        </>
      }>
      <UpdateBanner />
      {entries.length === 0 ? (
        <View style={styles.empty}>
          <Title>Your vault is empty</Title>
          <Body>Add the password you use most. It takes about 20 seconds.</Body>
          <PrimaryButton label="Add your first password" onPress={() => router.push('/entry/form')} />
          <SecondaryButton label="Import from Chrome" onPress={() => router.push('/import')} />
        </View>
      ) : (
        <>
          {searching && (
            <TextField
              label="Search passwords"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
            />
          )}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.chipBar}
            contentContainerStyle={styles.chips}>
            <Chip label="All" selected={category == null} onPress={() => setCategory(null)} />
            {CATEGORIES.map((name) => (
              <Chip key={name} label={name} selected={category === name} onPress={() => setCategory(name)} />
            ))}
          </ScrollView>
          {fixCount > 0 && (
            <Pressable accessibilityRole="button" onPress={() => router.navigate('/safety')}>
              <Card style={styles.safety}>
                <Text style={styles.toFix}>
                  {fixCount} {fixCount === 1 ? 'password' : 'passwords'} to fix
                </Text>
                <Text style={[styles.score, { color: theme.accentText }]}>Safety {report.score}</Text>
              </Card>
            </Pressable>
          )}
          {shown.length === 0 && <Body>No passwords match.</Body>}
          {vaultView === 'tiles' && (
            <View style={styles.grid}>
              {shown.map((entry) => (
                <EntryBlock key={entry.id} entry={entry} onOpen={() => open(entry)} onCopy={() => void copy(entry)} />
              ))}
            </View>
          )}
          {vaultView === 'list' && shown.length > 0 && (
            <Card style={styles.list}>
              {shown.map((entry, index) => (
                <View key={entry.id}>
                  {index > 0 && <Divider />}
                  <EntryRow
                    entry={entry}
                    detail={entry.username || entry.category}
                    onPress={() => open(entry)}
                    end={
                      <IconButton
                        icon="copy"
                        kind="plain"
                        label={`Copy ${entry.title} password`}
                        onPress={() => void copy(entry)}
                      />
                    }
                  />
                </View>
              ))}
            </Card>
          )}
        </>
      )}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  empty: { paddingVertical: 28, gap: 14 },
  // Runs to both edges of the screen, so the row can be seen to continue.
  chipBar: { flexGrow: 0, marginHorizontal: -Spacing.lg },
  chips: { gap: 8, paddingHorizontal: Spacing.lg },
  safety: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  toFix: { fontSize: 16, fontWeight: '600' },
  score: { fontSize: 16, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  list: { paddingLeft: 14, paddingRight: 6 },
});
