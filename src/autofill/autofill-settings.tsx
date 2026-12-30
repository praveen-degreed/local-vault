import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Autofill } from './native';

const readStates = () => ({
  service: Autofill?.getServiceState() ?? 'unsupported',
  chrome: Autofill?.getChromeState() ?? 'missing',
});

/** The "Autofill" part of Settings. Android and Chrome each have their own switch, and only the person can flip them. */
export function AutofillSettings() {
  const theme = useTheme();
  const [states, setStates] = useState(readStates);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    // Both switches are outside the app, so look again each time the person comes back.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setStates(readStates());
    });
    return () => subscription.remove();
  }, []);

  if (Autofill == null || states.service === 'unsupported') return null;
  const { service, chrome } = states;

  async function open(task: () => Promise<unknown>) {
    setNotice('');
    try {
      await task();
    } catch {
      setNotice("That screen could not be opened. Look for “Autofill” in the phone's settings.");
    }
  }

  const row = (label: string, hint: string, onPress?: () => void) => (
    <Pressable
      accessibilityRole={onPress && 'button'}
      accessibilityLabel={`${label}. ${hint}`}
      disabled={onPress == null}
      onPress={onPress}
      style={styles.row}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <Text style={[styles.hint, { color: theme.textSecondary }]}>{hint}</Text>
    </Pressable>
  );

  return (
    <>
      <Text accessibilityRole="header" style={[styles.heading, { color: theme.textSecondary }]}>
        Autofill
      </Text>
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {service === 'on'
          ? row('Fill in logins', "On. Tap a login box in another app, then “Fill in with LocalVault”. Turn it off in the phone's settings.")
          : row('Fill in logins', 'Off. Tap to choose LocalVault as the autofill service of this phone.', () => void open(() => Autofill!.openServiceSettings()))}
        {service === 'on' && chrome !== 'missing' && (
          <View style={[styles.divider, { borderTopColor: theme.border }]}>
            {row(
              'Fill in logins in Chrome',
              chrome === 'on'
                ? 'On.'
                : 'Off. Tap to open Chrome, then choose “Autofill using another service” and restart Chrome.',
              () => void open(() => Autofill!.openChromeSettings()),
            )}
          </View>
        )}
      </View>
      {notice !== '' && (
        <Text accessibilityLiveRegion="polite" style={[styles.hint, { color: theme.danger }]}>
          {notice}
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 13, fontWeight: '600', marginTop: 6 },
  card: { borderWidth: 1, borderRadius: Radius.card, paddingHorizontal: 14 },
  row: { minHeight: 56, justifyContent: 'center', paddingVertical: 8 },
  divider: { borderTopWidth: 1 },
  label: { fontSize: 16 },
  hint: { fontSize: 13, lineHeight: 18, marginTop: 2 },
});
