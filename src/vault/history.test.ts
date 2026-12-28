import type { ExtraField, PastPassword } from './entry';
import { HISTORY_LIMIT, recordChanges } from './history';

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
