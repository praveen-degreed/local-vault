import { bytesToHex } from '@noble/hashes/utils.js';
import * as SQLite from 'expo-sqlite';

import { migrate } from './entries';

const DATABASE_NAME = 'vault.db';

/** Thrown when this app build has no SQLCipher, so a database would be stored unencrypted. */
export class EncryptionUnavailableError extends Error {
  constructor() {
    super('This build cannot encrypt the vault. Rebuild the app with SQLCipher enabled.');
    this.name = 'EncryptionUnavailableError';
  }
}

/** Thrown when the key does not open the existing database file. */
export class WrongVaultKeyError extends Error {
  constructor() {
    super('The vault key does not open this vault');
    this.name = 'WrongVaultKeyError';
  }
}

/**
 * Opens the encrypted vault file with the 256-bit vault key, creating it on first use.
 * Refuses to continue when the build lacks SQLCipher, because SQLite would then silently ignore the key.
 */
export async function openVaultDatabase(vaultKey: Uint8Array): Promise<SQLite.SQLiteDatabase> {
  // The autofill screen opens the vault on its own, maybe while the app still has it open. A shared connection
  // would be handed over already unlocked, so each opening gets its own.
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME, { useNewConnection: true });
  try {
    const cipher = await db.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
    if (cipher == null) throw new EncryptionUnavailableError();

    await db.execAsync(`PRAGMA key = "x'${bytesToHex(vaultKey)}'"`);
    try {
      await db.getFirstAsync('SELECT count(*) FROM sqlite_master');
    } catch {
      throw new WrongVaultKeyError();
    }
    await migrate(db);
    return db;
  } catch (error) {
    await db.closeAsync();
    throw error;
  }
}

/** Removes the vault file from the phone. The database must be closed first. */
export function deleteVaultDatabase(): Promise<void> {
  return SQLite.deleteDatabaseAsync(DATABASE_NAME);
}
