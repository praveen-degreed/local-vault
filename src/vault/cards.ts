import { bytesToHex } from '@noble/hashes/utils.js';

import { randomBytes } from '@/crypto/random';

import type { BankCard, BankCardInput } from './bank-card';
import type { SqlDatabase } from './entries';

const COLUMNS = 'id, name, kind, number, holder, expiry, code, notes, color, created_at AS createdAt, updated_at AS updatedAt';

/** Every bank card, alphabetical by name without regard to case. */
export function listCards(db: SqlDatabase): Promise<BankCard[]> {
  return db.getAllAsync<BankCard>(`SELECT ${COLUMNS} FROM cards ORDER BY name COLLATE NOCASE, id`, []);
}

export async function insertCard(db: SqlDatabase, card: BankCard): Promise<void> {
  await db.runAsync(
    `INSERT INTO cards (id, name, kind, number, holder, expiry, code, notes, color, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      card.id,
      card.name,
      card.kind,
      card.number,
      card.holder,
      card.expiry,
      card.code,
      card.notes,
      card.color,
      card.createdAt,
      card.updatedAt,
    ],
  );
}

export function addCard(db: SqlDatabase, input: BankCardInput, now = Date.now()): Promise<void> {
  return insertCard(db, { ...input, id: bytesToHex(randomBytes(16)), createdAt: now, updatedAt: now });
}

export async function updateCard(db: SqlDatabase, id: string, input: BankCardInput, now = Date.now()): Promise<void> {
  await db.runAsync(
    `UPDATE cards SET name = ?, kind = ?, number = ?, holder = ?, expiry = ?, code = ?, notes = ?, color = ?, updated_at = ?
     WHERE id = ?`,
    [input.name, input.kind, input.number, input.holder, input.expiry, input.code, input.notes, input.color, now, id],
  );
}

export async function deleteCard(db: SqlDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM cards WHERE id = ?', [id]);
}
