import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, Spacing } from '@/constants/theme';
import { useIsDark, useTheme } from '@/hooks/use-theme';

/** A screen with the brand gradient header on top and themed content below. */
export function HeroScreen({ hero, children }: { hero: ReactNode; children: ReactNode }) {
  const theme = useTheme();
  const dark = useIsDark();
  const insets = useSafeAreaInsets();
  const colors = dark
    ? ([Brand.gradientStart, Brand.gradientEnd, theme.background] as const)
    : ([Brand.gradientStart, Brand.gradientEnd] as const);

  return (
    <View style={[styles.fill, { backgroundColor: theme.background }]}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.grow}>
        <LinearGradient
          colors={colors}
          style={[styles.hero, { paddingTop: insets.top + Spacing.xl }, !dark && styles.heroRounded]}>
          {hero}
        </LinearGradient>
        <View style={styles.body}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  hero: { paddingHorizontal: Spacing.xl, paddingBottom: 30 },
  heroRounded: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  body: { flex: 1, padding: Spacing.lg, gap: Spacing.md },
});
