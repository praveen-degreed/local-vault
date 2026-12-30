import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { Text } from '@/components/text';
import { Mono, type Block } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCardNumber, maskCardNumber, type BankCardInput } from '@/vault/bank-card';
import { getTileIndex } from '@/vault/entry';

/** A card has a fixed shape, so very large text may grow only a little on it. */
const MAX_SCALE = 1.2;

type Props = { card: BankCardInput; onPress?: () => void };

/** What a screen reader says instead of reading out the drawing. */
const describe = ({ name, kind, number }: BankCardInput) =>
  [name || 'New card', kind === 'Other' ? 'card' : `${kind} card`, number && `ending in ${number.slice(-4)}`]
    .filter(Boolean)
    .join(', ');

function useCardBlock({ name, color }: BankCardInput): Block {
  return useTheme().cards[getTileIndex({ title: name, color })];
}

function Surface({ card, onPress, small, children }: Props & { small?: boolean; children: ReactNode }) {
  const theme = useTheme();
  const block = useCardBlock(card);

  return (
    <Pressable
      accessible
      accessibilityRole={onPress && 'button'}
      accessibilityLabel={describe(card)}
      disabled={onPress == null}
      onPress={onPress}
      style={({ pressed }) => [
        styles.surface,
        small ? styles.small : styles.full,
        { backgroundColor: block.background, borderRadius: theme.radius.card },
        pressed && styles.pressed,
      ]}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 340 214" preserveAspectRatio="xMaxYMin slice">
        {theme.cardFinish === 'gradient' && (
          <>
            <Defs>
              <LinearGradient id="shade" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#000000" stopOpacity={0} />
                <Stop offset="1" stopColor="#000000" stopOpacity={0.35} />
              </LinearGradient>
            </Defs>
            <Rect width={340} height={214} fill="url(#shade)" />
          </>
        )}
        {theme.radius.card === 0 ? (
          <Path d="M250 -150L400 0L250 150L100 0z" fill={block.shade} opacity={0.7} />
        ) : (
          <Circle cx={290} cy={24} r={120} fill={block.shade} opacity={0.7} />
        )}
      </Svg>
      {children}
    </Pressable>
  );
}

/** The gold contacts of a bank card. */
function GoldChip() {
  const { radius } = useTheme();

  return (
    <Svg width={44} height={32} viewBox="0 0 44 32">
      <Rect width={44} height={32} rx={Math.min(6, radius.card)} fill="#E3C27A" />
      <Path d="M15 0v32M29 0v32M0 11h15M0 21h15M29 11h15M29 21h15" stroke="rgba(0,0,0,0.35)" />
    </Svg>
  );
}

/** A bank card, drawn like the real one. The number stays hidden except for its end. */
export function BankCardFace({ card, onPress }: Props) {
  const theme = useTheme();
  const { text } = useCardBlock(card);
  // The groups of the real number, so a card with 15 digits looks like itself.
  const hidden = card.number === '' ? '•••• •••• •••• ••••' : formatCardNumber(card.number).slice(0, -4).replace(/\d/g, '•');
  const end = card.number.slice(-4);

  const detail = (label: string, value: string) => (
    <View style={styles.shrink}>
      <Text maxFontSizeMultiplier={MAX_SCALE} style={[styles.label, { color: text }]}>
        {label}
      </Text>
      <Text maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={[styles.value, { color: text }]}>
        {value || '–'}
      </Text>
    </View>
  );

  return (
    <Surface card={card} onPress={onPress}>
      <View style={[styles.row, styles.middle]}>
        <Text
          maxFontSizeMultiplier={MAX_SCALE}
          numberOfLines={1}
          style={[styles.name, styles.shrink, theme.heading, { color: text }]}>
          {card.name || 'Card name'}
        </Text>
        {card.kind !== 'Other' && (
          <Text maxFontSizeMultiplier={MAX_SCALE} style={[styles.kind, { color: text }]}>
            {card.kind}
          </Text>
        )}
      </View>
      <GoldChip />
      <Text
        maxFontSizeMultiplier={1}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.number, { color: text }]}>
        {hidden}
        {end}
      </Text>
      <View style={styles.row}>
        {detail('NAME', card.holder)}
        {detail('EXPIRES', card.expiry)}
      </View>
    </Surface>
  );
}

/** The same card small, for a row of them. */
export function SmallBankCard({ card, onPress }: Props) {
  const theme = useTheme();
  const { text } = useCardBlock(card);

  return (
    <Surface small card={card} onPress={onPress}>
      <Text maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={[styles.smallName, theme.heading, { color: text }]}>
        {card.name}
      </Text>
      <Text maxFontSizeMultiplier={MAX_SCALE} style={[styles.smallNumber, { color: text }]}>
        {maskCardNumber(card.number)}
      </Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  surface: { overflow: 'hidden', justifyContent: 'space-between' },
  // The shape of a real card, 85.6 by 54 mm.
  full: { aspectRatio: 1.586, padding: 22 },
  small: { width: 168, height: 106, padding: 16 },
  pressed: { opacity: 0.85 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 },
  middle: { alignItems: 'center' },
  shrink: { flexShrink: 1 },
  name: { fontSize: 22 },
  kind: { fontSize: 14 },
  number: { fontFamily: Mono, fontSize: 22, fontWeight: '700' },
  label: { fontSize: 11 },
  value: { fontSize: 16, fontWeight: '500' },
  smallName: { fontSize: 17 },
  smallNumber: { fontFamily: Mono, fontSize: 15, fontWeight: '700' },
});
