import type { BankAccount } from './bank-account';
import type { BankCard } from './bank-card';
import { describeContents } from './contents';
import type { Entry } from './entry';

jest.mock('@/crypto/random', () => ({ randomBytes: jest.fn() }));

describe('describeContents', () => {
  it.each([
    [1, 0, 0, '1 password'],
    [0, 0, 0, '0 passwords'],
    [12, 2, 0, '12 passwords and 2 cards'],
    [12, 0, 1, '12 passwords and 1 bank account'],
    [12, 1, 2, '12 passwords, 1 card and 2 bank accounts'],
  ])('counts %d, %d and %d as "%s"', (entries, cards, accounts, text) =>
    expect(
      describeContents({
        entries: Array<Entry>(entries),
        cards: Array<BankCard>(cards),
        accounts: Array<BankAccount>(accounts),
      }),
    ).toBe(text),
  );
});
