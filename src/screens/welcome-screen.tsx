import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { KeyholeArt } from '@/components/keyhole-art';
import { PlainScreen } from '@/components/plain-screen';
import { Body, Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';

export function WelcomeScreen() {
  const theme = useTheme();

  return (
    <PlainScreen
      top={<KeyholeArt />}
      footer={
        <>
          <PrimaryButton label="Create my vault" onPress={() => router.push('/setup')} />
          <SecondaryButton label="Restore a backup (file or Google Drive)" onPress={() => router.push('/restore')} />
        </>
      }>
      <Text accessibilityRole="header" style={[styles.headline, { fontWeight: theme.titleWeight }]}>
        Your keys.{'\n'}Your phone.{'\n'}Nobody else.
      </Text>
      <Body>
        LocalVault keeps every password on this device. No account needed, and a cloud backup only if you choose one.
      </Body>
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  headline: { fontSize: 40, lineHeight: 44, letterSpacing: -0.8 },
});
