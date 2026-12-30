import type { BankCard } from './bank-card';
import { insertCard } from './cards';
import { insertEntry, type SqlDatabase } from './entries';
import type { Entry } from './entry';

/** Everything a vault holds, and so everything a backup has to hold. */
export type VaultContents = { entries: Entry[]; cards: BankCard[] };

/** Swaps the whole vault for the given contents, all or nothing. Used when restoring a backup. */
export function replaceContents(db: SqlDatabase, { entries, cards }: VaultContents): Promise<void> {
  return db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM entries', []);
    await db.runAsync('DELETE FROM cards', []);
    for (const entry of entries) await insertEntry(db, entry);
    for (const card of cards) await insertCard(db, card);
  });
}

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** "12 passwords and 2 cards", or only the passwords when there are no cards. */
export function describeContents({ entries, cards }: VaultContents): string {
  const passwords = count(entries.length, 'password');
  return cards.length === 0 ? passwords : `${passwords} and ${count(cards.length, 'card')}`;
}
