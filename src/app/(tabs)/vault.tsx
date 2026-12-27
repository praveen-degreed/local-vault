import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/buttons';
import { HeroScreen } from '@/components/screen';
import { Brand } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function VaultScreen() {
  const theme = useTheme();

  return (
    <HeroScreen
      hero={
        <View>
          <Text style={styles.heroLabel}>Safety score</Text>
          <Text style={styles.heroValue}>0 passwords</Text>
          <Text style={styles.heroLabel}>Nothing to fix</Text>
        </View>
      }>
      <View style={styles.empty}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Your vault is empty
        </Text>
        <Text style={[styles.lead, { color: theme.textSecondary }]}>
          Add the password you use most. It takes about 20 seconds.
        </Text>
        <View style={styles.action}>
          <PrimaryButton label="Add your first password" onPress={() => {}} />
        </View>
      </View>
    </HeroScreen>
  );
}

const styles = StyleSheet.create({
  heroLabel: { color: Brand.onBrandSoft, fontSize: 13 },
  heroValue: { color: Brand.onBrand, fontSize: 26, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 12, gap: 12 },
  title: { fontSize: 22, fontWeight: '600' },
  lead: { fontSize: 15, textAlign: 'center' },
  action: { alignSelf: 'stretch' },
});
