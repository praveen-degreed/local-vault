import { decryptBackup, encryptBackup } from '@/crypto/envelope';

import { nameBackupFile, parseBackup, serializeBackup, UnreadableBackupError } from './backup';
import type { Entry } from './entry';

jest.mock('@/crypto/random', () => ({
  randomBytes: (length: number) => new Uint8Array(jest.requireActual('node:crypto').randomBytes(length)),
}));
jest.mock('@/crypto/scrypt', () => ({
  scrypt: async (password: Uint8Array, salt: Uint8Array, params: { N: number; r: number; p: number }, length: number) =>
    jest.requireActual('@noble/hashes/scrypt.js').scrypt(password, salt, { ...params, dkLen: length }),
}));

const gmail: Entry = {
  id: 'a1',
  icon: null,
  title: 'Gmail',
  username: 'me@example.com',
  password: 'Sunny-Lake-48!rT',
  website: 'mail.google.com',
  notes: 'naïve café ✓',
  category: 'Social',
  color: '#B5341F',
  createdAt: 1000,
  updatedAt: 2000,
};
const bank: Entry = { ...gmail, id: 'b2', title: 'HDFC Bank', category: 'Bank', notes: '' };

const wrap = (entries: unknown) => JSON.stringify({ version: 1, exportedAt: 0, entries });

describe('backup contents', () => {
  it('reads back exactly the entries that were written', () => {
    expect(parseBackup(serializeBackup([gmail, bank], 5000))).toEqual([gmail, bank]);
  });

  it('reads an empty vault', () => {
    expect(parseBackup(serializeBackup([], 5000))).toEqual([]);
  });

  it('survives encryption and decryption with the master password', async () => {
    const file = await encryptBackup('master password', serializeBackup([gmail, bank], 5000));

    expect(parseBackup(await decryptBackup('master password', file))).toEqual([gmail, bank]);
  });

  it('drops fields it does not know', () => {
    expect(parseBackup(wrap([{ ...gmail, extra: 'surprise' }]))).toEqual([gmail]);
  });

  it.each([
    ['text that is not a backup', 'hello'],
    ['a newer version', JSON.stringify({ version: 2, entries: [] })],
    ['no entry list', JSON.stringify({ version: 1 })],
    ['an entry without a password', wrap([{ ...gmail, password: undefined }])],
    ['an entry with an unknown category', wrap([{ ...gmail, category: 'Games' }])],
    ['an entry without dates', wrap([{ ...gmail, createdAt: 'yesterday' }])],
    ['two entries with one id', wrap([gmail, gmail])],
    ['an entry that is not an object', wrap(['Gmail'])],
  ])('rejects %s', (_name, contents) => {
    expect(() => parseBackup(contents)).toThrow(UnreadableBackupError);
  });
});

describe('icons in a backup', () => {
  const ICON = 'data:image/png;base64,iVBORw0KGgo=';

  it('come back with their entries', () => {
    const withIcon = { ...gmail, icon: ICON };

    expect(parseBackup(serializeBackup([withIcon], 0))).toEqual([withIcon]);
  });

  it('are empty for a backup made before icons existed', () => {
    const { icon, ...old } = gmail;

    expect(icon).toBeNull();
    expect(parseBackup(wrap([old]))).toEqual([gmail]);
  });

  it.each([
    ['a web address', 'https://example.com/icon.png'],
    ['an SVG, which can carry scripts', 'data:image/svg+xml;base64,PHN2Zz4='],
    ['not text', 42],
    ['far too large', `data:image/png;base64,${'A'.repeat(300_001)}`],
  ])('refuse an icon that is %s', (_name, icon) => {
    expect(() => parseBackup(wrap([{ ...gmail, icon }]))).toThrow(UnreadableBackupError);
  });
});

describe('nameBackupFile', () => {
  it('uses the date of the backup', () => {
    expect(nameBackupFile(Date.UTC(2026, 11, 27, 9))).toBe('LocalVault-backup-2026-12-27.lvbackup');
  });
});
