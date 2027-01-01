import { bytesToHex } from '@noble/hashes/utils.js';

import { randomBytes } from '@/crypto/random';

import type { AppLink, Entry, EntryInput } from './entry';
import { recordChanges } from './history';

type SqlValue = string | number | null;

/** The part of a SQLite connection this module needs. expo-sqlite's database satisfies it. */
export type SqlDatabase = {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: SqlValue[]): Promise<unknown>;
  getAllAsync<T>(sql: string, params: SqlValue[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params: SqlValue[]): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

const SCHEMA_VERSION = 8;

/** A row as stored: the extra fields, the history and the linked apps are kept as JSON text. */
type EntryRow = Omit<Entry, 'extras' | 'history' | 'apps'> & { extras: string; history: string; apps: string };

const toEntry = (row: EntryRow): Entry => ({
  ...row,
  extras: JSON.parse(row.extras),
  history: JSON.parse(row.history),
  apps: JSON.parse(row.apps),
});

const COLUMNS = `id, title, username, password, extras, website, notes, category, color, icon, history, apps,
  created_at AS createdAt, updated_at AS updatedAt`;

/** Creates or upgrades the tables. Safe to run on every unlock. */
export async function migrate(db: SqlDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;

  // Table and version change together, so a failed upgrade leaves the old version in place.
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS entries (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        username TEXT NOT NULL,
        password TEXT NOT NULL,
        website TEXT NOT NULL,
        notes TEXT NOT NULL,
        category TEXT NOT NULL,
        color TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    // Version 2 added the downloaded site icon.
    if (version < 2) await db.execAsync('ALTER TABLE entries ADD COLUMN icon TEXT');
    // Version 3 added extra fields.
    if (version < 3) await db.execAsync("ALTER TABLE entries ADD COLUMN extras TEXT NOT NULL DEFAULT '[]'");
    // Version 4 added past passwords.
    if (version < 4) await db.execAsync("ALTER TABLE entries ADD COLUMN history TEXT NOT NULL DEFAULT '[]'");
    // Version 5 added the apps an entry is filled into.
    if (version < 5) await db.execAsync("ALTER TABLE entries ADD COLUMN apps TEXT NOT NULL DEFAULT '[]'");
    // Version 6 added bank cards.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS cards (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        kind TEXT NOT NULL,
        number TEXT NOT NULL,
        holder TEXT NOT NULL,
        expiry TEXT NOT NULL,
        code TEXT NOT NULL,
        notes TEXT NOT NULL,
        color TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    // Version 7 added bank accounts.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY NOT NULL,
        bank TEXT NOT NULL,
        holder TEXT NOT NULL,
        number TEXT NOT NULL,
        ifsc TEXT NOT NULL,
        branch TEXT NOT NULL,
        kind TEXT NOT NULL,
        upi TEXT NOT NULL,
        color TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    // Version 8 keeps what was deleted for a while. `content` is the whole item as JSON text.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS deleted (
        id TEXT PRIMARY KEY NOT NULL,
        kind TEXT NOT NULL,
        name TEXT NOT NULL,
        content TEXT NOT NULL,
        deleted_at INTEGER NOT NULL
      );
    `);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}

/** Every entry, alphabetical by title without regard to case. */
export async function listEntries(db: SqlDatabase): Promise<Entry[]> {
  const rows = await db.getAllAsync<EntryRow>(`SELECT ${COLUMNS} FROM entries ORDER BY title COLLATE NOCASE, id`, []);
  return rows.map(toEntry);
}

export async function findEntry(db: SqlDatabase, id: string): Promise<Entry | null> {
  const row = await db.getFirstAsync<EntryRow>(`SELECT ${COLUMNS} FROM entries WHERE id = ?`, [id]);
  return row == null ? null : toEntry(row);
}

export function insertEntry(db: SqlDatabase, entry: Entry): Promise<unknown> {
  return db.runAsync(
    `INSERT INTO entries (id, title, username, password, extras, website, notes, category, color, icon, history, apps,
       created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.id,
      entry.title,
      entry.username,
      entry.password,
      JSON.stringify(entry.extras),
      entry.website,
      entry.notes,
      entry.category,
      entry.color,
      entry.icon,
      JSON.stringify(entry.history),
      JSON.stringify(entry.apps),
      entry.createdAt,
      entry.updatedAt,
    ],
  );
}

const createEntry = (input: EntryInput, now: number): Entry => ({
  ...input,
  id: bytesToHex(randomBytes(16)),
  icon: null,
  history: [],
  apps: [],
  createdAt: now,
  updatedAt: now,
});

export async function addEntry(db: SqlDatabase, input: EntryInput, now = Date.now()): Promise<Entry> {
  const entry = createEntry(input, now);
  await insertEntry(db, entry);
  return entry;
}

/** Adds many entries, all or nothing. */
export async function addEntries(db: SqlDatabase, inputs: EntryInput[], now = Date.now()): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const input of inputs) await insertEntry(db, createEntry(input, now));
  });
}

/**
 * Replaces the fields of an existing entry. Returns null when the id is unknown.
 * A downloaded icon is kept only while the website stays the same. Replaced passwords go to the history.
 */
export async function updateEntry(
  db: SqlDatabase,
  id: string,
  input: EntryInput,
  now = Date.now(),
): Promise<Entry | null> {
  const before = await findEntry(db, id);
  if (before == null) return null;
  await db.runAsync(
    `UPDATE entries SET title = ?, username = ?, password = ?, extras = ?, website = ?, notes = ?, category = ?, color = ?,
       icon = CASE WHEN website = ? THEN icon ELSE NULL END, history = ?, updated_at = ? WHERE id = ?`,
    [
      input.title,
      input.username,
      input.password,
      JSON.stringify(input.extras),
      input.website,
      input.notes,
      input.category,
      input.color,
      input.website,
      JSON.stringify(recordChanges(before, input, before.history, now)),
      now,
      id,
    ],
  );
  return findEntry(db, id);
}

/** Saves or clears the downloaded icon of an entry. It does not count as an edit of the entry. */
export async function setEntryIcon(db: SqlDatabase, id: string, icon: string | null): Promise<void> {
  await db.runAsync('UPDATE entries SET icon = ? WHERE id = ?', [icon, id]);
}

/** Sets the apps an entry is filled into. It does not count as an edit of the entry. */
export async function setEntryApps(db: SqlDatabase, id: string, apps: AppLink[]): Promise<void> {
  await db.runAsync('UPDATE entries SET apps = ? WHERE id = ?', [JSON.stringify(apps), id]);
}

/** Forgets the past passwords of an entry. */
export async function clearHistory(db: SqlDatabase, id: string): Promise<void> {
  await db.runAsync("UPDATE entries SET history = '[]' WHERE id = ?", [id]);
}

export async function deleteEntry(db: SqlDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM entries WHERE id = ?', [id]);
}
