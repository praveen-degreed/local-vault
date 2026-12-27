import { randomBytes } from './random';

/** Crockford base32: no I, L, O or U, so a handwritten code is hard to misread. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_BYTES = 20;
const CODE_LENGTH = 32;
const GROUP = 4;

/** A new random 160-bit recovery code, shown as eight groups of four characters. */
export function createRecoveryCode(): string {
  let bits = 0n;
  for (const byte of randomBytes(CODE_BYTES)) bits = (bits << 8n) | BigInt(byte);

  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code = ALPHABET[Number(bits & 31n)] + code;
    bits >>= 5n;
  }
  return code.match(/.{4}/g)!.join('-');
}

/**
 * The code as it is used for the key: capitals only, no dashes or spaces, and the letters people
 * confuse with digits read as those digits. Returns null when it cannot be a recovery code.
 */
export function normalizeRecoveryCode(typed: string): string | null {
  const cleaned = typed
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  const valid = cleaned.length === CODE_LENGTH && [...cleaned].every((char) => ALPHABET.includes(char));
  return valid ? cleaned : null;
}

export const RECOVERY_CODE_GROUPS = CODE_LENGTH / GROUP;
