import { gcm } from '@noble/ciphers/aes.js';

import { randomBytes } from './random';

const NONCE_LENGTH = 12;

/** Thrown when the key is wrong or the data was changed after it was sealed. */
export class UnsealError extends Error {
  constructor() {
    super('Could not decrypt: wrong key or damaged data');
    this.name = 'UnsealError';
  }
}

/**
 * Encrypts with AES-256-GCM under a fresh random nonce. Returns nonce + ciphertext + tag.
 * `context` is not encrypted but is bound to the result: opening with a different context fails.
 */
export function seal(key: Uint8Array, plaintext: Uint8Array, context?: Uint8Array): Uint8Array {
  const nonce = randomBytes(NONCE_LENGTH);
  const ciphertext = gcm(key, nonce, context).encrypt(plaintext);
  const sealed = new Uint8Array(NONCE_LENGTH + ciphertext.length);
  sealed.set(nonce);
  sealed.set(ciphertext, NONCE_LENGTH);
  return sealed;
}

export function unseal(key: Uint8Array, sealed: Uint8Array, context?: Uint8Array): Uint8Array {
  try {
    return gcm(key, sealed.subarray(0, NONCE_LENGTH), context).decrypt(sealed.subarray(NONCE_LENGTH));
  } catch {
    throw new UnsealError();
  }
}
