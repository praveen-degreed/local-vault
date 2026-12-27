import { router } from 'expo-router';
import { Alert, StyleSheet, Text } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { PlainScreen } from '@/components/plain-screen';
import { useTheme } from '@/hooks/use-theme';
import { useVault } from '@/vault/session';

export default function ForgotScreen() {
  const theme = useTheme();
  const vault = useVault();

  function confirmErase() {
    Alert.alert(
      'Erase this vault?',
      'Every password saved in LocalVault on this phone will be deleted. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        // On success the app returns to the welcome screen by itself.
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
    <PlainScreen
      onBack={() => router.back()}
      footer={
        <>
          <PrimaryButton label="Use my recovery code" onPress={() => router.push('/recover')} />
          <SecondaryButton label="Erase this vault" color={theme.danger} onPress={confirmErase} />
        </>
      }>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        The master password cannot be reset
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        It was never stored anywhere, so it cannot be looked up or emailed to you. Try the passwords you might
        have used. After five wrong tries the vault makes you wait between tries.
      </Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        Your recovery code, the one you wrote down when you created the vault, opens it and lets you choose a
        new master password. Without the code, the only way forward is to erase this vault and start again. A
        backup file will not help, because it needs the same master password.
      </Text>
    </PlainScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
});
