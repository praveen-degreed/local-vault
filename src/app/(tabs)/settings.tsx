import { router } from 'expo-router';
import { Alert } from 'react-native';

import { Autofill } from '@/autofill/native';
import { Card, Divider, LinkRow } from '@/components/card';
import { TabScreen } from '@/components/screen';
import { useTheme } from '@/hooks/use-theme';
import { UPDATES_SUPPORTED, useUpdates } from '@/updates/updates-context';
import { KEPT_DAYS } from '@/vault/deleted';
import { useEntries } from '@/vault/entries-context';
import { usePreferences } from '@/vault/preferences';
import { useVault } from '@/vault/session';

const AUTOFILL_SUPPORTED = Autofill != null && Autofill.getServiceState() !== 'unsupported';

export default function SettingsScreen() {
  const theme = useTheme();
  const vault = useVault();
  const { lastBackupAt } = usePreferences().preferences;
  const { update } = useUpdates();
  const { deleted } = useEntries();

  function confirmErase() {
    Alert.alert(
      'Erase this vault?',
      'Every password saved in LocalVault on this phone will be deleted. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Erase everything',
          style: 'destructive',
          onPress: () =>
            void vault
              .eraseVault()
              .catch(() => Alert.alert('The vault was not erased', 'Close the app fully, open it and try again.')),
        },
      ],
    );
  }

  return (
    <TabScreen title="Settings">
      <Card>
        <LinkRow
          icon="look"
          label="Appearance"
          hint="Theme, light or dark, tiles or list"
          opens
          onPress={() => router.push('/settings/appearance')}
        />
        <Divider />
        <LinkRow
          icon="star"
          label="What’s new"
          hint="What changed in each version"
          opens
          onPress={() => router.push('/settings/whats-new')}
        />
      </Card>
      <Card>
        <LinkRow
          icon="fingerprint"
          label="Unlocking"
          hint="Fingerprint, PIN and master password"
          opens
          onPress={() => router.push('/settings/unlocking')}
        />
        {AUTOFILL_SUPPORTED && (
          <>
            <Divider />
            <LinkRow
              icon="edit"
              label="Autofill"
              hint="Fill in logins in other apps"
              opens
              onPress={() => router.push('/settings/autofill')}
            />
          </>
        )}
        <Divider />
        <LinkRow
          icon="shield"
          label="Protection"
          hint="Clipboard, screenshots and site icons"
          opens
          onPress={() => router.push('/settings/protection')}
        />
      </Card>
      <Card>
        <LinkRow
          icon="cloud"
          label="Backup"
          hint={
            lastBackupAt == null
              ? 'No backup yet. If this phone is lost, so are your passwords.'
              : `Last exported on ${new Date(lastBackupAt).toLocaleDateString()}`
          }
          hintColor={lastBackupAt == null ? theme.danger : undefined}
          opens
          onPress={() => router.push('/backup')}
        />
        <Divider />
        <LinkRow
          icon="plus"
          label="Import from Chrome"
          hint="Add the passwords you saved in Chrome"
          opens
          onPress={() => router.push('/import')}
        />
        <Divider />
        <LinkRow
          icon="trash"
          label="Recently deleted"
          hint={deleted.length === 0 ? `Nothing deleted in the last ${KEPT_DAYS} days` : `${deleted.length} can be brought back`}
          opens
          onPress={() => router.push('/deleted')}
        />
        {UPDATES_SUPPORTED && (
          <>
            <Divider />
            <LinkRow
              icon="download"
              label="Updates"
              hint={update == null ? 'Look for a new version' : `Version ${update.version} is available`}
              opens
              onPress={() => router.push('/settings/updates')}
            />
          </>
        )}
      </Card>
      <Card>
        <LinkRow icon="lock" label="Lock now" onPress={() => void vault.lock()} />
        <Divider />
        <LinkRow icon="trash" label="Erase this vault" color={theme.danger} onPress={confirmErase} />
      </Card>
    </TabScreen>
  );
}
