import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title: string;
  /** Buttons beside the title. */
  actions?: ReactNode;
  children: ReactNode;
  /** A short message that floats above the tab bar. */
  notice?: string;
};

/** One of the four main screens: a large title and themed content that ends above the tab bar. */
export function TabScreen({ title, actions, children, notice = '' }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const barSpace = TAB_BAR_SPACE + insets.bottom;

  return (
    <View style={[styles.fill, { backgroundColor: theme.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.lg, paddingBottom: barSpace + Spacing.lg }]}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[
              styles.title,
              theme.heading,
              { fontSize: theme.titleSize, lineHeight: theme.titleSize * 1.18 },
            ]}>
            {title}
          </Text>
          {actions}
        </View>
        {children}
      </ScrollView>
      <View pointerEvents="none" style={[styles.noticeArea, { bottom: barSpace }]}>
        <Text
          accessibilityLiveRegion="polite"
          style={
            notice === ''
              ? undefined
              : [styles.notice, { backgroundColor: theme.primary, color: theme.onPrimary, borderRadius: theme.radius.field }]
          }>
          {notice}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: Spacing.lg, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: Spacing.xs },
  title: { flex: 1, letterSpacing: -0.8 },
  noticeArea: { position: 'absolute', left: Spacing.lg, right: Spacing.lg, alignItems: 'center' },
  notice: { overflow: 'hidden', paddingHorizontal: 18, paddingVertical: 12, fontSize: 15, fontWeight: '600', textAlign: 'center' },
});
