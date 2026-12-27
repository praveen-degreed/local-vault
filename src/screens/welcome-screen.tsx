import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { Icon } from '@/components/icon';
import { Brand, Colors, Spacing } from '@/constants/theme';
import { useIsDark } from '@/hooks/use-theme';

export function WelcomeScreen() {
  const dark = useIsDark();
  const end = dark ? Colors.dark.background : '#075A70';

  return (
    <LinearGradient colors={[Brand.gradientStart, Brand.gradientEnd, end]} style={styles.fill}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.content}>
        <View style={styles.badge}>
          <Icon name="shield" color={Brand.onBrand} size={32} />
        </View>
        <Text accessibilityRole="header" style={styles.headline}>
          Your keys.{'\n'}Your phone.{'\n'}Nobody else.
        </Text>
        <Text style={styles.lead}>
          LocalVault keeps every password on this device. No account needed, and a cloud backup only if you
          choose one.
        </Text>
        <View style={styles.actions}>
          <PrimaryButton label="Create my vault" onPress={() => router.push('/setup')} />
          <SecondaryButton label="Restore from Google Drive" onPress={() => {}} />
          <SecondaryButton label="Restore from a backup file" onPress={() => router.push('/restore')} />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flex: 1, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: 'rgba(7,18,24,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 48,
  },
  headline: { color: Brand.onBrand, fontSize: 40, lineHeight: 48, fontWeight: '600', marginTop: 24 },
  lead: { color: Brand.onBrandSoft, fontSize: 16, lineHeight: 23, marginTop: 14 },
  actions: { marginTop: 'auto', gap: Spacing.md },
});
