import { deleteAccount, insertAccount, listAccounts } from './accounts';
import type { BankAccount } from './bank-account';
import type { BankCard } from './bank-card';
import { deleteCard, insertCard, listCards } from './cards';
import { deleteEntry, findEntry, insertEntry, type SqlDatabase } from './entries';
import type { Entry } from './entry';

/** How long something deleted can be brought back. */
export const KEPT_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export type DeletedKind = 'password' | 'card' | 'account';

/** Something deleted that can still be brought back. It holds no secret, only what is needed to recognise it. */
export type DeletedItem = { id: string; kind: DeletedKind; name: string; deletedAt: number };

/** The newest first. */
export function listDeleted(db: SqlDatabase): Promise<DeletedItem[]> {
  return db.getAllAsync<DeletedItem>(
    'SELECT id, kind, name, deleted_at AS deletedAt FROM deleted ORDER BY deleted_at DESC, id',
    [],
  );
}

async function keep(db: SqlDatabase, kind: DeletedKind, name: string, item: { id: string }, now: number) {
  await db.runAsync('INSERT INTO deleted (id, kind, name, content, deleted_at) VALUES (?, ?, ?, ?, ?)', [
    item.id,
    kind,
    name,
    JSON.stringify(item),
    now,
  ]);
}

/** Takes something out of the vault and keeps it aside, both or neither. Does nothing when the id is unknown. */
export function moveToDeleted(db: SqlDatabase, kind: DeletedKind, id: string, now = Date.now()): Promise<void> {
  return db.withTransactionAsync(async () => {
    if (kind === 'password') {
      const entry = await findEntry(db, id);
      if (entry == null) return;
      await keep(db, kind, entry.title, entry, now);
      await deleteEntry(db, id);
    } else if (kind === 'card') {
      const card = (await listCards(db)).find((candidate) => candidate.id === id);
      if (card == null) return;
      await keep(db, kind, card.name, card, now);
      await deleteCard(db, id);
    } else {
      const account = (await listAccounts(db)).find((candidate) => candidate.id === id);
      if (account == null) return;
      await keep(db, kind, account.bank, account, now);
      await deleteAccount(db, id);
    }
  });
}

/** Puts something deleted back in the vault as it was, both or neither. */
export function restoreDeleted(db: SqlDatabase, id: string): Promise<void> {
  return db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ kind: DeletedKind; content: string }>(
      'SELECT kind, content FROM deleted WHERE id = ?',
      [id],
    );
    if (row == null) return;
    if (row.kind === 'password') await insertEntry(db, JSON.parse(row.content) as Entry);
    else if (row.kind === 'card') await insertCard(db, JSON.parse(row.content) as BankCard);
    else await insertAccount(db, JSON.parse(row.content) as BankAccount);
    await forgetDeleted(db, id);
  });
}

/** Removes something deleted for good. */
export async function forgetDeleted(db: SqlDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM deleted WHERE id = ?', [id]);
}

/** Removes everything deleted for good. */
export async function forgetAllDeleted(db: SqlDatabase): Promise<void> {
  await db.runAsync('DELETE FROM deleted', []);
}

/** Removes for good what was deleted `KEPT_DAYS` ago or earlier. */
export async function forgetOldDeleted(db: SqlDatabase, now = Date.now()): Promise<void> {
  await db.runAsync('DELETE FROM deleted WHERE deleted_at <= ?', [now - KEPT_DAYS * DAY_MS]);
}

/** Whole days until something deleted is gone. The last day counts as one. */
export const countDaysLeft = (deletedAt: number, now: number) =>
  Math.max(1, Math.ceil((deletedAt + KEPT_DAYS * DAY_MS - now) / DAY_MS));
