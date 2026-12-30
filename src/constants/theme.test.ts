import { TILE_COLORS } from '@/vault/entry';

import { THEMES, type Theme } from './theme';

function getLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const part = parseInt(hex.slice(start, start + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrast(a: string, b: string): number {
  const [low, high] = [getLuminance(a), getLuminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

const looks = Object.entries(THEMES).flatMap(([name, { light, dark }]): [string, Theme][] => [
  [`${name} light`, light],
  [`${name} dark`, dark],
]);

describe.each(looks)('%s', (_, theme) => {
  it('has text that can be read on everything it stands on', () => {
    const pairs: [string, string, string][] = [
      ...[theme.background, theme.card].flatMap((ground): [string, string, string][] => [
        ['text', theme.text, ground],
        ['textSecondary', theme.textSecondary, ground],
        ['accentText', theme.accentText, ground],
        ['danger', theme.danger, ground],
        ['success', theme.success, ground],
      ]),
      ['onPrimary', theme.onPrimary, theme.primary],
      ['tab', theme.tabBar.text, theme.tabBar.background],
      ['selected tab', theme.tabBar.onSelected, theme.tabBar.selected],
      ...[...theme.tiles, ...theme.squares, ...theme.cards, ...theme.headers, theme.good, theme.attention].flatMap(
        (block): [string, string, string][] => [
          ['block text', block.text, block.background],
          ['block detail', block.detail, block.background],
        ],
      ),
    ];
    const unreadable = pairs.filter(([, text, ground]) => getContrast(text, ground) < 4.5);
    expect(unreadable).toEqual([]);
  });

  it('has a look for every colour an entry can have', () => {
    for (const blocks of [theme.tiles, theme.squares, theme.cards, theme.headers]) expect(blocks).toHaveLength(TILE_COLORS.length);
  });
});
