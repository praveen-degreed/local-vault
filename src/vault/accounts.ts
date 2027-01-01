import { bytesToHex } from '@noble/hashes/utils.js';

import { randomBytes } from '@/crypto/random';

import type { BankAccount, BankAccountInput } from './bank-account';
import type { SqlDatabase } from './entries';

const COLUMNS =
  'id, bank, holder, number, ifsc, branch, kind, upi, color, created_at AS createdAt, updated_at AS updatedAt';

/** Every bank account, alphabetical by bank without regard to case. */
export function listAccounts(db: SqlDatabase): Promise<BankAccount[]> {
  return db.getAllAsync<BankAccount>(`SELECT ${COLUMNS} FROM accounts ORDER BY bank COLLATE NOCASE, id`, []);
}

export async function insertAccount(db: SqlDatabase, account: BankAccount): Promise<void> {
  await db.runAsync(
    `INSERT INTO accounts (id, bank, holder, number, ifsc, branch, kind, upi, color, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      account.id,
      account.bank,
      account.holder,
      account.number,
      account.ifsc,
      account.branch,
      account.kind,
      account.upi,
      account.color,
      account.createdAt,
      account.updatedAt,
    ],
  );
}

export function addAccount(db: SqlDatabase, input: BankAccountInput, now = Date.now()): Promise<void> {
  return insertAccount(db, { ...input, id: bytesToHex(randomBytes(16)), createdAt: now, updatedAt: now });
}

export async function updateAccount(db: SqlDatabase, id: string, input: BankAccountInput, now = Date.now()): Promise<void> {
  await db.runAsync(
    `UPDATE accounts SET bank = ?, holder = ?, number = ?, ifsc = ?, branch = ?, kind = ?, upi = ?, color = ?, updated_at = ?
     WHERE id = ?`,
    [input.bank, input.holder, input.number, input.ifsc, input.branch, input.kind, input.upi, input.color, now, id],
  );
}

export async function deleteAccount(db: SqlDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM accounts WHERE id = ?', [id]);
}
