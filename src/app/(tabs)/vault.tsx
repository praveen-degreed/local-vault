import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '@/components/buttons';
import { Chip } from '@/components/chip';
import { EntryTile } from '@/components/entry-tile';
import { Icon } from '@/components/icon';
import { HeroScreen } from '@/components/screen';
import { UpdateBanner } from '@/components/update-banner';
import { Brand, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useEntries } from '@/vault/entries-context';
import { CATEGORIES, type Category } from '@/vault/entry';
import { filterEntries } from '@/vault/filter';
import { assessVault } from '@/vault/safety';

export default function VaultScreen() {
  const theme = useTheme();
  const { entries } = useEntries();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category | null>(null);

  const shown = filterEntries(entries, search, category);
  const report = assessVault(entries);
  const fixCount = report.toFix.length;
  const count = `${entries.length} ${entries.length === 1 ? 'password' : 'passwords'}`;

  return (
    <HeroScreen
      hero={
        <View style={styles.heroRow}>
          <View style={styles.grow}>
            <Text style={styles.heroLabel}>Your vault</Text>
            <Text style={styles.heroValue}>{count}</Text>
            {report.score != null && (
              <Text style={styles.heroLabel}>
                Safety score {report.score} · {fixCount === 0 ? 'nothing to fix' : `${fixCount} to fix`}
              </Text>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a password"
            onPress={() => router.push('/entry/form')}
            style={styles.add}>
            <Icon name="plus" color={Brand.onPrimary} />
          </Pressable>
        </View>
      }>
      <UpdateBanner />
      {entries.length === 0 ? (
        <View style={styles.empty}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
            Your vault is empty
          </Text>
          <Text style={[styles.lead, { color: theme.textSecondary }]}>
            Add the password you use most. It takes about 20 seconds.
          </Text>
          <View style={styles.action}>
            <PrimaryButton label="Add your first password" onPress={() => router.push('/entry/form')} />
          </View>
        </View>
      ) : (
        <>
          <View style={[styles.search, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Icon name="search" color={theme.textSecondary} size={20} />
            <TextInput
              accessibilityLabel="Search passwords"
              placeholder="Search"
              placeholderTextColor={theme.textSecondary}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.searchInput, { color: theme.text }]}
            />
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipBar}
            contentContainerStyle={styles.chips}>
            <Chip label="All" selected={category == null} onPress={() => setCategory(null)} />
            {CATEGORIES.map((name) => (
              <Chip key={name} label={name} selected={category === name} onPress={() => setCategory(name)} />
            ))}
          </ScrollView>
          {shown.length === 0 && (
            <Text style={[styles.lead, styles.none, { color: theme.textSecondary }]}>No passwords match.</Text>
          )}
          {shown.map((entry) => (
            <Pressable
              key={entry.id}
              accessibilityRole="button"
              accessibilityLabel={[entry.title, entry.username].filter(Boolean).join(', ')}
              onPress={() => router.push({ pathname: '/entry/[id]', params: { id: entry.id } })}
              style={[styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <EntryTile title={entry.title} website={entry.website} color={entry.color} icon={entry.icon} />
              <View style={styles.grow}>
                <Text numberOfLines={1} style={[styles.rowTitle, { color: theme.text }]}>
                  {entry.title}
                </Text>
                <Text numberOfLines={1} style={[styles.rowSub, { color: theme.textSecondary }]}>
                  {entry.username || entry.category}
                </Text>
              </View>
            </Pressable>
          ))}
        </>
      )}
    </HeroScreen>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
  heroLabel: { color: Brand.onBrandSoft, fontSize: 13 },
  heroValue: { color: Brand.onBrand, fontSize: 26, fontWeight: '600' },
  add: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 12, gap: 12 },
  title: { fontSize: 22, fontWeight: '600' },
  lead: { fontSize: 15, textAlign: 'center' },
  none: { paddingVertical: 24 },
  action: { alignSelf: 'stretch' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: Radius.field,
  },
  searchInput: { flex: 1, fontSize: 16, minHeight: 46 },
  chipBar: { flexGrow: 0 },
  chips: { gap: 8, alignItems: 'center' },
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
});
