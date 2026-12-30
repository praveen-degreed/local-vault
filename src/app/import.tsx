import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { Card, Divider, LinkRow } from '@/components/card';
import { ErrorText } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Text, Title } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { pickCsvFile, type PickedCsv } from '@/vault/csv-file';
import { planImport, readLogins, toEntryInputs, UnreadableCsvError, type ImportPlan } from '@/vault/csv-import';
import { useEntries } from '@/vault/entries-context';
import { useVault } from '@/vault/session';

const STEPS = [
  'Open Chrome, tap the three dots, then Settings.',
  'Tap Google Password Manager, then its Settings.',
  'Tap Export passwords and save the file on this phone.',
  'Come back here and choose that file.',
];

const count = (n: number) => `${n} ${n === 1 ? 'password' : 'passwords'}`;

type Found = { file: PickedCsv; plan: ImportPlan; skipped: number };

/** Adds the passwords from a file Chrome exported. Shows what is in it before anything is saved. */
export default function ImportScreen() {
  const theme = useTheme();
  const vault = useVault();
  const { entries, addAll } = useEntries();
  const [found, setFound] = useState<Found | null>(null);
  const [added, setAdded] = useState<number | null>(null);
  const [fileState, setFileState] = useState<'there' | 'deleted' | 'failed'>('there');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function choose() {
    setBusy(true);
    setError('');
    try {
      const file = await vault.withoutAutoLock(pickCsvFile);
      if (file == null) return;
      const { logins, skipped } = readLogins(file.text);
      setFound({ file, plan: planImport(logins, entries), skipped });
    } catch (problem) {
      setError(
        problem instanceof UnreadableCsvError
          ? 'That file is not a list of passwords from Chrome.'
          : 'The file could not be read.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function save({ plan }: Found) {
    setBusy(true);
    setError('');
    try {
      await addAll(toEntryInputs(plan.added, entries.length));
      setAdded(plan.added.length);
    } catch {
      setError('Nothing was added. Try again.');
    } finally {
      setBusy(false);
    }
  }

  function deleteFile({ file }: Found) {
    try {
      file.deleteFile();
      setFileState('deleted');
    } catch {
      setFileState('failed');
    }
  }

  if (found == null) {
    return (
      <PlainScreen
        onBack={() => router.back()}
        footer={<PrimaryButton label={busy ? 'Reading…' : 'Choose the file'} disabled={busy} onPress={choose} />}>
        <Title>Import from Chrome</Title>
        <Body>Chrome can put your passwords in a file. LocalVault reads that file on this phone.</Body>
        <Card style={styles.steps}>
          {STEPS.map((step, index) => (
            <View key={step} accessible style={styles.step}>
              <Text style={[styles.number, { color: theme.accentText }]}>{index + 1}</Text>
              <Text style={[styles.text, styles.grow]}>{step}</Text>
            </View>
          ))}
        </Card>
        <Body>Anyone who gets that file can read your passwords. Delete it when you are done.</Body>
        <ErrorText message={error} />
      </PlainScreen>
    );
  }

  const { plan, skipped } = found;
  // Once there is nothing left to add, all that is left is getting rid of the file.
  if (added != null || plan.added.length === 0) {
    return (
      <PlainScreen
        footer={
          <>
            {fileState !== 'deleted' && <PrimaryButton label="Delete the file" onPress={() => deleteFile(found)} />}
            <SecondaryButton label={fileState === 'deleted' ? 'Done' : 'Keep the file'} onPress={() => router.back()} />
          </>
        }>
        <Title>{added == null ? 'Nothing new to add' : `Added ${count(added)}`}</Title>
        <PlanCard plan={plan} skipped={skipped} added={added ?? 0} />
        {fileState === 'deleted' ? (
          <Body>The file is deleted from this phone.</Body>
        ) : (
          <Body>
            The file still holds your passwords, and anyone can read it. Check that everything is in your vault, then
            delete it. The passwords in Chrome stay there until you delete them in Chrome.
          </Body>
        )}
        <ErrorText message={fileState === 'failed' ? 'The file could not be deleted. Delete it in your Files app.' : ''} />
      </PlainScreen>
    );
  }

  return (
    <PlainScreen
      onBack={() => setFound(null)}
      footer={
        <PrimaryButton
          label={busy ? 'Adding…' : `Add ${count(plan.added.length)}`}
          disabled={busy}
          onPress={() => void save(found)}
        />
      }>
      <Title>{count(plan.added.length)} to add</Title>
      <PlanCard plan={plan} skipped={skipped} added={plan.added.length} />
      <Card>
        {plan.added.map(({ title, username }, index) => (
          <View key={index}>
            {index > 0 && <Divider />}
            <LinkRow label={title} hint={username || 'No username'} />
          </View>
        ))}
      </Card>
      <ErrorText message={error} />
    </PlainScreen>
  );
}

/** What happens to the logins that are not added, and why. Nothing when all of them are. */
function PlanCard({ plan, skipped, added }: { plan: ImportPlan; skipped: number; added: number }) {
  const notes = [
    plan.known > 0 && `${count(plan.known)} already in your vault`,
    skipped > 0 && `${skipped} ${skipped === 1 ? 'line has' : 'lines have'} no password, so nothing is added for ${skipped === 1 ? 'it' : 'them'}`,
    plan.different.length > 0 &&
      `${count(plan.different.length)} not added, because your vault has another one for the same account: ${plan.different
        .map(({ title, username }) => (username ? `${title} (${username})` : title))
        .join(', ')}. Yours are kept.`,
  ].filter((note) => note !== false);
  if (notes.length === 0) return added > 0 ? null : <Body>There are no passwords in this file.</Body>;

  return (
    <Card style={styles.steps}>
      {notes.map((note) => (
        <Text key={note} style={styles.text}>
          {note}
        </Text>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  steps: { paddingVertical: 18, gap: 12 },
  step: { flexDirection: 'row', gap: 12 },
  number: { fontSize: 16, lineHeight: 22, fontWeight: '700', minWidth: 14 },
  text: { fontSize: 16, lineHeight: 22 },
  grow: { flex: 1 },
});
