import * as Application from 'expo-application';
import { router } from 'expo-router';

import { Card, Divider, LinkRow, SwitchRow } from '@/components/card';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Title } from '@/components/text';
import { UpdateAction } from '@/components/update-banner';
import { useTheme } from '@/hooks/use-theme';
import { useUpdates, type CheckState } from '@/updates/updates-context';
import { usePreferences } from '@/vault/preferences';

const CHECK_NOTES: Record<CheckState, string | undefined> = {
  idle: undefined,
  checking: 'Checking…',
  current: 'You have the newest version.',
  failed: 'GitHub could not be reached. Try again later.',
};

export default function UpdatesScreen() {
  const theme = useTheme();
  const { preferences, change } = usePreferences();
  const { update, checkState, check } = useUpdates();

  return (
    <PlainScreen onBack={() => router.back()}>
      <Title>Updates</Title>
      <Body>You have LocalVault {Application.nativeApplicationVersion}.</Body>
      {update != null && (
        <>
          <Body>Version {update.version} is available. Your passwords stay where they are.</Body>
          <UpdateAction />
        </>
      )}
      <Card>
        <LinkRow
          label="Check for updates now"
          hint={CHECK_NOTES[checkState]}
          hintColor={checkState === 'failed' ? theme.danger : undefined}
          color={theme.accentText}
          onPress={() => void check()}
        />
        <Divider />
        <SwitchRow
          label="Check once a day"
          spokenLabel="Check for updates once a day"
          hint="Asks GitHub for a new version. GitHub sees your internet address, but nothing from your vault."
          value={preferences.updateChecks === true}
          onChange={(updateChecks) => change({ updateChecks })}
        />
      </Card>
    </PlainScreen>
  );
}
