import { getTileIndex, TILE_COLORS, tidyExtras } from './entry';

describe('tidyExtras', () => {
  it('trims the name of a password and leaves the password exactly as typed', () => {
    expect(tidyExtras([{ name: ' Profile password ', value: ' a b ', secret: true }])).toEqual([
      { name: 'Profile password', value: ' a b ', secret: true },
    ]);
  });

  it('trims a detail, so no stray space is copied with a number', () => {
    expect(tidyExtras([{ name: 'Customer ID', value: ' 0012 ', secret: false }])).toEqual([
      { name: 'Customer ID', value: '0012', secret: false },
    ]);
  });

  it('drops ones without a value', () => {
    expect(tidyExtras([{ name: 'PIN', value: '', secret: true }])).toEqual([]);
  });

  it('names unnamed ones by what they are', () => {
    expect(
      tidyExtras([
        { name: '  ', value: 'x', secret: true },
        { name: '', value: 'y', secret: false },
      ]).map((extra) => extra.name),
    ).toEqual(['Other password', 'Other detail']);
  });
});

describe('getTileIndex', () => {
  it('keeps the colour that was chosen', () => {
    expect(TILE_COLORS.map((color) => getTileIndex({ color, title: 'Gmail' }))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('keeps a colour that was chosen before version 0.7', () => {
    expect(getTileIndex({ color: '#B5341F', title: 'Gmail' })).toBe(0);
    expect(getTileIndex({ color: '#9A5B0C', title: 'Gmail' })).toBe(5);
  });

  it('spreads entries that had the old default colour, and gives one name the same colour every time', () => {
    const old = (title: string) => getTileIndex({ color: '#1F6FBF', title });
    const indexes = ['Gmail', 'Netflix', 'Amazon', 'GitHub', 'Slack', 'City Bank'].map(old);
    expect(new Set(indexes).size).toBeGreaterThan(2);
    expect(old(' GMAIL ')).toBe(old('Gmail'));
  });

  it('still finds a colour for one it does not know, such as from an edited backup', () => {
    expect(TILE_COLORS[getTileIndex({ color: 'blue', title: '' })]).toBeDefined();
  });
});
