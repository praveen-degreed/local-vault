import type { Entry } from './entry';
import { rateStrength } from './strength';

export type Problem = 'weak' | 'reused';

export type SafetyReport = {
  /** 0 to 100: the share of passwords with no problem. Null when the vault is empty. */
  score: number | null;
  /** Entries that need a new password, with why. Weak ones first, then by title. */
  toFix: { entry: Entry; problems: Problem[] }[];
};

/** Finds passwords that are easy to guess or used for more than one entry. */
export function assessVault(entries: Entry[]): SafetyReport {
  if (entries.length === 0) return { score: null, toFix: [] };

  const uses = new Map<string, number>();
  for (const entry of entries) uses.set(entry.password, (uses.get(entry.password) ?? 0) + 1);

  const toFix = entries
    .map((entry) => {
      const problems: Problem[] = [];
      if (rateStrength(entry.password).score <= 2) problems.push('weak');
      if ((uses.get(entry.password) ?? 0) > 1) problems.push('reused');
      return { entry, problems };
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
  if (problems.length === 2) return 'Easy to guess and used elsewhere';
  return problems[0] === 'weak' ? 'Easy to guess' : 'Used for another entry too';
}
