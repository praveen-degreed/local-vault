import { CATEGORIES, type Entry } from './entry';

/** Thrown when decrypted backup contents are not a list of entries this app understands. */
export class UnreadableBackupError extends Error {
  constructor(reason: string) {
    super(`The backup cannot be read: ${reason}`);
    this.name = 'UnreadableBackupError';
  }
}

const TEXT_FIELDS = ['id', 'title', 'username', 'password', 'website', 'notes', 'color'] as const;

/** The plain contents of a backup, before encryption. */
export function serializeBackup(entries: Entry[], now: number): string {
  return JSON.stringify({ version: 1, exportedAt: now, entries });
}

function toEntry(value: unknown, position: number): Entry {
  if (typeof value !== 'object' || value === null) throw new UnreadableBackupError(`entry ${position} is not an entry`);
  const raw = value as Record<string, unknown>;

  for (const field of TEXT_FIELDS) {
    if (typeof raw[field] !== 'string') throw new UnreadableBackupError(`entry ${position} has no ${field}`);
  }
  if (!CATEGORIES.includes(raw.category as Entry['category'])) {
    throw new UnreadableBackupError(`entry ${position} has an unknown category`);
  }
  if (typeof raw.createdAt !== 'number' || typeof raw.updatedAt !== 'number') {
    throw new UnreadableBackupError(`entry ${position} has no dates`);
  }
  // Copy only the known fields, so nothing unexpected from a file reaches the vault.
  return {
    id: raw.id as string,
    title: raw.title as string,
    username: raw.username as string,
    password: raw.password as string,
    website: raw.website as string,
    notes: raw.notes as string,
    category: raw.category as Entry['category'],
    color: raw.color as string,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

/** Reads decrypted backup contents back into entries, checking every field. */
export function parseBackup(contents: string): Entry[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch {
    throw new UnreadableBackupError('it is not valid');
  }
  const backup = parsed as { version?: unknown; entries?: unknown };
  if (typeof backup !== 'object' || backup === null) throw new UnreadableBackupError('it is not valid');
  if (backup.version !== 1) throw new UnreadableBackupError('it was made by a newer version of the app');
  if (!Array.isArray(backup.entries)) throw new UnreadableBackupError('it has no entries');

  const entries = backup.entries.map((entry, index) => toEntry(entry, index + 1));
  if (new Set(entries.map((entry) => entry.id)).size !== entries.length) {
    throw new UnreadableBackupError('two entries share an id');
  }
  return entries;
}

/** LocalVault-backup-2026-12-27.lvbackup */
export function nameBackupFile(now: number): string {
  return `LocalVault-backup-${new Date(now).toISOString().slice(0, 10)}.lvbackup`;
}
