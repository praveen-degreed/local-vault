import { router } from 'expo-router';

import { Card, ChoiceRow, Divider, SwitchRow } from '@/components/card';
import { PlainScreen } from '@/components/plain-screen';
import { Title } from '@/components/text';
import { useEntries } from '@/vault/entries-context';
import { CLIPBOARD_CHOICES, usePreferences } from '@/vault/preferences';

export default function ProtectionScreen() {
  const { preferences, change } = usePreferences();
  const { downloadMissingIcons, clearIcons } = useEntries();

  return (
    <PlainScreen onBack={() => router.back()}>
      <Title>Protection</Title>
      <Card>
        <ChoiceRow
          label="Clear a copied password after"
          choices={CLIPBOARD_CHOICES}
          value={preferences.clipboardSeconds}
          onChange={(clipboardSeconds) => change({ clipboardSeconds })}
        />
        <Divider />
        <SwitchRow
          label="Block screenshots"
          hint="Also hides the app in the recent-apps list."
          value={preferences.blockScreenshots}
          onChange={(blockScreenshots) => change({ blockScreenshots })}
        />
        <Divider />
        <SwitchRow
          label="Download site icons"
          hint="Off: nothing leaves this phone. On: when an entry has no built-in icon, the app asks the website of that entry for its icon, once. The website sees that request; nobody else does."
          value={preferences.siteIcons}
          onChange={(on) => {
            change({ siteIcons: on });
            void (on ? downloadMissingIcons() : clearIcons());
          }}
        />
      </Card>
    </PlainScreen>
  );
}
