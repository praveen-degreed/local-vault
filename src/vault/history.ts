import type { EntryInput, PastPassword } from './entry';

/** Past passwords kept per password name, newest first. Banks that forbid reuse look back three to five. */
export const HISTORY_LIMIT = 5;

const MAIN_PASSWORD_NAME = 'Password';

type Passwords = Pick<EntryInput, 'password' | 'extras'>;

function listSecrets({ password, extras }: Passwords): { name: string; value: string }[] {
  return [{ name: MAIN_PASSWORD_NAME, value: password }, ...extras.filter((extra) => extra.secret)];
}

/**
 * The history of an entry after an edit: every secret value that is no longer in the entry is added.
 * Renaming a password or changing anything else adds nothing.
 */
export function recordChanges(before: Passwords, after: Passwords, history: PastPassword[], now: number): PastPassword[] {
  const kept = new Set(listSecrets(after).map((secret) => secret.value));
  const replaced = listSecrets(before).filter((secret) => secret.value !== '' && !kept.has(secret.value));
  if (replaced.length === 0) return history;

  const added = replaced.map(({ name, value }) => ({ name, value, replacedAt: now }));
  const counts = new Map<string, number>();
  return [...added, ...history].filter(({ name }) => {
    const count = (counts.get(name) ?? 0) + 1;
    counts.set(name, count);
    return count <= HISTORY_LIMIT;
  });
}
