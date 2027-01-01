import { ACCOUNT_KINDS, type BankAccount } from './bank-account';
import { CARD_KINDS, type BankCard } from './bank-card';
import type { VaultContents } from './contents';
import { CATEGORIES, type AppLink, type Entry, type ExtraField, type PastPassword } from './entry';

/** Thrown when decrypted backup contents are not something this app understands. */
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
 * must refuse the file. Version 3 holds bank cards and version 4 bank accounts, for the same reason. A vault with none
 * of these still writes version 1, which every app version can read.
 */
export function serializeBackup({ entries, cards, accounts }: VaultContents, now: number): string {
  if (accounts.length > 0) return JSON.stringify({ version: 4, exportedAt: now, entries, cards, accounts });
  if (cards.length > 0) return JSON.stringify({ version: 3, exportedAt: now, entries, cards });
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

const CARD_TEXT_FIELDS = ['id', 'name', 'holder', 'expiry', 'code', 'notes', 'color'] as const;

function toCard(value: unknown, position: number): BankCard {
  if (typeof value !== 'object' || value === null) throw new UnreadableBackupError(`card ${position} is not a card`);
  const raw = value as Record<string, unknown>;

  for (const field of CARD_TEXT_FIELDS) {
    if (typeof raw[field] !== 'string') throw new UnreadableBackupError(`card ${position} has no ${field}`);
  }
  if (typeof raw.number !== 'string' || !/^\d+$/.test(raw.number)) {
    throw new UnreadableBackupError(`card ${position} has no number`);
  }
  if (!CARD_KINDS.includes(raw.kind as BankCard['kind'])) {
    throw new UnreadableBackupError(`card ${position} is of an unknown kind`);
  }
  if (typeof raw.createdAt !== 'number' || typeof raw.updatedAt !== 'number') {
    throw new UnreadableBackupError(`card ${position} has no dates`);
  }
  return {
    id: raw.id as string,
    name: raw.name as string,
    kind: raw.kind as BankCard['kind'],
    number: raw.number,
    holder: raw.holder as string,
    expiry: raw.expiry as string,
    code: raw.code as string,
    notes: raw.notes as string,
    color: raw.color as string,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

const ACCOUNT_TEXT_FIELDS = ['id', 'bank', 'holder', 'ifsc', 'branch', 'upi', 'color'] as const;

function toAccount(value: unknown, position: number): BankAccount {
  if (typeof value !== 'object' || value === null) throw new UnreadableBackupError(`account ${position} is not an account`);
  const raw = value as Record<string, unknown>;

  for (const field of ACCOUNT_TEXT_FIELDS) {
    if (typeof raw[field] !== 'string') throw new UnreadableBackupError(`account ${position} has no ${field}`);
  }
  if (typeof raw.number !== 'string' || !/^\d+$/.test(raw.number)) {
    throw new UnreadableBackupError(`account ${position} has no number`);
  }
  if (!ACCOUNT_KINDS.includes(raw.kind as BankAccount['kind'])) {
    throw new UnreadableBackupError(`account ${position} is of an unknown kind`);
  }
  if (typeof raw.createdAt !== 'number' || typeof raw.updatedAt !== 'number') {
    throw new UnreadableBackupError(`account ${position} has no dates`);
  }
  return {
    id: raw.id as string,
    bank: raw.bank as string,
    holder: raw.holder as string,
    number: raw.number,
    ifsc: raw.ifsc as string,
    branch: raw.branch as string,
    kind: raw.kind as BankAccount['kind'],
    upi: raw.upi as string,
    color: raw.color as string,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

const hasSharedId = (items: { id: string }[]) => new Set(items.map(({ id }) => id)).size !== items.length;

/** Reads decrypted backup contents back into what the vault held, checking every field. */
export function parseBackup(contents: string): VaultContents {
  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch {
    throw new UnreadableBackupError('it is not valid');
  }
  const backup = parsed as { version?: unknown; entries?: unknown; cards?: unknown; accounts?: unknown };
  if (typeof backup !== 'object' || backup === null) throw new UnreadableBackupError('it is not valid');
  if (![1, 2, 3, 4].includes(backup.version as number)) {
    throw new UnreadableBackupError('it was made by a newer version of the app');
  }
  if (!Array.isArray(backup.entries)) throw new UnreadableBackupError('it has no entries');

  const entries = backup.entries.map((entry, index) => toEntry(entry, index + 1));
  if (hasSharedId(entries)) throw new UnreadableBackupError('two entries share an id');

  // Missing in backups of a vault without cards.
  const rawCards = backup.cards ?? [];
  if (!Array.isArray(rawCards)) throw new UnreadableBackupError('it has unreadable cards');
  const cards = rawCards.map((card, index) => toCard(card, index + 1));
  if (hasSharedId(cards)) throw new UnreadableBackupError('two cards share an id');

  // Missing in backups of a vault without bank accounts.
  const rawAccounts = backup.accounts ?? [];
  if (!Array.isArray(rawAccounts)) throw new UnreadableBackupError('it has unreadable bank accounts');
  const accounts = rawAccounts.map((account, index) => toAccount(account, index + 1));
  if (hasSharedId(accounts)) throw new UnreadableBackupError('two bank accounts share an id');
  return { entries, cards, accounts };
}

/** LocalVault-backup-2026-12-27.lvbackup */
export function nameBackupFile(now: number): string {
  return `LocalVault-backup-${new Date(now).toISOString().slice(0, 10)}.lvbackup`;
}
