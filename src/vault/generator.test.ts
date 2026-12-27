import { DEFAULT_GENERATOR, generatePassword } from './generator';

jest.mock('@/crypto/random', () => ({
  randomBytes: (length: number) => new Uint8Array(jest.requireActual('node:crypto').randomBytes(length)),
}));

const only = (set: 'upper' | 'lower' | 'digits' | 'symbols', length = 20) => ({
  length,
  upper: false,
  lower: false,
  digits: false,
  symbols: false,
  [set]: true,
});

describe('generatePassword', () => {
  it('makes a password of the asked length', () => {
    expect(generatePassword({ ...DEFAULT_GENERATOR, length: 24 })).toHaveLength(24);
  });

  it('keeps the length between 8 and 40', () => {
    expect(generatePassword({ ...DEFAULT_GENERATOR, length: 3 })).toHaveLength(8);
    expect(generatePassword({ ...DEFAULT_GENERATOR, length: 500 })).toHaveLength(40);
  });

  it('includes every chosen kind of character, every time', () => {
    for (let i = 0; i < 200; i++) {
      const password = generatePassword({ ...DEFAULT_GENERATOR, length: 8 });

      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/[0-9]/);
      expect(password).toMatch(/[^A-Za-z0-9]/);
    }
  });

  it.each([
    ['upper', /^[A-Z]+$/],
    ['lower', /^[a-z]+$/],
    ['digits', /^[0-9]+$/],
    ['symbols', /^[^A-Za-z0-9]+$/],
  ] as const)('uses only %s characters when only that kind is chosen', (set, pattern) => {
    expect(generatePassword(only(set))).toMatch(pattern);
  });

  it('never uses look-alike characters', () => {
    const many = Array.from({ length: 200 }, () => generatePassword(DEFAULT_GENERATOR)).join('');

    expect(many).not.toMatch(/[0O1lI]/);
  });

  it('falls back to lower-case letters when every kind is turned off', () => {
    const none = { length: 12, upper: false, lower: false, digits: false, symbols: false };

    expect(generatePassword(none)).toMatch(/^[a-z]{12}$/);
  });

  it('gives a different password each time', () => {
    const made = new Set(Array.from({ length: 100 }, () => generatePassword(DEFAULT_GENERATOR)));

    expect(made.size).toBe(100);
  });

  it('uses every character of a set about equally often', () => {
    const counts = new Map<string, number>();
    for (let i = 0; i < 400; i++) {
      for (const char of generatePassword(only('digits', 40))) counts.set(char, (counts.get(char) ?? 0) + 1);
    }

    // 16,000 digits over 8 possible values: 2,000 each on average.
    expect(counts.size).toBe(8);
    for (const count of counts.values()) expect(count).toBeGreaterThan(1700);
    for (const count of counts.values()) expect(count).toBeLessThan(2300);
  });
});
