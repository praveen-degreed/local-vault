import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const HEIGHT = 68;
const GAP = 10;

/** How much of the bottom of a screen the bar covers, without the phone's own bar. */
export const TAB_BAR_SPACE = HEIGHT + GAP * 2;

const ICONS: Record<string, IconName> = { vault: 'lock', create: 'key', safety: 'shield', settings: 'settings' };

/** The four main screens, on a bar that floats over the content. */
export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          bottom: insets.bottom + GAP,
          backgroundColor: theme.tabBar.background,
          borderColor: theme.tabBar.border,
          borderRadius: theme.radius.tabBar,
        },
      ]}>
      {state.routes.map((route, index) => {
        const selected = index === state.index;
        const color = selected ? theme.tabBar.onSelected : theme.tabBar.text;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => navigateToTab(route.key)}
            style={[
              styles.tab,
              { borderRadius: Math.max(0, theme.radius.tabBar - 5) },
              selected && { backgroundColor: theme.tabBar.selected },
            ]}>
            <Icon name={ICONS[route.name] ?? 'lock'} color={color} />
            <Text maxFontSizeMultiplier={1.2} style={[styles.label, { color }]}>
              {descriptors[route.key].options.title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    height: HEIGHT,
    padding: 4,
    borderWidth: 1,
    flexDirection: 'row',
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 12, fontWeight: '600' },
});
