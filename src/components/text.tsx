import type { ReactNode } from 'react';
import { Text as NativeText, StyleSheet, type TextProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/** Text in the font and colour of the theme. A style can change either. */
export function Text({ style, ...props }: TextProps) {
  const theme = useTheme();

  return <NativeText {...props} style={[{ color: theme.text, fontFamily: theme.font }, style]} />;
}

/** The name of a screen, or of the step it is on. */
export function Title({ children }: { children: ReactNode }) {
  const theme = useTheme();

  return (
    <Text accessibilityRole="header" style={[styles.title, { fontWeight: theme.titleWeight }]}>
      {children}
    </Text>
  );
}

/** A paragraph that explains something. */
export function Body({ children }: { children: ReactNode }) {
  const theme = useTheme();

  return <Text style={[styles.body, { color: theme.textSecondary }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: { fontSize: 30, lineHeight: 35, letterSpacing: -0.4 },
  body: { fontSize: 16, lineHeight: 23 },
});
