import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

import {
  createVaultKey,
  decryptBackup,
  encryptBackup,
  rewrapVaultKey,
  UnreadableEnvelopeError,
  unwrapVaultKey,
  unwrapVaultKeyWithRecoveryCode,
  wrapVaultKeyWithRecoveryCode,
  WrongPasswordError,
} from './envelope';
import { deriveKey } from './kdf';
import { createRecoveryCode, normalizeRecoveryCode } from './recovery-code';
import { seal, unseal, UnsealError } from './seal';

jest.mock('./random', () => ({
  randomBytes: (length: number) => new Uint8Array(jest.requireActual('node:crypto').randomBytes(length)),
}));

// The app runs scrypt in native code. Tests use the reference implementation with the same contract.
jest.mock('./scrypt', () => ({
  scrypt: async (password: Uint8Array, salt: Uint8Array, params: { N: number; r: number; p: number }, length: number) =>
    jest.requireActual('@noble/hashes/scrypt.js').scrypt(password, salt, { ...params, dkLen: length }),
}));

const FAST = { N: 2 ** 14, r: 8, p: 1 };

describe('deriveKey', () => {
  it('matches the published scrypt test vector (RFC 7914)', async () => {
    const key = await deriveKey('pleaseletmein', utf8ToBytes('SodiumChloride'), FAST);

    expect(bytesToHex(key)).toBe('7023bdcb3afd7348461c06cd81fd38ebfda8fbba904f8e3ea9b543f6545da1f2');
  });

  it('gives a different key for a different salt', async () => {
    const one = await deriveKey('same password', utf8ToBytes('salt-one-salt-on'), FAST);
    const two = await deriveKey('same password', utf8ToBytes('salt-two-salt-tw'), FAST);

    expect(bytesToHex(one)).not.toBe(bytesToHex(two));
  });
});

describe('seal and unseal', () => {
  const key = new Uint8Array(32).fill(7);
  const message = utf8ToBytes('hunter2');

  it('returns the original data with the right key', () => {
    expect(unseal(key, seal(key, message))).toEqual(message);
  });

  it('never produces the same output twice for the same input', () => {
    expect(bytesToHex(seal(key, message))).not.toBe(bytesToHex(seal(key, message)));
  });

  it('does not contain the plain text', () => {
    expect(bytesToHex(seal(key, message))).not.toContain(bytesToHex(message));
  });

  it('refuses a wrong key', () => {
    expect(() => unseal(new Uint8Array(32).fill(8), seal(key, message))).toThrow(UnsealError);
  });

  it('refuses data with one changed byte', () => {
    const sealed = seal(key, message);
    sealed[sealed.length - 1] ^= 1;

    expect(() => unseal(key, sealed)).toThrow(UnsealError);
  });

  it('refuses a different context', () => {
    const sealed = seal(key, message, utf8ToBytes('backup'));

    expect(() => unseal(key, sealed, utf8ToBytes('vault-key'))).toThrow(UnsealError);
  });
});

describe('vault key', () => {
  it('unwraps to the same key with the master password', async () => {
    const { vaultKey, envelope } = await createVaultKey('correct horse battery staple');

    expect(await unwrapVaultKey('correct horse battery staple', envelope)).toEqual(vaultKey);
  });

  it('rejects a wrong master password', async () => {
    const { envelope } = await createVaultKey('correct horse battery staple');

    await expect(unwrapVaultKey('correct horse battery stapler', envelope)).rejects.toThrow(WrongPasswordError);
  });

  it('never stores the key or the password in the envelope', async () => {
    const { vaultKey, envelope } = await createVaultKey('correct horse battery staple');
    const stored = JSON.stringify(envelope);

    expect(stored).not.toContain(bytesToHex(vaultKey));
    expect(stored).not.toContain('correct horse');
  });

  it('rejects an envelope whose cost settings were lowered', async () => {
    const { envelope } = await createVaultKey('correct horse battery staple');
    const weakened = { ...envelope, kdf: { ...envelope.kdf, N: 2 ** 10 } };

    await expect(unwrapVaultKey('correct horse battery staple', weakened)).rejects.toThrow(WrongPasswordError);
  });

  it('opens with the new password after a change, and not with the old one', async () => {
    const { vaultKey } = await createVaultKey('old password');
    const envelope = await rewrapVaultKey(vaultKey, 'new password');

    expect(await unwrapVaultKey('new password', envelope)).toEqual(vaultKey);
    await expect(unwrapVaultKey('old password', envelope)).rejects.toThrow(WrongPasswordError);
  });
});

