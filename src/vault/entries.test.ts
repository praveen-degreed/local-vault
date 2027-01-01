import { addAccount, deleteAccount, listAccounts, updateAccount } from './accounts';
import type { BankAccountInput } from './bank-account';
import type { BankCardInput } from './bank-card';
import { addCard, deleteCard, listCards, updateCard } from './cards';
import { replaceContents } from './contents';
import { countDaysLeft, forgetAllDeleted, forgetDeleted, forgetOldDeleted, listDeleted, moveToDeleted, restoreDeleted } from './deleted';
import {
  addEntries,
  addEntry,
  clearHistory,
  deleteEntry,
  findEntry,
  listEntries,
  migrate,
  setEntryApps,
  setEntryIcon,
  updateEntry,
} from './entries';
import type { SqlDatabase } from './entries';
import type { Entry, EntryInput } from './entry';

jest.mock('@/crypto/random', () => ({
  randomBytes: (length: number) => new Uint8Array(jest.requireActual('node:crypto').randomBytes(length)),
}));

/** A real in-memory SQLite database (Node's built-in one) behind the interface the app uses. */
function openMemoryDatabase(): SqlDatabase {
  const { DatabaseSync } = jest.requireActual('node:sqlite');
  const db = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql) => db.exec(sql),
    runAsync: async (sql, params) => db.prepare(sql).run(...params),
    getAllAsync: async (sql, params) => db.prepare(sql).all(...params).map((row: object) => ({ ...row })),
    getFirstAsync: async (sql, params) => {
      const row = db.prepare(sql).get(...params);
      return row ? { ...row } : null;
    },
    withTransactionAsync: async (task) => {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

const gmail: EntryInput = {
  title: 'Gmail',
  username: 'me@example.com',
  password: 'Sunny-Lake-48!rT',
  extras: [],
  website: 'mail.google.com',
  notes: 'Recovery phone ends 42',
  category: 'Social',
  color: '#B5341F',
};

async function openMigrated(): Promise<SqlDatabase> {
  const db = openMemoryDatabase();
  await migrate(db);
  return db;
}

describe('addEntries', () => {
  it('adds all of them next to what is there', async () => {
    const db = await openMigrated();
    await addEntry(db, gmail);
    await addEntries(db, [{ ...gmail, title: 'Netflix' }, { ...gmail, title: 'Amazon' }]);
    expect((await listEntries(db)).map(({ title }) => title)).toEqual(['Amazon', 'Gmail', 'Netflix']);
  });

  it('adds none when one fails', async () => {
    const db = await openMigrated();
    const broken = { ...gmail, title: null } as unknown as EntryInput;
    await expect(addEntries(db, [gmail, broken])).rejects.toThrow();
    expect(await listEntries(db)).toEqual([]);
  });
});

describe('vault entries', () => {
  it('starts empty', async () => {
    expect(await listEntries(await openMigrated())).toEqual([]);
  });

  it('keeps existing entries when migrate runs again', async () => {
    const db = await openMigrated();
    await addEntry(db, gmail);

    await migrate(db);

    expect(await listEntries(db)).toHaveLength(1);
  });

  it('saves an entry and reads it back unchanged', async () => {
    const db = await openMigrated();

    const saved = await addEntry(db, gmail, 1000);

    expect(await findEntry(db, saved.id)).toEqual({
      ...gmail,
      id: saved.id,
      icon: null, history: [], apps: [],
      createdAt: 1000,
      updatedAt: 1000,
    });
  });

  it('gives every entry its own id', async () => {
    const db = await openMigrated();

    const first = await addEntry(db, gmail);
    const second = await addEntry(db, gmail);

    expect(first.id).not.toBe(second.id);
  });

  it('lists entries alphabetically, ignoring capital letters', async () => {
    const db = await openMigrated();
    await addEntry(db, { ...gmail, title: 'netflix' });
    await addEntry(db, { ...gmail, title: 'Amazon' });
    await addEntry(db, { ...gmail, title: 'HDFC Bank' });

    expect((await listEntries(db)).map((entry) => entry.title)).toEqual(['Amazon', 'HDFC Bank', 'netflix']);
  });

  it('updates the fields and the changed time, and keeps the created time', async () => {
    const db = await openMigrated();
    const saved = await addEntry(db, gmail, 1000);

    const updated = await updateEntry(db, saved.id, { ...gmail, password: 'new-password' }, 2000);

    expect(updated).toMatchObject({ password: 'new-password', createdAt: 1000, updatedAt: 2000 });
  });

  it('returns null when updating an entry that does not exist', async () => {
    expect(await updateEntry(await openMigrated(), 'missing', gmail)).toBeNull();
  });

  it('deletes only the chosen entry', async () => {
    const db = await openMigrated();
    const first = await addEntry(db, gmail);
    const second = await addEntry(db, { ...gmail, title: 'Slack' });

    await deleteEntry(db, first.id);

    expect((await listEntries(db)).map((entry) => entry.id)).toEqual([second.id]);
  });

  it('stores quotes and symbols in a password exactly', async () => {
    const db = await openMigrated();
    const tricky = `it's "quoted"; DROP TABLE entries; -- ✓`;

    const saved = await addEntry(db, { ...gmail, password: tricky });

    expect((await findEntry(db, saved.id))?.password).toBe(tricky);
  });

  it('replaces the whole vault on restore', async () => {
    const db = await openMigrated();
    await addEntry(db, gmail);
    const restored: Entry[] = [{ ...gmail, title: 'Restored', id: 'r1', icon: null, history: [], apps: [], createdAt: 5, updatedAt: 6 }];

    await replaceContents(db, { entries: restored, cards: [], accounts: [] });

    expect(await listEntries(db)).toEqual(restored);
  });

  it('keeps the old vault when a restore fails part way', async () => {
    const db = await openMigrated();
    const kept = await addEntry(db, gmail);
    const duplicate: Entry = { ...gmail, id: 'same', icon: null, history: [], apps: [], createdAt: 1, updatedAt: 1 };

    await expect(replaceContents(db, { entries: [duplicate, duplicate], cards: [], accounts: [] })).rejects.toThrow();

    expect((await listEntries(db)).map((entry) => entry.id)).toEqual([kept.id]);
  });

  describe('downloaded icon', () => {
    const ICON = 'data:image/png;base64,AAEC';

    it('starts empty and can be saved without counting as an edit', async () => {
      const db = await openMigrated();
      const added = await addEntry(db, gmail, 1000);

      await setEntryIcon(db, added.id, ICON);

      expect(added.icon).toBeNull();
      expect(await findEntry(db, added.id)).toEqual({ ...added, icon: ICON });
    });

    it('is kept when the entry is edited but the website stays the same', async () => {
      const db = await openMigrated();
      const added = await addEntry(db, gmail);
      await setEntryIcon(db, added.id, ICON);

      const updated = await updateEntry(db, added.id, { ...gmail, password: 'Other-Pass-91!kL' });

      expect(updated?.icon).toBe(ICON);
    });

    it('is dropped when the website changes, so a stale icon is never shown', async () => {
      const db = await openMigrated();
      const added = await addEntry(db, gmail);
      await setEntryIcon(db, added.id, ICON);

      const updated = await updateEntry(db, added.id, { ...gmail, website: 'example.org' });

      expect(updated?.icon).toBeNull();
    });

    it('is added to a vault made before icons existed, keeping its entries', async () => {
      const db = openMemoryDatabase();
      await db.execAsync(`
        CREATE TABLE entries (
          id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, username TEXT NOT NULL, password TEXT NOT NULL,
          website TEXT NOT NULL, notes TEXT NOT NULL, category TEXT NOT NULL, color TEXT NOT NULL,
          created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
        );
        INSERT INTO entries VALUES ('old1', 'Old', 'me', 'Kept-Pass-73!qW', '', '', 'Home', '#B5341F', 1, 2);
        PRAGMA user_version = 1;
      `);

      await migrate(db);

      expect(await listEntries(db)).toEqual([expect.objectContaining({ id: 'old1', password: 'Kept-Pass-73!qW', icon: null })]);
      await setEntryIcon(db, 'old1', ICON);
      expect((await findEntry(db, 'old1'))?.icon).toBe(ICON);
    });
  });
});

describe('extra fields', () => {
  const extras = [
    { name: 'Customer ID', value: '0012345678', secret: false },
    { name: 'Profile password', value: 'River-Stone-77!kd', secret: true },
    { name: 'Transaction password', value: `it's "quoted" ✓`, secret: true },
  ];

  it('are saved and read back in order', async () => {
    const db = await openMigrated();
    const added = await addEntry(db, { ...gmail, extras });

    expect((await listEntries(db))[0].extras).toEqual(extras);
    expect((await findEntry(db, added.id))?.extras).toEqual(extras);
  });

  it('can be changed and removed', async () => {
    const db = await openMigrated();
    const { id } = await addEntry(db, { ...gmail, extras });

    expect((await updateEntry(db, id, { ...gmail, extras: [extras[1]] }))?.extras).toEqual([extras[1]]);
    expect((await updateEntry(db, id, gmail))?.extras).toEqual([]);
  });

  it('are kept when a backup is restored', async () => {
    const db = await openMigrated();
    const entry = await addEntry(db, { ...gmail, extras });

    await replaceContents(db, { entries: [entry], cards: [], accounts: [] });

    expect(await listEntries(db)).toEqual([entry]);
  });

  it('start empty on entries saved by the previous app version, which are otherwise untouched', async () => {
    const db = openMemoryDatabase();
    await db.execAsync(`
      CREATE TABLE entries (id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, username TEXT NOT NULL,
        password TEXT NOT NULL, website TEXT NOT NULL, notes TEXT NOT NULL, category TEXT NOT NULL,
        color TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, icon TEXT);
      INSERT INTO entries VALUES ('a1', 'Gmail', 'me', 'old one', 'g.com', 'note', 'Social', '#B5341F', 1, 2, NULL);
      PRAGMA user_version = 2;`);

    await migrate(db);

    expect(await listEntries(db)).toEqual([
      { id: 'a1', title: 'Gmail', username: 'me', password: 'old one', extras: [], website: 'g.com', notes: 'note',
        category: 'Social', color: '#B5341F', icon: null, history: [], apps: [], createdAt: 1, updatedAt: 2 },
    ]);
  });
});

describe('past passwords', () => {
  it('start empty and gain the old password when it is changed', async () => {
    const db = await openMigrated();
    const added = await addEntry(db, gmail, 1);
    expect(added.history).toEqual([]);

    const changed = await updateEntry(db, added.id, { ...gmail, password: 'New-Hill-93?pw' }, 2);

    expect(changed?.history).toEqual([{ name: 'Password', value: gmail.password, replacedAt: 2 }]);
  });

  it('do not grow when only the notes change', async () => {
    const db = await openMigrated();
    const { id } = await addEntry(db, gmail);

    expect((await updateEntry(db, id, { ...gmail, notes: 'new' }))?.history).toEqual([]);
  });

  it('can be deleted, leaving the current password', async () => {
    const db = await openMigrated();
    const { id } = await addEntry(db, gmail);
    await updateEntry(db, id, { ...gmail, password: 'New-Hill-93?pw' });

    await clearHistory(db, id);

    expect(await findEntry(db, id)).toMatchObject({ password: 'New-Hill-93?pw', history: [] });
  });
});

it('remembers linked apps, and an edit or a restore keeps them', async () => {
  const db = await openMigrated();
  const app = { packageName: 'com.google.android.gm', signer: 'AB12', name: 'Gmail' };
  const { id } = await addEntry(db, gmail);
  await setEntryApps(db, id, [app]);
  await updateEntry(db, id, { ...gmail, title: 'Mail' });
  expect((await findEntry(db, id))?.apps).toEqual([app]);

  await replaceContents(db, { entries: await listEntries(db), cards: [], accounts: [] });
  expect((await findEntry(db, id))?.apps).toEqual([app]);
});

describe('bank cards', () => {
  const debit: BankCardInput = {
    name: 'everyday Bank',
    kind: 'Debit',
    number: '4111111111111111',
    holder: 'Anna Example',
    expiry: '09/29',
    code: '',
    notes: '',
    color: '#2447D8',
  };

  it('are saved, listed by name, changed and deleted', async () => {
    const db = await openMigrated();
    await addCard(db, { ...debit, name: 'Travel' }, 1000);
    await addCard(db, debit, 1000);
    const [first, second] = await listCards(db);
    expect([first.name, second.name]).toEqual(['everyday Bank', 'Travel']);

    await updateCard(db, first.id, { ...debit, expiry: '01/31', code: '123' }, 2000);
    await deleteCard(db, second.id);

    expect(await listCards(db)).toEqual([
      { ...debit, id: first.id, expiry: '01/31', code: '123', createdAt: 1000, updatedAt: 2000 },
    ]);
  });

  it('can be added to a vault made before they existed, which keeps its entries', async () => {
    const db = await openMigrated();
    const kept = await addEntry(db, gmail);
    await db.execAsync('DROP TABLE cards; PRAGMA user_version = 5;');

    await migrate(db);
    await addCard(db, debit);

    expect(await listEntries(db)).toEqual([kept]);
    expect(await listCards(db)).toHaveLength(1);
  });

  it('are replaced by a restore, and kept with the entries when it fails part way', async () => {
    const db = await openMigrated();
    await addEntry(db, gmail);
    await addCard(db, debit);
    const before = { entries: await listEntries(db), cards: await listCards(db), accounts: [] };
    const [card] = before.cards;

    await expect(replaceContents(db, { entries: [], cards: [card, card], accounts: [] })).rejects.toThrow();
    expect({ entries: await listEntries(db), cards: await listCards(db), accounts: [] }).toEqual(before);

    await replaceContents(db, { entries: [], cards: [{ ...card, name: 'Restored' }], accounts: [] });
    expect(await listEntries(db)).toEqual([]);
    expect((await listCards(db)).map(({ name }) => name)).toEqual(['Restored']);
  });
});

describe('bank accounts', () => {
  const savings: BankAccountInput = {
    bank: 'everyday Bank',
    holder: 'Anna Example',
    number: '001234567890',
    ifsc: 'ABCD0123456',
    branch: 'Lake Road',
    kind: 'Savings',
    upi: 'anna@bank',
    color: '#2447D8',
  };

  it('are saved, listed by bank, changed and deleted', async () => {
    const db = await openMigrated();
    await addAccount(db, { ...savings, bank: 'Travel Bank' }, 1000);
    await addAccount(db, savings, 1000);
    const [first, second] = await listAccounts(db);
    expect([first.bank, second.bank]).toEqual(['everyday Bank', 'Travel Bank']);

    await updateAccount(db, first.id, { ...savings, branch: 'Hill Road', kind: 'Current' }, 2000);
    await deleteAccount(db, second.id);

    expect(await listAccounts(db)).toEqual([
      { ...savings, id: first.id, branch: 'Hill Road', kind: 'Current', createdAt: 1000, updatedAt: 2000 },
    ]);
  });

  it('can be added to a vault made before they existed, which keeps its entries and cards', async () => {
    const db = await openMigrated();
    const kept = await addEntry(db, gmail);
    await addCard(db, { name: 'Card', kind: 'Debit', number: '4111111111111111', holder: '', expiry: '', code: '', notes: '', color: '' });
    const cards = await listCards(db);
    await db.execAsync('DROP TABLE accounts; PRAGMA user_version = 6;');

    await migrate(db);
    await addAccount(db, savings);

    expect(await listEntries(db)).toEqual([kept]);
    expect(await listCards(db)).toEqual(cards);
    expect(await listAccounts(db)).toHaveLength(1);
  });

  it('are replaced by a restore, and kept when it fails part way', async () => {
    const db = await openMigrated();
    await addAccount(db, savings);
    const before = await listAccounts(db);
    const [account] = before;

    await expect(replaceContents(db, { entries: [], cards: [], accounts: [account, account] })).rejects.toThrow();
    expect(await listAccounts(db)).toEqual(before);

    await replaceContents(db, { entries: [], cards: [], accounts: [{ ...account, bank: 'Restored' }] });
    expect((await listAccounts(db)).map(({ bank }) => bank)).toEqual(['Restored']);
  });
});

describe('recently deleted', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const card: BankCardInput = {
    name: 'Travel', kind: 'Credit', number: '4111111111111111', holder: '', expiry: '', code: '', notes: '', color: '',
  };
  const account: BankAccountInput = {
    bank: 'Everyday Bank', holder: 'Anna', number: '001234567890', ifsc: '', branch: '', kind: 'Savings', upi: '', color: '',
  };

  it('brings a password back exactly as it was, with its past passwords, icon and apps', async () => {
    const db = await openMigrated();
    const { id } = await addEntry(db, { ...gmail, extras: [{ name: 'PIN', value: '12', secret: true }] });
    await updateEntry(db, id, { ...gmail, password: 'Other-Pass-91!kL' });
    await setEntryIcon(db, id, 'data:image/png;base64,AAEC');
    await setEntryApps(db, id, [{ packageName: 'com.mail', signer: 'ab', name: 'Mail' }]);
    const before = await findEntry(db, id);

    await moveToDeleted(db, 'password', id, 5000);

    expect(await listEntries(db)).toEqual([]);
    expect(await listDeleted(db)).toEqual([{ id, kind: 'password', name: 'Gmail', deletedAt: 5000 }]);

    await restoreDeleted(db, id);

    expect(await findEntry(db, id)).toEqual(before);
    expect(await listDeleted(db)).toEqual([]);
  });

  it('brings cards and bank accounts back, and lists the newest first', async () => {
    const db = await openMigrated();
    await addCard(db, card);
    await addAccount(db, account);
    const before = { cards: await listCards(db), accounts: await listAccounts(db) };

    await moveToDeleted(db, 'card', before.cards[0].id, 1000);
    await moveToDeleted(db, 'account', before.accounts[0].id, 2000);

    expect({ cards: await listCards(db), accounts: await listAccounts(db) }).toEqual({ cards: [], accounts: [] });
    const deleted = await listDeleted(db);
    expect(deleted.map(({ name }) => name)).toEqual(['Everyday Bank', 'Travel']);

    for (const { id } of deleted) await restoreDeleted(db, id);

    expect({ cards: await listCards(db), accounts: await listAccounts(db) }).toEqual(before);
  });

  it('removes for good after 30 days, and not before', async () => {
    const db = await openMigrated();
    const { id } = await addEntry(db, gmail);
    await moveToDeleted(db, 'password', id, 1000);

    await forgetOldDeleted(db, 999 + 30 * DAY);
    expect(await listDeleted(db)).toHaveLength(1);

    await forgetOldDeleted(db, 1000 + 30 * DAY);
    expect(await listDeleted(db)).toEqual([]);
  });

  it('can be removed for good at once, one or all', async () => {
    const db = await openMigrated();
    const ids = [];
    for (const title of ['A', 'B', 'C']) ids.push((await addEntry(db, { ...gmail, title })).id);
    for (const id of ids) await moveToDeleted(db, 'password', id, 1000);

    await forgetDeleted(db, ids[1]);
    expect((await listDeleted(db)).map(({ name }) => name).sort()).toEqual(['A', 'C']);

    await forgetAllDeleted(db);
    expect(await listDeleted(db)).toEqual([]);
  });

  it('survives restoring a backup, except for what the backup brings back', async () => {
    const db = await openMigrated();
    const inBackup = await addEntry(db, gmail);
    const other = await addEntry(db, { ...gmail, title: 'Other' });
    await moveToDeleted(db, 'password', inBackup.id, 1000);
    await moveToDeleted(db, 'password', other.id, 1000);

    await replaceContents(db, { entries: [inBackup], cards: [], accounts: [] });

    expect((await listEntries(db)).map(({ title }) => title)).toEqual(['Gmail']);
    expect((await listDeleted(db)).map(({ name }) => name)).toEqual(['Other']);
  });

  it('works in a vault made before it existed', async () => {
    const db = await openMigrated();
    const { id } = await addEntry(db, gmail);
    await db.execAsync('DROP TABLE deleted; PRAGMA user_version = 7;');

    await migrate(db);
    await moveToDeleted(db, 'password', id);

    expect(await listDeleted(db)).toHaveLength(1);
  });

  it('ignores an id it does not know', async () => {
    const db = await openMigrated();
    await moveToDeleted(db, 'password', 'nope');
    await restoreDeleted(db, 'nope');
    expect([await listEntries(db), await listDeleted(db)]).toEqual([[], []]);
  });

  it.each([
    [0, 30],
    [1, 30],
    [DAY, 29],
    [29.5 * DAY, 1],
    [31 * DAY, 1],
  ])('counts the days left after %d ms as %d', (passed, days) => expect(countDaysLeft(1000, 1000 + passed)).toBe(days));
});
