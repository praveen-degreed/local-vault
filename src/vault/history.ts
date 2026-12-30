import type { Entry, EntryInput, PastPassword } from './entry';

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

/** When the main password was last replaced, or when the entry was made if it never was. */
export function getPasswordChangedAt({ history, createdAt }: Pick<Entry, 'history' | 'createdAt'>): number {
  return history.find((past) => past.name === MAIN_PASSWORD_NAME)?.replacedAt ?? createdAt;
}

const DAY = 24 * 60 * 60 * 1000;
const UNITS = [
  { name: 'year', days: 365 },
  { name: 'month', days: 30 },
  { name: 'week', days: 7 },
  { name: 'day', days: 1 },
];

/** How long ago something happened, in the largest unit that fits: "Today", "3 weeks ago". */
export function describeAge(at: number, now: number): string {
  const days = Math.floor((now - at) / DAY);
  const unit = UNITS.find((candidate) => days >= candidate.days);
  if (unit == null) return 'Today';
  const count = Math.floor(days / unit.days);
  return `${count} ${unit.name}${count === 1 ? '' : 's'} ago`;
}
