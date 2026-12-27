import { getWaitMs, NO_ATTEMPTS, recordFailure, type Attempts } from './backoff';
import { findMasterPasswordProblem, rateStrength } from './strength';

function failTimes(count: number, now: number): Attempts {
  let attempts = NO_ATTEMPTS;
  for (let i = 0; i < count; i++) attempts = recordFailure(attempts, now);
  return attempts;
}

describe('wrong-password backoff', () => {
  it('allows the first four wrong tries without waiting', () => {
    expect(getWaitMs(failTimes(4, 1000), 1000)).toBe(0);
  });

  it('locks for 30 seconds on the fifth wrong try', () => {
    expect(getWaitMs(failTimes(5, 1000), 1000)).toBe(30_000);
  });

  it('doubles the wait on each further wrong try', () => {
    expect(getWaitMs(failTimes(6, 0), 0)).toBe(60_000);
    expect(getWaitMs(failTimes(7, 0), 0)).toBe(120_000);
  });

  it('never waits longer than an hour', () => {
    expect(getWaitMs(failTimes(40, 0), 0)).toBe(3_600_000);
  });

  it('counts the wait down as time passes and stops at zero', () => {
    const attempts = failTimes(5, 1000);

    expect(getWaitMs(attempts, 11_000)).toBe(20_000);
    expect(getWaitMs(attempts, 99_000)).toBe(0);
  });
});

describe('password strength', () => {
  it.each([
    ['', ''],
    ['hdfc1234', 'Weak'],
    ['admin123', 'Weak'],
    ['Password1!', 'Weak'],
    ['summer2020', 'Weak'],
    ['1234567890123456', 'Weak'],
    ['aaaaaaaaaaaaaaaa', 'Weak'],
    ['Sunny-Lake-48!rT', 'Strong'],
    ['correct horse battery staple', 'Strong'],
  ])('rates %p as %p', (password, label) => {
    expect(rateStrength(password).label).toBe(label);
  });

  it('rates a longer password of the same kind at least as high', () => {
    expect(rateStrength('kwmzpqhtyb').score).toBeLessThanOrEqual(rateStrength('kwmzpqhtybnrdfgl').score);
  });
});

describe('master password rules', () => {
  it('rejects a short password and says how long it must be', () => {
    expect(findMasterPasswordProblem('Tq9#vLm2')).toBe('Use at least 12 characters.');
  });

  it('rejects a long but guessable password', () => {
    expect(findMasterPasswordProblem('password12345')).toBe('Too easy to guess. Try four unrelated words.');
  });

  it('accepts a four-word passphrase', () => {
    expect(findMasterPasswordProblem('correct horse battery staple')).toBeNull();
  });
});
