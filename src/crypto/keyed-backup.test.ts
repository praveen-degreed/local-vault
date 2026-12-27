import { bytesToHex } from '@noble/hashes/utils.js';

import {
  createVaultKey,
  decryptAnyBackup,
  encryptBackup,
  encryptBackupWithVaultKey,
  rewrapVaultKey,
  UnreadableEnvelopeError,
  WrongPasswordError,
} from './envelope';

jest.mock('./random', () => ({
  randomBytes: (length: number) => new Uint8Array(jest.requireActual('node:crypto').randomBytes(length)),
}));

// The app runs scrypt in native code. Tests use the reference implementation with the same contract.
jest.mock('./scrypt', () => ({
  scrypt: async (password: Uint8Array, salt: Uint8Array, params: { N: number; r: number; p: number }, length: number) =>
    jest.requireActual('@noble/hashes/scrypt.js').scrypt(password, salt, { ...params, dkLen: length }),
}));

const PASSWORD = 'purple tiger window candle';
const CONTENTS = '{"version":1,"entries":[{"title":"Gmail","password":"Sunny-Lake-48!rT"}]}';

describe('backup made with the open vault key (automatic Drive backup)', () => {
  it('is made without the master password and opens with it', async () => {
    const { vaultKey, envelope } = await createVaultKey(PASSWORD);

    const backup = encryptBackupWithVaultKey(vaultKey, envelope, CONTENTS);

    expect(await decryptAnyBackup(PASSWORD, backup)).toBe(CONTENTS);
  });

  it('shows none of the contents and not the vault key', async () => {
    const { vaultKey, envelope } = await createVaultKey(PASSWORD);

    const backup = encryptBackupWithVaultKey(vaultKey, envelope, CONTENTS);

    expect(backup).not.toContain('Gmail');
    expect(backup).not.toContain('Sunny-Lake');
    expect(backup).not.toContain(bytesToHex(vaultKey));
  });

  it('refuses a wrong master password', async () => {
    const { vaultKey, envelope } = await createVaultKey(PASSWORD);
    const backup = encryptBackupWithVaultKey(vaultKey, envelope, CONTENTS);

    await expect(decryptAnyBackup('not the password at all', backup)).rejects.toThrow(WrongPasswordError);
  });

  it('refuses contents that were changed after it was made', async () => {
    const { vaultKey, envelope } = await createVaultKey(PASSWORD);
    const backup = JSON.parse(encryptBackupWithVaultKey(vaultKey, envelope, CONTENTS));
    const flipped = backup.data.slice(0, -1) + (backup.data.endsWith('0') ? '1' : '0');

    await expect(decryptAnyBackup(PASSWORD, JSON.stringify({ ...backup, data: flipped }))).rejects.toThrow(
      UnreadableEnvelopeError,
    );
  });

  it('opens with the new master password after it is changed, and no longer with the old one', async () => {
    const { vaultKey } = await createVaultKey(PASSWORD);
    const changed = await rewrapVaultKey(vaultKey, 'orange river lantern stone');

    const backup = encryptBackupWithVaultKey(vaultKey, changed, CONTENTS);

    expect(await decryptAnyBackup('orange river lantern stone', backup)).toBe(CONTENTS);
    await expect(decryptAnyBackup(PASSWORD, backup)).rejects.toThrow(WrongPasswordError);
  });

  it('refuses one made by a newer version', async () => {
    const { vaultKey, envelope } = await createVaultKey(PASSWORD);
    const backup = JSON.parse(encryptBackupWithVaultKey(vaultKey, envelope, CONTENTS));

    await expect(decryptAnyBackup(PASSWORD, JSON.stringify({ ...backup, version: 2 }))).rejects.toThrow(
      UnreadableEnvelopeError,
    );
  });
});

describe('decryptAnyBackup', () => {
  it('still opens an exported backup file', async () => {
    expect(await decryptAnyBackup(PASSWORD, await encryptBackup(PASSWORD, CONTENTS))).toBe(CONTENTS);
  });

  it('refuses a file that is not a backup', async () => {
    await expect(decryptAnyBackup(PASSWORD, 'hello')).rejects.toThrow(UnreadableEnvelopeError);
  });
});
