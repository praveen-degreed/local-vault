import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/**
 * Saves an encrypted backup where the person chooses. On Android they pick a folder and the file
 * is written there, so `saved` is certain. Elsewhere the share sheet takes the file, and whether
 * it was kept is not known. `cancelled` means nothing was written.
 */
export async function saveBackupFile(name: string, encrypted: string): Promise<'saved' | 'shared' | 'cancelled'> {
  if (Platform.OS === 'android') {
    let folder: Directory;
    try {
      folder = await Directory.pickDirectoryAsync();
    } catch {
      return 'cancelled';
    }
    await folder.createFile(name, 'application/octet-stream').write(encrypted);
    return 'saved';
  }

  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(encrypted);
  try {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/octet-stream', dialogTitle: 'Save your backup' });
    return 'shared';
  } finally {
    if (file.exists) file.delete();
  }
}

/** Lets the person pick a backup file and returns its text. Null when they cancel. */
export async function pickBackupFile(): Promise<{ name: string; text: string } | null> {
  const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
  if (result.canceled) return null;

  const asset = result.assets[0];
  const copy = new File(asset.uri);
  try {
    return { name: asset.name, text: await copy.text() };
  } finally {
    if (copy.exists) copy.delete();
  }
}
