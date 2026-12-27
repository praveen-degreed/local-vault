export type Strength = { score: 0 | 1 | 2 | 3 | 4; label: '' | 'Weak' | 'Fair' | 'Good' | 'Strong' };

const LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'] as const;

/** Passwords attackers try first. Matching is case-insensitive and ignores trailing digits and symbols. */
const COMMON = new Set([
  'password', 'passw0rd', 'qwerty', 'qwertyuiop', 'letmein', 'welcome', 'admin', 'administrator', 'iloveyou',
  'monkey', 'dragon', 'football', 'baseball', 'sunshine', 'princess', 'master', 'login', 'abc', 'abcd',
  'summer', 'winter', 'spring', 'autumn', 'india', 'secret', 'changeme', 'default', 'guest', 'root', 'user',
]);

const MASTER_MIN_LENGTH = 12;

function hasOnlyRepeatsOrDigits(password: string): boolean {
  return /^\d+$/.test(password) || new Set(password).size <= 2;
}

function isCommon(password: string): boolean {
  const core = password.toLowerCase().replace(/[^a-z]+$/, '');
  return COMMON.has(core) || COMMON.has(password.toLowerCase());
}

/** Rough guessing difficulty in bits: length times the size of the character set in use. */
function estimateBits(password: string): number {
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/\d/.test(password)) pool += 10;
  if (/[^a-zA-Z\d]/.test(password)) pool += 33;
  return password.length * Math.log2(Math.max(pool, 1));
}

export function rateStrength(password: string): Strength {
  if (password.length === 0) return { score: 0, label: '' };
  if (isCommon(password) || hasOnlyRepeatsOrDigits(password) || password.length < 8) {
    return { score: 1, label: 'Weak' };
  }
  const bits = estimateBits(password);
  const score = bits >= 80 ? 4 : bits >= 60 ? 3 : bits >= 45 ? 2 : 1;
  return { score, label: LABELS[score] };
}

/** Why a master password is not acceptable, or null when it is. */
export function findMasterPasswordProblem(password: string): string | null {
  if (password.length < MASTER_MIN_LENGTH) return `Use at least ${MASTER_MIN_LENGTH} characters.`;
  if (rateStrength(password).score < 3) return 'Too easy to guess. Try four unrelated words.';
  return null;
}