describe('backup file', () => {
  const contents = JSON.stringify([{ title: 'Gmail', password: 'Sunny-Lake-48!rT', notes: 'naïve café ✓' }]);

  it('restores the exact contents with the master password', async () => {
    const file = await encryptBackup('master password', contents);

    expect(await decryptBackup('master password', file)).toBe(contents);
  });

  it('shows no entry text in the file', async () => {
    const file = await encryptBackup('master password', contents);

    expect(file).not.toContain('Gmail');
    expect(file).not.toContain('Sunny-Lake');
  });

  it('rejects a wrong master password', async () => {
    const file = await encryptBackup('master password', contents);

    await expect(decryptBackup('other password', file)).rejects.toThrow(WrongPasswordError);
  });

  it('rejects a file that is not a backup', async () => {
    await expect(decryptBackup('master password', 'hello')).rejects.toThrow(UnreadableEnvelopeError);
  });

  it('rejects a vault-key envelope passed off as a backup', async () => {
    const { envelope } = await createVaultKey('master password');

    await expect(decryptBackup('master password', JSON.stringify(envelope))).rejects.toThrow(UnreadableEnvelopeError);
  });
});

describe('recovery code', () => {
  it('is eight groups of four characters with no easily confused letters', () => {
    expect(createRecoveryCode()).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/);
  });

  it('is different every time', () => {
    expect(createRecoveryCode()).not.toBe(createRecoveryCode());
  });

  it('reads lower case, spaces and look-alike letters as the same code', () => {
    expect(normalizeRecoveryCode('abcd efgh-0o1i-lLmn pqrs tvwx yz23 4567')).toBe(
      'ABCDEFGH001111MNPQRSTVWXYZ234567',
    );
  });

  it('rejects text that is too short or has other characters', () => {
    expect(normalizeRecoveryCode('ABCD-EFGH')).toBeNull();
    expect(normalizeRecoveryCode('U'.repeat(32))).toBeNull();
  });

  it('opens the vault key it wrapped, however it is typed', async () => {
    const { vaultKey } = await createVaultKey('master password');
    const code = createRecoveryCode();
    const envelope = await wrapVaultKeyWithRecoveryCode(vaultKey, code);

    expect(await unwrapVaultKeyWithRecoveryCode(code.toLowerCase().replace(/-/g, ' '), envelope)).toEqual(vaultKey);
  });

  it('rejects another code and a mistyped one', async () => {
    const { vaultKey } = await createVaultKey('master password');
    const envelope = await wrapVaultKeyWithRecoveryCode(vaultKey, createRecoveryCode());

    await expect(unwrapVaultKeyWithRecoveryCode(createRecoveryCode(), envelope)).rejects.toThrow(WrongPasswordError);
    await expect(unwrapVaultKeyWithRecoveryCode('not a code', envelope)).rejects.toThrow(WrongPasswordError);
  });

  it('cannot be used in place of the master password envelope', async () => {
    const { vaultKey } = await createVaultKey('master password');
    const code = createRecoveryCode();
    const envelope = await wrapVaultKeyWithRecoveryCode(vaultKey, code);

    await expect(unwrapVaultKey(code.replace(/-/g, ''), envelope)).rejects.toThrow(UnreadableEnvelopeError);
  });
});
