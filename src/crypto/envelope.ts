import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

import { DEFAULT_KDF, deriveKey, KEY_LENGTH, SALT_LENGTH, type KdfParams } from './kdf';
import { randomBytes } from './random';
import { normalizeRecoveryCode } from './recovery-code';
import { seal, unseal, UnsealError } from './seal';

/** Thrown when a password does not open an envelope, or the envelope was altered. */
export class WrongPasswordError extends Error {
  constructor() {
    super('Wrong password, or the data is damaged');
    this.name = 'WrongPasswordError';
  }
}

/** Thrown when text is not an envelope this app version can read. */
export class UnreadableEnvelopeError extends Error {
  constructor(reason: string) {
    super(`Not a readable LocalVault file: ${reason}`);
    this.name = 'UnreadableEnvelopeError';
  }
}

export type EnvelopeKind = 'vault-key' | 'recovery-key' | 'pin-key' | 'backup';

/** Password-protected data. Everything except `data` is readable; all of it is tamper-evident. */
export type Envelope = {
  format: 'localvault';
  kind: EnvelopeKind;
  version: 1;
  kdf: KdfParams;
  salt: string;
  data: string;
};

/** The readable header is bound to the ciphertext, so changing kind, kdf or salt breaks decryption. */
function toContext(envelope: Omit<Envelope, 'data'>): Uint8Array {
  const { format, kind, version, kdf, salt } = envelope;
  return utf8ToBytes(JSON.stringify([format, kind, version, kdf.N, kdf.r, kdf.p, salt]));
}

async function sealWithPassword(kind: EnvelopeKind, password: string, plaintext: Uint8Array): Promise<Envelope> {
  const salt = randomBytes(SALT_LENGTH);
  const header = { format: 'localvault', kind, version: 1, kdf: DEFAULT_KDF, salt: bytesToHex(salt) } as const;
  const key = await deriveKey(password, salt, header.kdf);
  return { ...header, data: bytesToHex(seal(key, plaintext, toContext(header))) };
}

async function unsealWithPassword(kind: EnvelopeKind, password: string, envelope: Envelope): Promise<Uint8Array> {
  if (envelope.format !== 'localvault' || envelope.kind !== kind) {
    throw new UnreadableEnvelopeError(`expected a ${kind} file`);
  }
  if (envelope.version !== 1) {
    throw new UnreadableEnvelopeError(`version ${envelope.version} is newer than this app`);
  }
  const key = await deriveKey(password, hexToBytes(envelope.salt), envelope.kdf);
  try {
    return unseal(key, hexToBytes(envelope.data), toContext(envelope));
  } catch (error) {
    if (error instanceof UnsealError) throw new WrongPasswordError();
    throw error;
  }
}

/** Makes a new random vault key and wraps it with the master password. */
export async function createVaultKey(password: string): Promise<{ vaultKey: Uint8Array; envelope: Envelope }> {
  const vaultKey = randomBytes(KEY_LENGTH);
  return { vaultKey, envelope: await sealWithPassword('vault-key', password, vaultKey) };
}

export function unwrapVaultKey(password: string, envelope: Envelope): Promise<Uint8Array> {
  return unsealWithPassword('vault-key', password, envelope);
}

/** Wraps an existing vault key with a new master password. Entries are untouched. */
export function rewrapVaultKey(vaultKey: Uint8Array, newPassword: string): Promise<Envelope> {
  return sealWithPassword('vault-key', newPassword, vaultKey);
}

/** Wraps the vault key with a recovery code, so the code can open the vault if the password is forgotten. */
export function wrapVaultKeyWithRecoveryCode(vaultKey: Uint8Array, code: string): Promise<Envelope> {
  const normalized = normalizeRecoveryCode(code);
  if (normalized == null) throw new Error('Not a recovery code');
  return sealWithPassword('recovery-key', normalized, vaultKey);
}

/** A mistyped or wrong code fails the same way as a wrong password. */
export async function unwrapVaultKeyWithRecoveryCode(code: string, envelope: Envelope): Promise<Uint8Array> {
  const normalized = normalizeRecoveryCode(code);
  if (normalized == null) throw new WrongPasswordError();
  return unsealWithPassword('recovery-key', normalized, envelope);
}

/**
 * Wraps the vault key with a short PIN. A PIN is easy to guess, so this copy is only as safe as the
 * limit on wrong tries around it (see vault/pin.ts); it must never leave the phone's protected storage.
 */
export function wrapVaultKeyWithPin(vaultKey: Uint8Array, pin: string): Promise<Envelope> {
  return sealWithPassword('pin-key', pin, vaultKey);
}

export function unwrapVaultKeyWithPin(pin: string, envelope: Envelope): Promise<Uint8Array> {
  return unsealWithPassword('pin-key', pin, envelope);
}

export async function encryptBackup(password: string, contents: string): Promise<string> {
  return JSON.stringify(await sealWithPassword('backup', password, utf8ToBytes(contents)));
}

export async function decryptBackup(password: string, fileText: string): Promise<string> {
  let envelope: Envelope;
  try {
    envelope = JSON.parse(fileText);
  } catch {
    throw new UnreadableEnvelopeError('the file is not valid');
  }
  if (typeof envelope !== 'object' || envelope === null || typeof envelope.salt !== 'string') {
    throw new UnreadableEnvelopeError('the file is not valid');
  }
  return new TextDecoder().decode(await unsealWithPassword('backup', password, envelope));
}

const KEYED_CONTEXT = utf8ToBytes('localvault keyed-backup 1');

/**
 * A backup the app can make while unlocked without asking for the master password again:
 * the contents sealed with the vault key, next to that key as it is already stored, wrapped by
 * the master password. Opening it needs the master password, exactly like a backup file.
 */
export function encryptBackupWithVaultKey(vaultKey: Uint8Array, wrappedKey: Envelope, contents: string): string {
  return JSON.stringify({
    format: 'localvault',
    kind: 'keyed-backup',
    version: 1,
    key: wrappedKey,
    data: bytesToHex(seal(vaultKey, utf8ToBytes(contents), KEYED_CONTEXT)),
  });
}

/** Opens either kind of backup with the master password it was made under. */
export async function decryptAnyBackup(password: string, fileText: string): Promise<string> {
  let parsed: { kind?: unknown; version?: unknown; key?: Envelope; data?: unknown } | null = null;
  try {
    parsed = JSON.parse(fileText);
  } catch {
    // decryptBackup reports the unreadable file.
  }
  if (parsed?.kind !== 'keyed-backup') return decryptBackup(password, fileText);

  if (parsed.version !== 1) throw new UnreadableEnvelopeError('it was made by a newer version of the app');
  if (typeof parsed.key !== 'object' || parsed.key === null || typeof parsed.data !== 'string') {
    throw new UnreadableEnvelopeError('the file is not valid');
  }
  const vaultKey = await unwrapVaultKey(password, parsed.key);
  try {
    return new TextDecoder().decode(unseal(vaultKey, hexToBytes(parsed.data), KEYED_CONTEXT));
  } catch {
    throw new UnreadableEnvelopeError('the file is damaged');
  } finally {
    vaultKey.fill(0);
  }
}
