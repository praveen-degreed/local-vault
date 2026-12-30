import { File } from 'expo-file-system';

/** Far more than thousands of passwords need. A larger file is something else. */
const MAX_BYTES = 5 * 1024 * 1024;

export type PickedCsv = { text: string; deleteFile(): void };

/**
 * Lets the person pick a file of passwords and reads it where it is. The file is not encrypted, so the app never makes
 * a copy of it. Null when they cancel.
 */
export async function pickCsvFile(): Promise<PickedCsv | null> {
  // No filter on type: phones disagree about the type of a .csv file, and a wrong guess would hide it.
  const { result: file } = await File.pickFileAsync();
  if (file == null) return null;
  if (file.size > MAX_BYTES) throw new Error('The file is too large');
  return { text: await file.text(), deleteFile: () => file.delete() };
}
