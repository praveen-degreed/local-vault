import {
  BLANK_ACCOUNT,
  filterAccounts,
  findAccountProblem,
  listDetails,
  tidyAccount,
  toAccountNumber,
  toIfsc,
  writeMessage,
  type BankAccount,
} from './bank-account';

const account = {
  ...BLANK_ACCOUNT,
  bank: 'Everyday Bank',
  holder: 'Anna Example',
  number: '001234567890',
  ifsc: 'ABCD0123456',
  branch: 'Lake Road',
  upi: 'anna@bank',
};

describe('typing', () => {
  it('keeps only the digits of an account number, zeros in front included', () =>
    expect(toAccountNumber('0012 3456-7890')).toBe('001234567890'));
  it('writes an IFSC code in capitals without spaces', () => expect(toIfsc(' abcd 0123456 9')).toBe('ABCD0123456'));
  it('takes the spaces off the ends', () =>
    expect(tidyAccount({ ...account, bank: ' Everyday Bank ', upi: 'anna@bank ' })).toEqual(account));
});

describe('findAccountProblem', () => {
  it('accepts a complete account', () => expect(findAccountProblem(account, account.number)).toBeNull());
  it('accepts an account without an IFSC code, branch and UPI ID', () =>
    expect(findAccountProblem({ ...account, ifsc: '', branch: '', upi: '' }, account.number)).toBeNull());

  it.each([
    ['no bank', { bank: ' ' }, /name of the bank/],
    ['no holder', { holder: '' }, /account holder/],
    ['a short number', { number: '12345' }, /whole account number/],
    ['a different second number', { number: '001234567891' }, /not the same/],
    ['the letter O for the zero in the IFSC code', { ifsc: 'ABCDO123456' }, /IFSC/],
    ['a short IFSC code', { ifsc: 'ABCD01234' }, /IFSC/],
    ['a UPI ID without a bank', { upi: 'anna' }, /UPI/],
  ])('refuses %s', (_name, changes, problem) =>
    expect(findAccountProblem({ ...account, ...changes }, account.number)).toMatch(problem),
  );
});

describe('the message to send', () => {
  it('has one detail on each line', () =>
    expect(writeMessage(listDetails(account))).toBe(
      [
        'Name: Anna Example',
        'Bank: Everyday Bank',
        'Account number: 001234567890',
        'IFSC code: ABCD0123456',
        'Branch: Lake Road',
        'Account type: Savings',
        'UPI ID: anna@bank',
      ].join('\n'),
    ));

  it('leaves out what is not filled in', () =>
    expect(listDetails({ ...account, ifsc: '', branch: '', kind: 'Other', upi: '' }).map(({ label }) => label)).toEqual([
      'Name',
      'Bank',
      'Account number',
    ]));
});

describe('filterAccounts', () => {
  const saved: BankAccount = { ...account, id: 'a', createdAt: 1, updatedAt: 1 };
  it.each([
    ['every', 1],
    ['ANNA', 1],
    ['7890', 1],
    ['0012', 0],
    ['', 1],
  ])('finds "%s" in %d accounts', (search, found) => expect(filterAccounts([saved], search)).toHaveLength(found));
});
