import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Mono } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { BankAccount } from '@/vault/bank-account';
import { maskCardNumber } from '@/vault/bank-card';
import { getTileIndex } from '@/vault/entry';

/** The small tile has a fixed size, so very large text may grow only a little on it. */
const MAX_SCALE = 1.2;

type Props = {
  account: BankAccount;
  onPress: () => void;
  /** Adds a Share button. */
  onShare?: () => void;
  /** As large as a small bank card, for a row of them. */
  small?: boolean;
};

/** A bank account. The number stays hidden except for its end. */
export function AccountTile({ account, onPress, onShare, small = false }: Props) {
  const theme = useTheme();
  const { bank, holder, number, color } = account;
  const block = theme.cards[getTileIndex({ title: bank, color })];
  const maxFontSizeMultiplier = small ? MAX_SCALE : undefined;

  return (
    <View style={[styles.tile, small && styles.small, { backgroundColor: block.background, borderRadius: theme.radius.card }]}>
      <Pressable
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${bank}, bank account of ${holder}, ending in ${number.slice(-4)}`}
        onPress={onPress}
        style={({ pressed }) => [styles.open, small && styles.openSmall, pressed && styles.pressed]}>
        <View style={styles.title}>
          <Icon name="bank" color={block.text} size={small ? 20 : 26} />
          <Text
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            numberOfLines={1}
            style={[styles.bank, small && styles.bankSmall, theme.heading, { color: block.text }]}>
            {bank}
          </Text>
        </View>
        {!small && <Text style={[styles.holder, { color: block.detail }]}>{holder}</Text>}
        <Text maxFontSizeMultiplier={maxFontSizeMultiplier} style={[styles.number, { color: block.text }]}>
          {maskCardNumber(number)}
        </Text>
      </Pressable>
      {onShare && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Share ${bank} account`}
          onPress={onShare}
          style={({ pressed }) => [
            styles.share,
            { backgroundColor: block.shade, borderRadius: theme.radius.button },
            pressed && styles.pressed,
          ]}>
          <Icon name="share" color={block.text} size={20} />
          <Text style={[styles.shareText, { color: block.text }]}>Share</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { overflow: 'hidden' },
  small: { width: 168, height: 106 },
  open: { padding: 20, gap: 4 },
  openSmall: { flex: 1, padding: 16, justifyContent: 'space-between' },
  pressed: { opacity: 0.75 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bank: { flexShrink: 1, fontSize: 22 },
  bankSmall: { fontSize: 17 },
  holder: { fontSize: 15 },
  number: { fontFamily: Mono, fontSize: 15, fontWeight: '700' },
  share: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    marginHorizontal: 14,
    marginBottom: 14,
  },
  shareText: { fontSize: 16, fontWeight: '700' },
});
