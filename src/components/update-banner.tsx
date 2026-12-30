import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { UPDATES_SUPPORTED, useUpdates } from '@/updates/updates-context';
import { usePreferences } from '@/vault/preferences';

/** The Update button with its progress and any problem. Used by the banner and by Settings. */
export function UpdateAction() {
  const theme = useTheme();
  const { progress, installFailed, install } = useUpdates();
  const label = progress == null ? 'Update' : `Downloading ${Math.round(progress * 100)}%`;

  return (
    <>
      <PrimaryButton label={label} disabled={progress != null} onPress={() => void install()} />
      {installFailed && (
        <Text accessibilityLiveRegion="polite" style={[styles.text, { color: theme.danger }]}>
          The update could not be downloaded or opened. Check your connection and try again.
        </Text>
      )}
    </>
  );
}

/** At the top of the vault: asks once whether to look for new versions, and later says when there is one. */
export function UpdateBanner() {
  const theme = useTheme();
  const { preferences, change } = usePreferences();
  const { update, progress } = useUpdates();

  if (!UPDATES_SUPPORTED) return null;

  if (update != null && preferences.dismissedBuild !== update.build) {
    return (
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.accentText }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Version {update.version} is available
        </Text>
        <Text style={[styles.text, { color: theme.textSecondary }]}>
          Your passwords stay where they are. Android asks you to confirm.
        </Text>
        <UpdateAction />
        {progress == null && (
          <SecondaryButton
            label="Later"
            color={theme.accentText}
            onPress={() => change({ dismissedBuild: update.build })}
          />
        )}
      </View>
    );
  }

  if (preferences.updateChecks == null) {
    return (
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Hear about new versions?
        </Text>
        <Text style={[styles.text, { color: theme.textSecondary }]}>
          LocalVault can ask GitHub once a day. GitHub sees your internet address, but nothing from your vault.
        </Text>
        <PrimaryButton label="Turn on" onPress={() => change({ updateChecks: true })} />
        <SecondaryButton label="No thanks" color={theme.accentText} onPress={() => change({ updateChecks: false })} />
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.card, padding: 14, gap: 10 },
  title: { fontSize: 16, fontWeight: '600' },
  text: { fontSize: 14, lineHeight: 20 },
});
