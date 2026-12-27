import { scryptAsync } from '@noble/hashes/scrypt.js';
import { utf8ToBytes } from '@noble/hashes/utils.js';

export type KdfParams = { N: number; r: number; p: number };

/** scrypt cost. N = 2^15 uses about 32 MB and is slow enough to make guessing expensive. */
export const DEFAULT_KDF: KdfParams = { N: 2 ** 15, r: 8, p: 1 };

export const KEY_LENGTH = 32;
export const SALT_LENGTH = 16;

/** Turns a password into a 256-bit key. The same password, salt and params always give the same key. */
export function deriveKey(password: string, salt: Uint8Array, params: KdfParams = DEFAULT_KDF): Promise<Uint8Array> {
  return scryptAsync(utf8ToBytes(password.normalize('NFKC')), salt, { ...params, dkLen: KEY_LENGTH });
}
