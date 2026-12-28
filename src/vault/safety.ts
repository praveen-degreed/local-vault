import type { Entry } from './entry';
import { rateStrength } from './strength';

export type Problem = 'weak' | 'reused';

export type SafetyReport = {
  /** 0 to 100: the share of entries with no problem. Null when the vault is empty. */
  score: number | null;
  /** Entries that need a new password, with why and which ones. Weak ones first, then by title. */
  toFix: { entry: Entry; problems: Problem[]; names: string[] }[];
};

/** The passwords of an entry worth judging. An extra made of digits is a PIN, which cannot be made strong. */
function listPasswords(entry: Entry): { name: string; value: string }[] {
  const extras = entry.extras.filter((extra) => extra.secret && !/^\d+$/.test(extra.value));
  return [{ name: 'Password', value: entry.password }, ...extras];
}

/** Finds passwords that are easy to guess or used more than once, in one entry or across entries. */
export function assessVault(entries: Entry[]): SafetyReport {
  if (entries.length === 0) return { score: null, toFix: [] };

  const uses = new Map<string, number>();
  for (const { value } of entries.flatMap(listPasswords)) uses.set(value, (uses.get(value) ?? 0) + 1);

  const isWeak = (value: string) => rateStrength(value).score <= 2;
  const isReused = (value: string) => (uses.get(value) ?? 0) > 1;

  const toFix = entries
    .map((entry) => {
      const passwords = listPasswords(entry);
      const problems: Problem[] = [];
      if (passwords.some(({ value }) => isWeak(value))) problems.push('weak');
      if (passwords.some(({ value }) => isReused(value))) problems.push('reused');
      const names = passwords.filter(({ value }) => isWeak(value) || isReused(value)).map(({ name }) => name);
      return { entry, problems, names };
    })
    .filter((item) => item.problems.length > 0)
    .sort(
      (a, b) =>
        Number(b.problems.includes('weak')) - Number(a.problems.includes('weak')) ||
        a.entry.title.localeCompare(b.entry.title),
    );

  const safe = entries.length - toFix.length;
  return { score: Math.round((safe / entries.length) * 100), toFix };
}

export function describeProblems(problems: Problem[]): string {
  if (problems.length === 2) return 'Easy to guess and used more than once';
  return problems[0] === 'weak' ? 'Easy to guess' : 'Used more than once';
}
