import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  children: ReactNode;
  /** Shows a back arrow when given. */
  onBack?: () => void;
  /** Pinned to the bottom of the screen, above the keyboard. */
  footer?: ReactNode;
};

/** A themed screen with padding, an optional back arrow and a pinned footer for the main buttons. */
export function PlainScreen({ children, onBack, footer }: Props) {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {onBack && (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={styles.back}>
              <Icon name="back" color={theme.accentText} />
            </Pressable>
          )}
          {children}
        </ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: Spacing.xl, gap: 14 },
  back: { width: 44, height: 44, justifyContent: 'center' },
  footer: { padding: Spacing.xl, paddingTop: Spacing.sm, gap: Spacing.md },
});
