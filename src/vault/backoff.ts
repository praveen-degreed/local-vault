/** Wrong-password history. Stored outside the vault so restarting the app does not reset it. */
export type Attempts = { failures: number; lockedUntil: number };

export const NO_ATTEMPTS: Attempts = { failures: 0, lockedUntil: 0 };

const FREE_TRIES = 5;
const FIRST_WAIT_MS = 30_000;
const LONGEST_WAIT_MS = 60 * 60_000;

/** The first four wrong tries cost nothing. The fifth locks for 30 s, and each one after doubles the wait. */
export function recordFailure(attempts: Attempts, now: number): Attempts {
  const failures = attempts.failures + 1;
  if (failures < FREE_TRIES) return { failures, lockedUntil: 0 };

  const wait = Math.min(FIRST_WAIT_MS * 2 ** (failures - FREE_TRIES), LONGEST_WAIT_MS);
  return { failures, lockedUntil: now + wait };
}

/** Milliseconds until another try is allowed; 0 when one is allowed now. */
export function getWaitMs(attempts: Attempts, now: number): number {
  return Math.max(0, attempts.lockedUntil - now);
}
