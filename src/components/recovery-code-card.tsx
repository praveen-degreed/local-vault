import { StyleSheet } from 'react-native';

import { Card } from '@/components/card';
import { Text } from '@/components/text';
import { TickRow } from '@/components/tick-row';
import { Mono } from '@/constants/theme';

type Props = { code: string; saved: boolean; onSavedChange: (saved: boolean) => void };

/** Shows a recovery code in groups of four, with the "I have written it down" tick box. */
export function RecoveryCodeCard({ code, saved, onSavedChange }: Props) {
  return (
    <>
      <Card spokenLabel={`Recovery code: ${code.split('').join(' ')}`} style={styles.code}>
        {code.split('-').map((group, index) => (
          <Text key={index} style={styles.group}>
            {group}
          </Text>
        ))}
      </Card>
      <TickRow label="I have written the code down." checked={saved} onChange={onSavedChange} />
    </>
  );
}

const styles = StyleSheet.create({
  code: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 22, rowGap: 12, paddingVertical: 20 },
  group: { fontFamily: Mono, fontSize: 22, letterSpacing: 2, width: '40%', textAlign: 'center' },
});
