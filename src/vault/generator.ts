import { randomBytes } from '@/crypto/random';

export type GeneratorOptions = { length: number; upper: boolean; lower: boolean; digits: boolean; symbols: boolean };

export const DEFAULT_GENERATOR: GeneratorOptions = { length: 20, upper: true, lower: true, digits: true, symbols: true };
export const MIN_LENGTH = 8;
export const MAX_LENGTH = 40;

/** Look-alike characters (0 O, 1 l I) are left out so a password can be read aloud or typed by hand. */
const SETS = {
  upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  lower: 'abcdefghijkmnopqrstuvwxyz',
  digits: '23456789',
  symbols: '!@#$%^&*-_=+?',
} as const;

/** A uniformly random whole number from 0 up to, not including, `limit` (at most 256). */
function randomBelow(limit: number): number {
  const ceiling = 256 - (256 % limit);
  for (;;) {
    for (const byte of randomBytes(16)) {
      if (byte < ceiling) return byte % limit;
    }
  }
}

function pick(characters: string): string {
  return characters[randomBelow(characters.length)];
}

/**
 * A random password with at least one character from every chosen set.
 * Turning every set off behaves as if lower-case letters were on.
 */
export function generatePassword(options: GeneratorOptions): string {
  const chosen = (['upper', 'lower', 'digits', 'symbols'] as const).filter((name) => options[name]);
  const sets = (chosen.length > 0 ? chosen : (['lower'] as const)).map((name) => SETS[name]);
  const length = Math.min(Math.max(Math.round(options.length), MIN_LENGTH), MAX_LENGTH);

  const characters = sets.map(pick);
  const everything = sets.join('');
  while (characters.length < length) characters.push(pick(everything));

  // Shuffle so the guaranteed characters are not always at the front.
  for (let i = characters.length - 1; i > 0; i--) {
    const j = randomBelow(i + 1);
    [characters[i], characters[j]] = [characters[j], characters[i]];
  }
  return characters.join('');
}
