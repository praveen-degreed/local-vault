import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SecondaryButton } from '@/components/buttons';
import { EntryTile } from '@/components/entry-tile';
import { ErrorText, TextField } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { UnlockScreen } from '@/screens/unlock-screen';
import { EntriesProvider, useEntries } from '@/vault/entries-context';
import type { AppLink, Entry } from '@/vault/entry';
import { PreferencesProvider } from '@/vault/preferences';
import { useVault, VaultProvider } from '@/vault/session';

import { findConnectable, findMatches, getTargetName, type FillTarget } from './match';
import { Autofill } from './native';

/** What AutofillActivity starts this component with. */
type AutofillProps = AppLink & { webDomain: string | null; secure: boolean };

/** The app's second root, opened over another app. It has its own vault session, so it always asks to unlock. */
export function AutofillApp({ webDomain, secure, packageName, signer, name }: AutofillProps) {
  const target: FillTarget =
    webDomain == null ? { kind: 'app', packageName, signer, name } : { kind: 'site', host: webDomain, secure };

  return (
    <SafeAreaProvider>
      <PreferencesProvider>
        <VaultProvider>
          <StatusBar style="auto" />
          <EntriesProvider>
            <AutofillScreen target={target} />
          </EntriesProvider>
        </VaultProvider>
      </PreferencesProvider>
    </SafeAreaProvider>
  );
}

const FILL_FAILED = 'The login could not be filled in. Close this and try again.';

const close = () => void Autofill?.cancel();

function AutofillScreen({ target }: { target: FillTarget }) {
  const theme = useTheme();
  const { status } = useVault();
  const { ready } = useEntries();

  if (status === 'locked') return <UnlockScreen fillInto={getTargetName(target)} />;
  if (status === 'new') {
    return (
      <PlainScreen footer={<SecondaryButton label="Close" color={theme.accentText} onPress={close} />}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          No vault yet
        </Text>
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          Open LocalVault and create your vault first. Then it can fill in your logins.
        </Text>
      </PlainScreen>
    );
  }
  if (!ready) return <View style={{ flex: 1, backgroundColor: theme.background }} />;
  return <ChooseLogin target={target} />;
}

function ChooseLogin({ target }: { target: FillTarget }) {
  const theme = useTheme();
  const { entries, update, setApps } = useEntries();
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const started = useRef(false);

  const place = getTargetName(target);
  const insecure = target.kind === 'site' && !target.secure;
  const matches = findMatches(entries, target);
  const only = matches.length === 1 && !insecure ? matches[0] : null;
  const wanted = query.trim().toLowerCase();
  const others = findConnectable(entries, target).filter((entry) =>
    `${entry.title} ${entry.username}`.toLowerCase().includes(wanted),
  );

  async function fill(entry: Entry) {
    await Autofill?.fill(entry.username, entry.password).catch(() => setError(FILL_FAILED));
  }

  useEffect(() => {
    // One login for this place: there is nothing to choose. Runs once, so connecting an entry does not fill twice.
    if (started.current) return;
    started.current = true;
    if (only != null) Autofill?.fill(only.username, only.password).catch(() => setError(FILL_FAILED));
  });

  async function connectAndFill(entry: Entry) {
    try {
      if (target.kind === 'site') {
        const { title, username, password, extras, notes, category, color } = entry;
        await update(entry.id, { title, username, password, extras, notes, category, color, website: target.host });
      } else {
        const { packageName, signer, name } = target;
        await setApps(entry.id, [...entry.apps, { packageName, signer, name }]);
      }
    } catch {
      setError('Could not save. Try again.');
      return;
    }
    await fill(entry);
  }

  function confirmConnect(entry: Entry) {
    const advice =
      target.kind === 'site'
        ? 'Check that this is the real address of the website. LocalVault will save it in the entry and offer this login there from now on.'
        : `Only do this if you trust the app (${target.packageName}). LocalVault will offer this login there from now on.`;
    Alert.alert(`Use ${entry.title} for ${place}?`, advice, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Use it', onPress: () => void connectAndFill(entry) },
    ]);
  }

  const row = (entry: Entry, onPress: () => void) => (
    <Pressable
      key={entry.id}
      accessibilityRole="button"
      accessibilityLabel={`${entry.title}, ${entry.username}`}
      onPress={onPress}
      style={[styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <EntryTile title={entry.title} website={entry.website} color={entry.color} icon={entry.icon} />
      <View style={styles.grow}>
        <Text style={[styles.name, { color: theme.text }]}>{entry.title}</Text>
        {entry.username !== '' && <Text style={{ color: theme.textSecondary }}>{entry.username}</Text>}
      </View>
    </Pressable>
  );

  // The one login is on its way to the other app; showing the list for a moment would only flicker.
  if (only != null && error === '') return <View style={{ flex: 1, backgroundColor: theme.background }} />;

  return (
    <PlainScreen footer={<SecondaryButton label="Cancel" color={theme.accentText} onPress={close} />}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        {matches.length > 0 ? `Choose a login for ${place}` : `No login saved for ${place}`}
      </Text>
      {insecure && (
        <Text style={[styles.body, { color: theme.danger }]}>
          This page is not encrypted, so others on the network could read the password you fill in.
        </Text>
      )}
      <ErrorText message={error} />
      {matches.map((entry) => row(entry, () => void fill(entry)))}
      <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>
        Use another entry
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        {target.kind === 'site'
          ? 'Only entries without a website are listed. A login saved for another website is never offered here.'
          : 'LocalVault remembers your choice for this app.'}
      </Text>
      <TextField label="Search" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} />
      {others.map((entry) => row(entry, () => confirmConnect(entry)))}
      {others.length === 0 && <Text style={[styles.body, { color: theme.textSecondary }]}>Nothing to show.</Text>}
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, lineHeight: 30, fontWeight: '600' },
  heading: { fontSize: 17, fontWeight: '600', marginTop: 10 },
  body: { fontSize: 15, lineHeight: 21 },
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
  name: { fontSize: 16, fontWeight: '600' },
});
