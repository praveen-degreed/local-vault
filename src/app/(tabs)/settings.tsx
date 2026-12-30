import * as Application from 'expo-application';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { AutofillSettings } from '@/autofill/autofill-settings';
import { Chip } from '@/components/chip';
import { HeroScreen } from '@/components/screen';
import { UpdateAction } from '@/components/update-banner';
import { Brand, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { UPDATES_SUPPORTED, useUpdates, type CheckState } from '@/updates/updates-context';
import { AUTO_LOCK_CHOICES, CLIPBOARD_CHOICES, usePreferences } from '@/vault/preferences';
import { useEntries } from '@/vault/entries-context';
import { useVault } from '@/vault/session';

const CHECK_NOTES: Record<CheckState, string> = {
  idle: '',
  checking: 'Checking…',
  current: 'You have the newest version.',
  failed: 'GitHub could not be reached. Try again later.',
};

export default function SettingsScreen() {
  const theme = useTheme();
  const vault = useVault();
  const { preferences, change } = usePreferences();
  const { downloadMissingIcons, clearIcons } = useEntries();
  const { update, checkState, check } = useUpdates();
  const [notice, setNotice] = useState('');

  async function toggleBiometrics(on: boolean) {
    setNotice('');
    try {
      await vault.setBiometrics(on);
    } catch {
      setNotice('Fingerprint was not confirmed, so nothing changed.');
    }
  }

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

  const card = (children: ReactNode) => (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>{children}</View>
  );
  const heading = (text: string) => (
    <Text accessibilityRole="header" style={[styles.heading, { color: theme.textSecondary }]}>
      {text}
    </Text>
  );
  const action = (label: string, onPress: () => void, color = theme.text) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <Text style={[styles.rowLabel, { color }]}>{label}</Text>
    </Pressable>
  );

  return (
    <HeroScreen
      hero={
        <View>
          <Text style={styles.heroLabel}>Settings</Text>
          <Text style={styles.heroValue}>Everything stays on this phone</Text>
        </View>
      }>
      {heading('Unlocking')}
      {card(
        <>
          <View style={styles.row}>
            <View style={styles.grow}>
              <Text style={[styles.rowLabel, { color: theme.text }]}>Fingerprint unlock</Text>
              {!vault.biometricsAvailable && (
                <Text style={[styles.hint, { color: theme.textSecondary }]}>
                  Set up a fingerprint or face in the phone&apos;s settings first.
                </Text>
              )}
            </View>
            <Switch
              accessibilityLabel="Fingerprint unlock"
              disabled={!vault.biometricsAvailable}
              value={vault.biometricsOn}
              onValueChange={toggleBiometrics}
              trackColor={{ true: Brand.gradientEnd, false: theme.border }}
              thumbColor="#FFFFFF"
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="PIN unlock"
            onPress={() => router.push('/pin')}
            style={[styles.row, styles.divider, { borderTopColor: theme.border }]}>
            <View style={styles.grow}>
              <Text style={[styles.rowLabel, { color: theme.text }]}>PIN unlock</Text>
              <Text style={[styles.hint, { color: theme.textSecondary }]}>
                {vault.pinOn ? 'On. Tap to change or remove the PIN.' : 'Off. Tap to set a PIN for this phone.'}
              </Text>
            </View>
          </Pressable>
          <View style={[styles.block, styles.divider, { borderTopColor: theme.border }]}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>Lock after leaving the app</Text>
            <View style={styles.chips}>
              {AUTO_LOCK_CHOICES.map((choice) => (
                <Chip
                  key={choice.seconds}
                  label={choice.label}
                  selected={preferences.autoLockSeconds === choice.seconds}
                  onPress={() => change({ autoLockSeconds: choice.seconds })}
                />
              ))}
            </View>
          </View>
          <View style={[styles.divider, { borderTopColor: theme.border }]}>
            {action('Change master password', () => router.push('/change-password'))}
          </View>
          <View style={[styles.divider, { borderTopColor: theme.border }]}>
            {action('Lock now', () => void vault.lock(), theme.accentText)}
          </View>
        </>,
      )}
      <AutofillSettings />
      {heading('Protection')}
      {card(
        <>
          <View style={styles.block}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>Clear a copied password after</Text>
            <View style={styles.chips}>
              {CLIPBOARD_CHOICES.map((choice) => (
                <Chip
                  key={choice.seconds}
                  label={choice.label}
                  selected={preferences.clipboardSeconds === choice.seconds}
                  onPress={() => change({ clipboardSeconds: choice.seconds })}
                />
              ))}
            </View>
          </View>
          <View style={[styles.row, styles.divider, { borderTopColor: theme.border }]}>
            <View style={styles.grow}>
              <Text style={[styles.rowLabel, { color: theme.text }]}>Block screenshots</Text>
              <Text style={[styles.hint, { color: theme.textSecondary }]}>
                Also hides the app in the recent-apps list.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Block screenshots"
              value={preferences.blockScreenshots}
              onValueChange={(on) => change({ blockScreenshots: on })}
              trackColor={{ true: Brand.gradientEnd, false: theme.border }}
              thumbColor="#FFFFFF"
            />
          </View>
          <View style={[styles.row, styles.divider, { borderTopColor: theme.border }]}>
            <View style={styles.grow}>
              <Text style={[styles.rowLabel, { color: theme.text }]}>Download site icons</Text>
              <Text style={[styles.hint, { color: theme.textSecondary }]}>
                Off: nothing leaves this phone. On: when an entry has no built-in icon, the app asks the website of
                that entry for its icon, once. The website sees that request; nobody else does.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Download site icons"
              value={preferences.siteIcons}
              onValueChange={(on) => {
                change({ siteIcons: on });
                void (on ? downloadMissingIcons() : clearIcons());
              }}
              trackColor={{ true: Brand.gradientEnd, false: theme.border }}
              thumbColor="#FFFFFF"
            />
          </View>
        </>,
      )}
      <Text accessibilityLiveRegion="polite" style={[styles.hint, { color: theme.danger }]}>
        {notice}
      </Text>
      {heading('Backup')}
      {card(
        <>
          <View style={styles.block}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>Backup file</Text>
            <Text style={[styles.hint, { color: preferences.lastBackupAt == null ? theme.danger : theme.textSecondary }]}>
              {preferences.lastBackupAt == null
                ? 'No backup yet. If this phone is lost, so are your passwords.'
                : `Last exported on ${new Date(preferences.lastBackupAt).toLocaleDateString()}.`}
            </Text>
          </View>
          <View style={[styles.divider, { borderTopColor: theme.border }]}>
            {action('Export or restore a backup', () => router.push('/backup'))}
          </View>
        </>,
      )}
      {UPDATES_SUPPORTED && (
        <>
          {heading('Updates')}
          {card(
            <>
              <View style={styles.block}>
                <Text style={[styles.rowLabel, { color: theme.text }]}>
                  LocalVault {Application.nativeApplicationVersion}
                </Text>
                {update != null && (
                  <>
                    <Text style={[styles.hint, { color: theme.textSecondary }]}>
                      Version {update.version} is available.
                    </Text>
                    <UpdateAction />
                  </>
                )}
              </View>
              <View style={[styles.row, styles.divider, { borderTopColor: theme.border }]}>
                <View style={styles.grow}>
                  <Text style={[styles.rowLabel, { color: theme.text }]}>Check once a day</Text>
                  <Text style={[styles.hint, { color: theme.textSecondary }]}>
                    Asks GitHub for a new version. GitHub sees your internet address, but nothing from your vault.
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Check for updates once a day"
                  value={preferences.updateChecks === true}
                  onValueChange={(on) => change({ updateChecks: on })}
                  trackColor={{ true: Brand.gradientEnd, false: theme.border }}
                  thumbColor="#FFFFFF"
                />
              </View>
              <View style={[styles.divider, { borderTopColor: theme.border }]}>
                {action('Check for updates now', () => void check(), theme.accentText)}
                {CHECK_NOTES[checkState] !== '' && (
                  <Text
                    accessibilityLiveRegion="polite"
                    style={[styles.checkNote, { color: checkState === 'failed' ? theme.danger : theme.textSecondary }]}>
                    {CHECK_NOTES[checkState]}
                  </Text>
                )}
              </View>
            </>,
          )}
        </>
      )}
      {heading('Danger')}
      {card(action('Erase this vault', confirmErase, theme.danger))}
    </HeroScreen>
  );
}

const styles = StyleSheet.create({
  heroLabel: { color: Brand.onBrandSoft, fontSize: 13 },
  heroValue: { color: Brand.onBrand, fontSize: 22, fontWeight: '600', marginTop: 2 },
  heading: { fontSize: 13, fontWeight: '600', marginTop: 6 },
  card: { borderWidth: 1, borderRadius: Radius.card, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 10, paddingVertical: 8 },
  block: { paddingVertical: 12, gap: 10 },
  divider: { borderTopWidth: 1 },
  grow: { flex: 1 },
  rowLabel: { fontSize: 16 },
  hint: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  checkNote: { fontSize: 13, lineHeight: 18, paddingBottom: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
