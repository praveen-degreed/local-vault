import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { Autofill } from '@/autofill/native';
import { Card, Divider, LinkRow } from '@/components/card';
import { ErrorText } from '@/components/fields';
import { PlainScreen } from '@/components/plain-screen';
import { Title } from '@/components/text';

const readStates = () => ({
  service: Autofill?.getServiceState() ?? 'unsupported',
  chrome: Autofill?.getChromeState() ?? 'missing',
});

/** Android and Chrome each have their own switch, and only the person can flip them. */
export default function AutofillScreen() {
  const [{ service, chrome }, setStates] = useState(readStates);
  const [error, setError] = useState('');

  useEffect(() => {
    // Both switches are outside the app, so look again each time the person comes back.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setStates(readStates());
    });
    return () => subscription.remove();
  }, []);

  async function open(task?: () => Promise<unknown>) {
    setError('');
    try {
      await task?.();
    } catch {
      setError("That screen could not be opened. Look for “Autofill” in the phone's settings.");
    }
  }

  return (
    <PlainScreen onBack={() => router.back()}>
      <Title>Autofill</Title>
      <Card>
        {service === 'on' ? (
          <LinkRow
            label="Fill in logins"
            hint="On. Tap a login box in another app, then “Fill in with LocalVault”. Turn it off in the phone's settings."
          />
        ) : (
          <LinkRow
            label="Fill in logins"
            hint="Off. Tap to choose LocalVault as the autofill service of this phone."
            opens
            onPress={() => void open(Autofill?.openServiceSettings)}
          />
        )}
        {service === 'on' && chrome !== 'missing' && (
          <>
            <Divider />
            <LinkRow
              label="Fill in logins in Chrome"
              hint={
                chrome === 'on'
                  ? 'On.'
                  : 'Off. Tap to open Chrome, then choose “Autofill using another service” and restart Chrome.'
              }
              opens
              onPress={() => void open(Autofill?.openChromeSettings)}
            />
          </>
        )}
      </Card>
      <ErrorText message={error} />
    </PlainScreen>
  );
}
