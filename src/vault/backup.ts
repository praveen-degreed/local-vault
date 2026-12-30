import { CATEGORIES, type AppLink, type Entry, type ExtraField, type PastPassword } from './entry';

/** Thrown when decrypted backup contents are not a list of entries this app understands. */
export class UnreadableBackupError extends Error {
  constructor(reason: string) {
    super(`The backup cannot be read: ${reason}`);
    this.name = 'UnreadableBackupError';
  }
}

const TEXT_FIELDS = ['id', 'title', 'username', 'password', 'website', 'notes', 'color'] as const;

/** A downloaded icon is at most 200 KB, which is about 270,000 characters once encoded. */
const MAX_ICON_LENGTH = 300_000;
const ICON_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;

/**
 * The plain contents of a backup, before encryption.
 * Version 2 holds extra fields or past passwords. An app that only knows version 1 would drop them without a word, so it
 * must refuse the file; a vault with neither still writes version 1, which every app version can read.
 */
export function serializeBackup(entries: Entry[], now: number): string {
  const version = entries.some((entry) => entry.extras.length > 0 || entry.history.length > 0) ? 2 : 1;
  return JSON.stringify({ version, exportedAt: now, entries });
}

function toExtras(value: unknown, position: number): ExtraField[] {
  if (!Array.isArray(value)) throw new UnreadableBackupError(`entry ${position} has unreadable extra fields`);
  return value.map((item: Partial<ExtraField> | null) => {
    if (typeof item?.name !== 'string' || typeof item.value !== 'string' || typeof item.secret !== 'boolean') {
      throw new UnreadableBackupError(`entry ${position} has an unreadable extra field`);
    }
    return { name: item.name, value: item.value, secret: item.secret };
  });
}

function toHistory(value: unknown, position: number): PastPassword[] {
  if (!Array.isArray(value)) throw new UnreadableBackupError(`entry ${position} has an unreadable history`);
  return value.map((item: Partial<PastPassword> | null) => {
    if (typeof item?.name !== 'string' || typeof item.value !== 'string' || typeof item.replacedAt !== 'number') {
      throw new UnreadableBackupError(`entry ${position} has an unreadable past password`);
    }
    return { name: item.name, value: item.value, replacedAt: item.replacedAt };
  });
}

function toApps(value: unknown, position: number): AppLink[] {
  if (!Array.isArray(value)) throw new UnreadableBackupError(`entry ${position} has unreadable apps`);
  return value.map((item: Partial<AppLink> | null) => {
    if (typeof item?.packageName !== 'string' || typeof item.signer !== 'string' || typeof item.name !== 'string') {
      throw new UnreadableBackupError(`entry ${position} has an unreadable app`);
    }
    return { packageName: item.packageName, signer: item.signer, name: item.name };
  });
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
  const icon = raw.icon ?? null;
  if (icon !== null && (typeof icon !== 'string' || icon.length > MAX_ICON_LENGTH || !ICON_PATTERN.test(icon))) {
    throw new UnreadableBackupError(`entry ${position} has an icon that is not an image`);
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
    // Missing in backups made before extra fields existed.
    extras: toExtras(raw.extras ?? [], position),
    website: raw.website as string,
    notes: raw.notes as string,
    category: raw.category as Entry['category'],
    color: raw.color as string,
    icon,
    history: toHistory(raw.history ?? [], position),
    // Missing in backups made before autofill. An older app that drops them only asks for the app again.
    apps: toApps(raw.apps ?? [], position),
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
  if (backup.version !== 1 && backup.version !== 2) throw new UnreadableBackupError('it was made by a newer version of the app');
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
