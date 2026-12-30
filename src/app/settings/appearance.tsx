import { router } from 'expo-router';

import { Card, ChoiceRow, Divider } from '@/components/card';
import { PlainScreen } from '@/components/plain-screen';
import { Title } from '@/components/text';
import { ThemePicker } from '@/components/theme-picker';
import { usePreferences } from '@/vault/preferences';

const APPEARANCES = [
  { value: 'phone', label: 'Same as phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

const VIEWS = [
  { value: 'tiles', label: 'Tiles' },
  { value: 'list', label: 'List' },
] as const;

export default function AppearanceScreen() {
  const { preferences, change } = usePreferences();

  return (
    <PlainScreen onBack={() => router.back()}>
      <Title>Appearance</Title>
      <ThemePicker value={preferences.theme} onChange={(theme) => change({ theme })} />
      <Card>
        <ChoiceRow
          label="Light or dark"
          choices={APPEARANCES}
          value={preferences.appearance}
          onChange={(appearance) => change({ appearance })}
        />
        <Divider />
        <ChoiceRow
          label="Show the vault as"
          hint="Tiles are easy to spot. A list fits more on the screen."
          choices={VIEWS}
          value={preferences.vaultView}
          onChange={(vaultView) => change({ vaultView })}
        />
      </Card>
    </PlainScreen>
  );
}
