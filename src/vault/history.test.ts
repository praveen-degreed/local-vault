import type { ExtraField, PastPassword } from './entry';
import { describeAge, getPasswordChangedAt, HISTORY_LIMIT, recordChanges } from './history';

const secret = (name: string, value: string): ExtraField => ({ name, value, secret: true });
const detail = (name: string, value: string): ExtraField => ({ name, value, secret: false });

describe('recordChanges', () => {
  it('keeps the replaced main password with the time it was replaced', () => {
    expect(recordChanges({ password: 'old', extras: [] }, { password: 'new', extras: [] }, [], 7)).toEqual([
      { name: 'Password', value: 'old', replacedAt: 7 },
    ]);
  });

  it('adds nothing when no password changed', () => {
    const history: PastPassword[] = [{ name: 'Password', value: 'older', replacedAt: 1 }];

    expect(recordChanges({ password: 'same', extras: [] }, { password: 'same', extras: [] }, history, 7)).toBe(history);
  });

  it('keeps a replaced or removed extra password under its own name', () => {
    const before = { password: 'p', extras: [secret('Profile password', 'a'), secret('PIN', '4829')] };
    const after = { password: 'p', extras: [secret('Profile password', 'b')] };

    expect(recordChanges(before, after, [], 7).map((past) => [past.name, past.value])).toEqual([
      ['Profile password', 'a'],
      ['PIN', '4829'],
    ]);
  });

  it('adds nothing when an extra password is only renamed or reordered', () => {
    const before = { password: 'p', extras: [secret('Profile password', 'a'), secret('PIN', '4829')] };
    const after = { password: 'p', extras: [secret('ATM PIN', '4829'), secret('Profile password', 'a')] };

    expect(recordChanges(before, after, [], 7)).toEqual([]);
  });

  it('ignores details that are not secret', () => {
    const before = { password: 'p', extras: [detail('Customer ID', '1')] };

    expect(recordChanges(before, { password: 'p', extras: [detail('Customer ID', '2')] }, [], 7)).toEqual([]);
  });

  it('keeps the newest few of each name, without one name pushing out another', () => {
    let history: PastPassword[] = [{ name: 'PIN', value: '4829', replacedAt: 0 }];
    for (let i = 1; i <= HISTORY_LIMIT + 2; i++) {
      history = recordChanges({ password: `v${i}`, extras: [] }, { password: `v${i + 1}`, extras: [] }, history, i);
    }

    const main = history.filter((past) => past.name === 'Password');
    expect(main.map((past) => past.value)).toEqual(['v7', 'v6', 'v5', 'v4', 'v3']);
    expect(history.filter((past) => past.name === 'PIN')).toHaveLength(1);
  });
});

describe('getPasswordChangedAt', () => {
  it('is when the main password was last replaced, whatever happened to the others', () => {
    const history = [
      { name: 'PIN', value: '1', replacedAt: 300 },
      { name: 'Password', value: 'b', replacedAt: 200 },
      { name: 'Password', value: 'a', replacedAt: 100 },
    ];
    expect(getPasswordChangedAt({ history, createdAt: 50 })).toBe(200);
  });

  it('is when the entry was made if the password never changed', () => {
    expect(getPasswordChangedAt({ history: [], createdAt: 50 })).toBe(50);
  });
});

describe('describeAge', () => {
  const day = 24 * 60 * 60 * 1000;

  it.each([
    [0, 'Today'],
    [1, '1 day ago'],
    [6, '6 days ago'],
    [7, '1 week ago'],
    [29, '4 weeks ago'],
    [30, '1 month ago'],
    [364, '12 months ago'],
    [365, '1 year ago'],
    [800, '2 years ago'],
  ])('says %i days as "%s"', (days, text) => {
    expect(describeAge(0, days * day)).toBe(text);
  });
});
