import { StyleSheet } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { Card } from '@/components/card';
import { ChangeList } from '@/components/change-list';
import { ErrorText } from '@/components/fields';
import { Body, Text } from '@/components/text';
import { UPDATES_SUPPORTED, useUpdates } from '@/updates/updates-context';
import { usePreferences } from '@/vault/preferences';

/** The Update button with its progress and any problem. Used by the banner and by Settings. */
export function UpdateAction() {
  const { progress, installFailed, install } = useUpdates();
  const label = progress == null ? 'Update' : `Downloading ${Math.round(progress * 100)}%`;

  return (
    <>
      <PrimaryButton label={label} disabled={progress != null} onPress={() => void install()} />
      {installFailed && (
        <ErrorText message="The update could not be downloaded or opened. Check your connection and try again." />
      )}
    </>
  );
}

/** At the top of the vault: asks once whether to look for new versions, and later says when there is one. */
export function UpdateBanner() {
  const { preferences, change } = usePreferences();
  const { update, progress } = useUpdates();

  if (!UPDATES_SUPPORTED) return null;

  if (update != null && preferences.dismissedBuild !== update.build) {
    return (
      <Card style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>
          Version {update.version} is available
        </Text>
        {update.changes != null && update.changes.length > 0 && <ChangeList changes={update.changes} />}
        <Body>Your passwords stay where they are. Android asks you to confirm.</Body>
        <UpdateAction />
        {progress == null && (
          <SecondaryButton label="Later" onPress={() => change({ dismissedBuild: update.build })} />
        )}
      </Card>
    );
  }

  if (preferences.updateChecks == null) {
    return (
      <Card style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>
          Hear about new versions?
        </Text>
        <Body>
          LocalVault can ask GitHub once a day. GitHub sees your internet address, but nothing from your vault.
        </Body>
        <PrimaryButton label="Turn on" onPress={() => change({ updateChecks: true })} />
        <SecondaryButton label="No thanks" onPress={() => change({ updateChecks: false })} />
      </Card>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  card: { paddingVertical: 18, gap: 12 },
  title: { fontSize: 19, fontWeight: '700' },
});
