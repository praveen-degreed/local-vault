import * as SecureStore from 'expo-secure-store';

const KEY = 'drive.pending';

/** Remembers across restarts that the Drive backup is behind the vault. It holds no vault data. */
export async function markDriveBackupPending(): Promise<void> {
  await SecureStore.setItemAsync(KEY, '1');
}

export async function isDriveBackupPending(): Promise<boolean> {
  return (await SecureStore.getItemAsync(KEY)) === '1';
}

export async function clearDriveBackupPending(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
