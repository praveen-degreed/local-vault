import { insertAccount } from './accounts';
import type { BankAccount } from './bank-account';
import type { BankCard } from './bank-card';
import { insertCard } from './cards';
import { forgetDeleted } from './deleted';
import { insertEntry, type SqlDatabase } from './entries';
import type { Entry } from './entry';

/** Everything a vault holds, and so everything a backup has to hold. */
export type VaultContents = { entries: Entry[]; cards: BankCard[]; accounts: BankAccount[] };

/**
 * Swaps the whole vault for the given contents, all or nothing. Used when restoring a backup.
 * What was deleted can still be brought back, except for what the backup already brings back.
 */
export function replaceContents(db: SqlDatabase, { entries, cards, accounts }: VaultContents): Promise<void> {
  return db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM entries', []);
    await db.runAsync('DELETE FROM cards', []);
    await db.runAsync('DELETE FROM accounts', []);
    for (const entry of entries) await insertEntry(db, entry);
    for (const card of cards) await insertCard(db, card);
    for (const account of accounts) await insertAccount(db, account);
    for (const { id } of [...entries, ...cards, ...accounts]) await forgetDeleted(db, id);
  });
}

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** "12 passwords, 2 cards and 1 bank account". Cards and accounts are left out when there are none. */
export function describeContents({ entries, cards, accounts }: VaultContents): string {
  const parts = [
    count(entries.length, 'password'),
    ...(cards.length > 0 ? [count(cards.length, 'card')] : []),
    ...(accounts.length > 0 ? [count(accounts.length, 'bank account')] : []),
  ];
  const last = parts.pop();
  return parts.length === 0 ? `${last}` : `${parts.join(', ')} and ${last}`;
}
