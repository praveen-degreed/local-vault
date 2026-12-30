import {
  BLANK_CARD,
  filterCards,
  findCardProblem,
  formatCardNumber,
  formatExpiry,
  isExpired,
  looksMistyped,
  maskCardNumber,
  type BankCard,
} from './bank-card';

const card = { ...BLANK_CARD, name: 'Everyday Bank', number: '4111111111111111', expiry: '09/29' };
const NOW = new Date(2026, 11, 30).getTime();

describe('formatCardNumber', () => {
  it.each([
    ['4111111111111111', '4111 1111 1111 1111'],
    ['41111', '4111 1'],
    ['4111-1111 11', '4111 1111 11'],
    ['378282246310005', '3782 822463 10005'],
    ['37828', '3782 8'],
    ['6304000000000000000', '6304 0000 0000 0000 000'],
    ['', ''],
  ])('writes %s as %s', (number, shown) => expect(formatCardNumber(number)).toBe(shown));
});

describe('maskCardNumber', () => {
  it('shows only the last four digits', () => expect(maskCardNumber('4111111111114821')).toBe('•••• 4821'));
});

describe('formatExpiry', () => {
  it.each([
    ['0', '0'],
    ['09', '09'],
    ['092', '09/2'],
    ['0929', '09/29'],
    ['09/', '09'],
  ])('turns %s into %s', (typed, shown) => expect(formatExpiry(typed)).toBe(shown));
});

describe('isExpired', () => {
  it('is false until the month is over', () => {
    expect(isExpired('12/26', NOW)).toBe(false);
    expect(isExpired('12/26', new Date(2027, 0, 1).getTime())).toBe(true);
  });

  it('is false without a date', () => expect(isExpired('', NOW)).toBe(false));
});

describe('findCardProblem', () => {
  it('accepts a complete card, with or without an expiry date', () => {
    expect(findCardProblem(card)).toBeNull();
    expect(findCardProblem({ ...card, expiry: '' })).toBeNull();
  });

  it.each([
    ['no name', { name: ' ' }],
    ['half a number', { number: '41111111' }],
    ['half a date', { expiry: '09/2' }],
    ['a month that does not exist', { expiry: '13/29' }],
  ])('refuses %s', (_, changes) => expect(findCardProblem({ ...card, ...changes })).not.toBeNull());
});

describe('looksMistyped', () => {
  it('notices one wrong digit', () => {
    expect(looksMistyped('4111111111111111')).toBe(false);
    expect(looksMistyped('378282246310005')).toBe(false);
    expect(looksMistyped('4111111111111112')).toBe(true);
  });

  it('says nothing while the number is being typed', () => expect(looksMistyped('41112')).toBe(false));
});

describe('filterCards', () => {
  const saved: BankCard = { ...card, number: '4111111111114821', id: 'c1', createdAt: 0, updatedAt: 0 };
  it.each([
    ['everyday', 1],
    ['4821', 1],
    ['', 1],
    ['4111', 0],
    ['travel', 0],
  ])('searching for "%s" finds %i', (search, found) => expect(filterCards([saved], search)).toHaveLength(found));
});
