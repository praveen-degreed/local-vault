import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Mono, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = { code: string; saved: boolean; onSavedChange: (saved: boolean) => void };

/** Shows a recovery code in groups of four, with the "I have written it down" tick box. */
export function RecoveryCodeCard({ code, saved, onSavedChange }: Props) {
  const theme = useTheme();

  return (
    <>
      <View
        accessible
        accessibilityLabel={`Recovery code: ${code.split('').join(' ')}`}
        style={[styles.codeBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {code.split('-').map((group, index) => (
          <Text key={index} style={[styles.codeGroup, { color: theme.text }]}>
            {group}
          </Text>
        ))}
      </View>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: saved }}
        onPress={() => onSavedChange(!saved)}
        style={[styles.tickRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View
          style={[
            styles.tick,
            { borderColor: theme.accentText, backgroundColor: saved ? theme.accentText : 'transparent' },
          ]}>
          {saved && <Icon name="check" color={theme.background} size={18} />}
        </View>
        <Text style={[styles.tickLabel, { color: theme.text }]}>I have written the code down.</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  codeBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 22,
    rowGap: 12,
    padding: 18,
    borderWidth: 1,
    borderRadius: Radius.card,
  },
  codeGroup: { fontFamily: Mono, fontSize: 22, letterSpacing: 2, width: '40%', textAlign: 'center' },
  tickRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1, borderRadius: Radius.card },
  tick: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tickLabel: { flex: 1, fontSize: 15, lineHeight: 21 },
});
