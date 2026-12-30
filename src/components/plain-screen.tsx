import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/buttons';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  children: ReactNode;
  /** Shows a back arrow when given. */
  onBack?: () => void;
  /** Fills the width above everything else. */
  top?: ReactNode;
  /** Pinned to the bottom of the screen, above the keyboard. */
  footer?: ReactNode;
};

/** A themed screen with padding, an optional back arrow and a pinned footer for the main buttons. */
export function PlainScreen({ children, onBack, top, footer }: Props) {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <ScrollView keyboardShouldPersistTaps="handled">
          {top}
          <View style={styles.content}>
            {onBack && <IconButton icon="back" label="Back" onPress={onBack} />}
            {children}
          </View>
        </ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: Spacing.xl, gap: 14 },
  footer: { padding: Spacing.xl, paddingTop: Spacing.sm, gap: Spacing.md },
});
