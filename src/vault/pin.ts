import { unwrapVaultKeyWithPin, WrongPasswordError, type Envelope } from '@/crypto/envelope';

/** Wrong PINs allowed in a row. The one after that removes the PIN, and only the master password opens the vault. */
export const PIN_TRIES = 5;
export const PIN_MIN_LENGTH = 6;
export const PIN_MAX_LENGTH = 8;

function isRun(pin: string, step: number): boolean {
  for (let i = 1; i < pin.length; i++) {
    if (pin.charCodeAt(i) - pin.charCodeAt(i - 1) !== step) return false;
  }
  return true;
}

/** Why a PIN cannot be used, as a sentence for the person; null when it is fine. */
export function findPinProblem(pin: string): string | null {
  if (!/^\d*$/.test(pin)) return 'Use digits only.';
  if (pin.length < PIN_MIN_LENGTH) return `Use at least ${PIN_MIN_LENGTH} digits.`;
  if (pin.length > PIN_MAX_LENGTH) return `Use at most ${PIN_MAX_LENGTH} digits.`;
  if (isRun(pin, 0)) return 'Do not repeat one digit.';
  if (isRun(pin, 1) || isRun(pin, -1)) return 'Do not use digits in a row, like 123456.';
  return null;
}

/** Where the PIN-wrapped key and its count of wrong tries are kept. */
export type PinStore = {
  loadEnvelope(): Promise<Envelope | null>;
  loadFailures(): Promise<number>;
  saveFailures(failures: number): Promise<void>;
  /** Deletes the PIN-wrapped key and the count. */
  clear(): Promise<void>;
};

export type PinResult =
  | { outcome: 'unlocked'; vaultKey: Uint8Array }
  | { outcome: 'wrong'; triesLeft: number }
  /** Too many wrong tries: the PIN is gone. Also the answer when no PIN is set. */
  | { outcome: 'removed' };

/**
 * Tries a PIN. The try is counted and saved before the PIN is checked, so closing the app
 * in the middle of a check cannot give a free guess.
 */
export async function tryPin(store: PinStore, pin: string): Promise<PinResult> {
  const envelope = await store.loadEnvelope();
  if (envelope == null) return { outcome: 'removed' };

  const failures = (await store.loadFailures()) + 1;
  if (failures > PIN_TRIES) {
    await store.clear();
    return { outcome: 'removed' };
  }
  await store.saveFailures(failures);

  try {
    const vaultKey = await unwrapVaultKeyWithPin(pin, envelope);
    await store.saveFailures(0);
    return { outcome: 'unlocked', vaultKey };
  } catch (error) {
    if (!(error instanceof WrongPasswordError)) throw error;
    if (failures >= PIN_TRIES) {
      await store.clear();
      return { outcome: 'removed' };
    }
    return { outcome: 'wrong', triesLeft: PIN_TRIES - failures };
  }
}
