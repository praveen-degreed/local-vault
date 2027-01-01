import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AccountTile } from '@/components/account-tile';
import { BankCardFace, SmallBankCard } from '@/components/bank-card-face';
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
import { filterAccounts, type BankAccount } from '@/vault/bank-account';
import { filterCards, type BankCard } from '@/vault/bank-card';
import { copySecret } from '@/vault/clipboard';
import { useEntries } from '@/vault/entries-context';
import { CATEGORIES, type Category, type Entry } from '@/vault/entry';
import { filterEntries } from '@/vault/filter';
import { usePreferences } from '@/vault/preferences';
import { assessVault } from '@/vault/safety';

export default function VaultScreen() {
  const theme = useTheme();
  const { entries, cards, accounts } = useEntries();
  const { vaultView, clipboardSeconds } = usePreferences().preferences;
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category | 'Cards' | 'Accounts' | null>(null);
  const [notice, setNotice] = useNotice();

  const onlyCards = category === 'Cards';
  const onlyAccounts = category === 'Accounts';
  const shown = category === 'Cards' || category === 'Accounts' ? [] : filterEntries(entries, search, category);
  // Above every password there is a row of small cards and accounts. The categories are for passwords.
  const shownCards = onlyCards || category == null ? filterCards(cards, search) : [];
  const shownAccounts = onlyAccounts || category == null ? filterAccounts(accounts, search) : [];
  const nothingSaved = (onlyCards && cards.length === 0) || (onlyAccounts && accounts.length === 0);
  const nothingFound = shown.length + shownCards.length + shownAccounts.length === 0 && !nothingSaved;
  const isEmpty = entries.length + cards.length + accounts.length === 0;
  const report = assessVault(entries);
  const fixCount = report.toFix.length;

  function toggleSearch() {
    setSearch('');
    setSearching(!searching);
  }

  const open = (entry: Entry) => router.push({ pathname: '/entry/[id]', params: { id: entry.id } });

  const openCard = (card: BankCard) => router.push({ pathname: '/card/[id]', params: { id: card.id } });
  const addCard = () => router.push('/card/form');
  const openAccount = (account: BankAccount) => router.push({ pathname: '/account/[id]', params: { id: account.id } });
  const shareAccount = (account: BankAccount) => router.push({ pathname: '/account/share', params: { id: account.id } });
  const addAccount = () => router.push('/account/form');
  const addPassword = () => router.push('/entry/form');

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
          {!isEmpty && (
            <IconButton icon="search" label={searching ? 'Close search' : 'Search'} onPress={toggleSearch} />
          )}
          <IconButton
            icon="plus"
            kind="main"
            label={onlyCards ? 'Add a card' : onlyAccounts ? 'Add a bank account' : 'Add a password'}
            onPress={onlyCards ? addCard : onlyAccounts ? addAccount : addPassword}
          />
        </>
      }>
      <UpdateBanner />
      {isEmpty ? (
        <View style={styles.empty}>
          <Title>Your vault is empty</Title>
          <Body>Add the password you use most. It takes about 20 seconds.</Body>
          <PrimaryButton label="Add your first password" onPress={addPassword} />
          <SecondaryButton label="Import from Chrome" onPress={() => router.push('/import')} />
          <SecondaryButton label="Add a bank card" onPress={addCard} />
          <SecondaryButton label="Add a bank account" onPress={addAccount} />
        </View>
      ) : (
        <>
          {searching && (
            <TextField
              label="Search the vault"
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
            <Chip label="Cards" selected={onlyCards} onPress={() => setCategory('Cards')} />
            <Chip label="Accounts" selected={onlyAccounts} onPress={() => setCategory('Accounts')} />
            {CATEGORIES.map((name) => (
              <Chip key={name} label={name} selected={category === name} onPress={() => setCategory(name)} />
            ))}
          </ScrollView>
          {fixCount > 0 && !onlyCards && !onlyAccounts && (
            <Pressable accessibilityRole="button" onPress={() => router.navigate('/safety')}>
              <Card style={styles.safety}>
                <Text style={styles.toFix}>
                  {fixCount} {fixCount === 1 ? 'password' : 'passwords'} to fix
                </Text>
                <Text style={[styles.score, { color: theme.accentText }]}>Safety {report.score}</Text>
              </Card>
            </Pressable>
          )}
          {onlyCards && cards.length === 0 && (
            <>
              <Body>Keep your bank cards here, so you can copy the number when you pay online.</Body>
              <SecondaryButton label="Add a card" onPress={addCard} />
            </>
          )}
          {onlyAccounts && accounts.length === 0 && (
            <>
              <Body>Keep the details people need to send you money here, and share them in a few taps.</Body>
              <SecondaryButton label="Add a bank account" onPress={addAccount} />
            </>
          )}
          {onlyAccounts &&
            shownAccounts.map((account) => (
              <AccountTile
                key={account.id}
                account={account}
                onPress={() => openAccount(account)}
                onShare={() => shareAccount(account)}
              />
            ))}
          {onlyCards && shownCards.map((card) => <BankCardFace key={card.id} card={card} onPress={() => openCard(card)} />)}
          {category == null && shownCards.length + shownAccounts.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.chipBar}
              contentContainerStyle={styles.cards}>
              {shownCards.map((card) => (
                <SmallBankCard key={card.id} card={card} onPress={() => openCard(card)} />
              ))}
              {shownAccounts.map((account) => (
                <AccountTile key={account.id} small account={account} onPress={() => openAccount(account)} />
              ))}
            </ScrollView>
          )}
          {nothingFound && (
            <Body>{onlyCards ? 'No cards match.' : onlyAccounts ? 'No bank accounts match.' : 'No passwords match.'}</Body>
          )}
          {vaultView === 'tiles' && shown.length > 0 && (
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
  cards: { gap: 12, paddingHorizontal: Spacing.lg },
  safety: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  toFix: { fontSize: 16, fontWeight: '600' },
  score: { fontSize: 16, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  list: { paddingLeft: 14, paddingRight: 6 },
});
