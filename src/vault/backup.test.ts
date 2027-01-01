import { decryptBackup, encryptBackup } from '@/crypto/envelope';

import { nameBackupFile, parseBackup, serializeBackup, UnreadableBackupError } from './backup';
import type { BankAccount } from './bank-account';
import type { BankCard } from './bank-card';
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
  history: [],
  apps: [],
  title: 'Gmail',
  username: 'me@example.com',
  password: 'Sunny-Lake-48!rT',
  extras: [],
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
    expect(parseBackup(serializeBackup({ entries: [gmail, bank], cards: [], accounts: [] }, 5000))).toEqual({ entries: [gmail, bank], cards: [], accounts: [] });
  });

  it('reads an empty vault', () => {
    expect(parseBackup(serializeBackup({ entries: [], cards: [], accounts: [] }, 5000))).toEqual({ entries: [], cards: [], accounts: [] });
  });

  it('survives encryption and decryption with the master password', async () => {
    const file = await encryptBackup('master password', serializeBackup({ entries: [gmail, bank], cards: [], accounts: [] }, 5000));

    expect(parseBackup(await decryptBackup('master password', file))).toEqual({ entries: [gmail, bank], cards: [], accounts: [] });
  });

  it('drops fields it does not know', () => {
    expect(parseBackup(wrap([{ ...gmail, extra: 'surprise' }]))).toEqual({ entries: [gmail], cards: [], accounts: [] });
  });

  it.each([
    ['text that is not a backup', 'hello'],
    ['a newer version', JSON.stringify({ version: 5, entries: [] })],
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

    expect(parseBackup(serializeBackup({ entries: [withIcon], cards: [], accounts: [] }, 0))).toEqual({ entries: [withIcon], cards: [], accounts: [] });
  });

  it('are empty for a backup made before icons existed', () => {
    const { icon, ...old } = gmail;

    expect(icon).toBeNull();
    expect(parseBackup(wrap([old]))).toEqual({ entries: [gmail], cards: [], accounts: [] });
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

describe('extra fields in a backup', () => {
  const withExtras: Entry = {
    ...bank,
    extras: [
      { name: 'Profile password', value: 'River-Stone-77!kd', secret: true },
      { name: 'PIN', value: '4829', secret: true },
      { name: 'Customer ID', value: '0012345678', secret: false },
    ],
  };

  it('come back with their entry, in order', () => {
    expect(parseBackup(serializeBackup({ entries: [gmail, withExtras], cards: [], accounts: [] }, 0))).toEqual({ entries: [gmail, withExtras], cards: [], accounts: [] });
  });

  it('mark the file as version 2, so an older app refuses it instead of losing them', () => {
    expect(JSON.parse(serializeBackup({ entries: [gmail, withExtras], cards: [], accounts: [] }, 0)).version).toBe(2);
    expect(JSON.parse(serializeBackup({ entries: [gmail], cards: [], accounts: [] }, 0)).version).toBe(1);
  });

  it('are empty for a backup made before they existed', () => {
    const { extras, ...old } = gmail;

    expect(extras).toEqual([]);
    expect(parseBackup(wrap([old]))).toEqual({ entries: [gmail], cards: [], accounts: [] });
  });

  it.each([
    ['not a list', 'secret'],
    ['a list of text', ['secret']],
    ['a list with nothing in it', [null]],
    ['missing a value', [{ name: 'PIN', secret: true }]],
    ['missing a name', [{ value: '4829', secret: true }]],
    ['not saying whether they are secret', [{ name: 'PIN', value: '4829' }]],
  ])('are refused when they are %s', (_name, extras) => {
    expect(() => parseBackup(wrap([{ ...gmail, extras }]))).toThrow(UnreadableBackupError);
  });
});

describe('past passwords in a backup', () => {
  const changed: Entry = { ...gmail, history: [{ name: 'Password', value: 'older one', replacedAt: 1500 }] };

  it('come back, and mark the file as version 2', () => {
    const contents = serializeBackup({ entries: [changed], cards: [], accounts: [] }, 0);

    expect(parseBackup(contents)).toEqual({ entries: [changed], cards: [], accounts: [] });
    expect(JSON.parse(contents).version).toBe(2);
  });

  it('are empty for a backup made before they existed', () => {
    const { history, ...old } = gmail;

    expect(history).toEqual([]);
    expect(parseBackup(wrap([old]))).toEqual({ entries: [gmail], cards: [], accounts: [] });
  });

  it.each([
    ['not a list', 'older one'],
    ['missing a date', [{ name: 'Password', value: 'older one' }]],
  ])('are refused when they are %s', (_name, history) => {
    expect(() => parseBackup(wrap([{ ...gmail, history }]))).toThrow(UnreadableBackupError);
  });
});

describe('linked apps in a backup', () => {
  const app = { packageName: 'com.google.android.gm', signer: 'AB12', name: 'Gmail' };

  it('come back with their entry', () => {
    expect(parseBackup(serializeBackup({ entries: [{ ...gmail, apps: [app] }], cards: [], accounts: [] }, 0)).entries[0].apps).toEqual([app]);
  });

  it('are empty for a backup made before they existed', () => {
    const { apps: _, ...old } = gmail;
    expect(parseBackup(wrap([old])).entries[0].apps).toEqual([]);
  });

  it.each([
    ['not a list', 'com.google.android.gm'],
    ['missing the signer', [{ packageName: 'com.google.android.gm', name: 'Gmail' }]],
  ])('are refused when %s', (_, apps) => {
    expect(() => parseBackup(wrap([{ ...gmail, apps }]))).toThrow(UnreadableBackupError);
  });
});

describe('bank cards in a backup', () => {
  const card: BankCard = {
    id: 'c1',
    name: 'Everyday Bank',
    kind: 'Debit',
    number: '4111111111111111',
    holder: 'Anna Example',
    expiry: '09/29',
    code: '',
    notes: '',
    color: '#2447D8',
    createdAt: 1000,
    updatedAt: 2000,
  };
  const wrapCards = (cards: unknown) => JSON.stringify({ version: 3, exportedAt: 0, entries: [], cards });

  it('come back next to the entries', () => {
    const contents = { entries: [gmail], cards: [card], accounts: [] };
    expect(parseBackup(serializeBackup(contents, 0))).toEqual(contents);
  });

  it('mark the file as version 3, so an older app refuses it instead of losing them', () => {
    expect(JSON.parse(serializeBackup({ entries: [gmail], cards: [card], accounts: [] }, 0)).version).toBe(3);
  });

  it.each([
    ['not a list', 'card'],
    ['a list of text', ['card']],
    ['without a number', [{ ...card, number: undefined }]],
    ['with letters in the number', [{ ...card, number: '4111x' }]],
    ['of an unknown kind', [{ ...card, kind: 'Gift' }]],
    ['without dates', [{ ...card, updatedAt: null }]],
    ['sharing an id', [card, card]],
  ])('are refused when they are %s', (_name, cards) => {
    expect(() => parseBackup(wrapCards(cards))).toThrow(UnreadableBackupError);
  });
});

describe('bank accounts in a backup', () => {
  const account: BankAccount = {
    id: 'b1',
    bank: 'Everyday Bank',
    holder: 'Anna Example',
    number: '001234567890',
    ifsc: 'ABCD0123456',
    branch: 'Lake Road',
    kind: 'Savings',
    upi: 'anna@bank',
    color: '#2447D8',
    createdAt: 1000,
    updatedAt: 2000,
  };
  const wrapAccounts = (accounts: unknown) =>
    JSON.stringify({ version: 4, exportedAt: 0, entries: [], cards: [], accounts });

  it('come back next to the entries', () => {
    const contents = { entries: [gmail], cards: [], accounts: [account] };
    expect(parseBackup(serializeBackup(contents, 0))).toEqual(contents);
  });

  it('mark the file as version 4, so an older app refuses it instead of losing them', () => {
    expect(JSON.parse(serializeBackup({ entries: [gmail], cards: [], accounts: [account] }, 0)).version).toBe(4);
  });

  it.each([
    ['not a list', 'account'],
    ['a list of text', ['account']],
    ['without a holder', [{ ...account, holder: undefined }]],
    ['with letters in the number', [{ ...account, number: '0012x' }]],
    ['of an unknown kind', [{ ...account, kind: 'Secret' }]],
    ['without dates', [{ ...account, updatedAt: null }]],
    ['sharing an id', [account, account]],
  ])('are refused when they are %s', (_name, accounts) => {
    expect(() => parseBackup(wrapAccounts(accounts))).toThrow(UnreadableBackupError);
  });
});

describe('nameBackupFile', () => {
  it('uses the date of the backup', () => {
    expect(nameBackupFile(Date.UTC(2026, 11, 27, 9))).toBe('LocalVault-backup-2026-12-27.lvbackup');
  });
});
