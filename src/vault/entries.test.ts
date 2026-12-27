import { addEntry, deleteEntry, findEntry, listEntries, migrate, replaceAllEntries, updateEntry } from './entries';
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

    expect(await findEntry(db, saved.id)).toEqual({ ...gmail, id: saved.id, createdAt: 1000, updatedAt: 1000 });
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
    const restored: Entry[] = [{ ...gmail, title: 'Restored', id: 'r1', createdAt: 5, updatedAt: 6 }];

    await replaceAllEntries(db, restored);

    expect(await listEntries(db)).toEqual(restored);
  });

  it('keeps the old vault when a restore fails part way', async () => {
    const db = await openMigrated();
    const kept = await addEntry(db, gmail);
    const duplicate: Entry = { ...gmail, id: 'same', createdAt: 1, updatedAt: 1 };

    await expect(replaceAllEntries(db, [duplicate, duplicate])).rejects.toThrow();

    expect((await listEntries(db)).map((entry) => entry.id)).toEqual([kept.id]);
  });
});
