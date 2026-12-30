import { Directory, File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';

import type { Update } from './release';

const FLAG_GRANT_READ_URI_PERMISSION = 1;

const getFolder = () => new Directory(Paths.cache, 'updates');

/** Removes downloaded updates, so an installed one does not keep taking space. */
export function clearDownloads() {
  const folder = getFolder();
  if (folder.exists) folder.delete();
}

/** Downloads an update, or uses the copy that is already there. Reports progress from 0 to 1. */
export async function downloadUpdate(update: Update, onProgress: (share: number) => void): Promise<File> {
  const file = new File(getFolder(), `LocalVault-${update.version}.apk`);
  if (file.exists && file.size === update.size) return file;

  clearDownloads();
  getFolder().create({ intermediates: true });
  const task = File.createDownloadTask(update.url, file, {
    onProgress: ({ bytesWritten }) => onProgress(Math.min(1, bytesWritten / update.size)),
  });
  await task.downloadAsync();
  if (!file.exists || file.size !== update.size) {
    clearDownloads();
    throw new Error('The download is incomplete');
  }
  return file;
}

/**
 * Hands the file to Android's installer, which asks the person to confirm. Android itself refuses a
 * file that is damaged or not signed with the same key as the installed app.
 */
export async function openInstaller(file: File): Promise<void> {
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: file.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: FLAG_GRANT_READ_URI_PERMISSION,
  });
}
