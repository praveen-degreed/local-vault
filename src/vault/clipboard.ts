import * as Clipboard from 'expo-clipboard';

let clearTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Copies a secret, marked sensitive so Android hides it in the clipboard preview, and clears it
 * after `seconds` if it is still what the clipboard holds.
 */
export async function copySecret(text: string, seconds: number): Promise<void> {
  await Clipboard.setStringAsync(text, { android: { isSensitive: true } });

  clearTimeout(clearTimer);
  clearTimer = setTimeout(() => void clearIfUnchanged(text), seconds * 1000);
}

async function clearIfUnchanged(text: string): Promise<void> {
  try {
    if ((await Clipboard.getStringAsync()) === text) await Clipboard.setStringAsync('');
  } catch {
    // Android refuses clipboard access while the app is in the background. Nothing to do then.
  }
}
