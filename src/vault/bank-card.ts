import { TILE_COLORS } from './entry';

export const CARD_KINDS = ['Debit', 'Credit', 'Other'] as const;
export type CardKind = (typeof CARD_KINDS)[number];

/** What the person fills in about a bank card. */
export type BankCardInput = {
  name: string;
  kind: CardKind;
  /** Digits only. */
  number: string;
  holder: string;
  /** MM/YY, or empty. */
  expiry: string;
  /** The security code, or empty when the person chose not to save it. */
  code: string;
  notes: string;
  /** One of `TILE_COLORS`. */
  color: string;
};

/** A saved bank card. Times are milliseconds since 1970. */
export type BankCard = BankCardInput & { id: string; createdAt: number; updatedAt: number };

export const BLANK_CARD: BankCardInput = {
  name: '',
  kind: 'Debit',
  number: '',
  holder: '',
  expiry: '',
  code: '',
  notes: '',
  color: TILE_COLORS[1],
};

const MIN_DIGITS = 12;
const MAX_DIGITS = 19;

export const getDigits = (text: string) => text.replace(/\D/g, '');

/** Splits a number the way it is printed: American Express as 4-6-5, every other card in fours. */
export function formatCardNumber(number: string): string {
  const digits = getDigits(number).slice(0, MAX_DIGITS);
  const groups = /^3[47]/.test(digits) ? digits.match(/^(\d{1,4})(\d{1,6})?(\d{1,5})?/)?.slice(1) : digits.match(/\d{1,4}/g);
  return (groups ?? []).filter(Boolean).join(' ');
}

/** Only the last four digits can be read. */
export function maskCardNumber(number: string): string {
  return `•••• ${number.slice(-4)}`.trim();
}

/** Puts the slash in while an expiry date is typed. */
export function formatExpiry(text: string): string {
  const digits = getDigits(text).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

/**
 * Whether a whole number is probably mistyped. Its last digit is worked out from the others, which catches most slips.
 * A few real cards do not follow this, so it should not stop anyone from saving.
 */
export function looksMistyped(number: string): boolean {
  if (number.length < MIN_DIGITS) return false;
  const sum = [...number].reverse().reduce((total, digit, index) => {
    const value = Number(digit) * (index % 2 === 1 ? 2 : 1);
    return total + (value > 9 ? value - 9 : value);
  }, 0);
  return sum % 10 !== 0;
}

/** Why a card cannot be saved yet, or null. */
export function findCardProblem({ name, number, expiry }: BankCardInput): string | null {
  if (name.trim() === '') return 'Give the card a name.';
  if (number.length < MIN_DIGITS) return 'Enter the whole card number.';
  if (expiry !== '' && !/^(0[1-9]|1[0-2])\/\d\d$/.test(expiry)) return 'Enter the expiry date as month and year, like 09/29.';
  return null;
}

/** A card works until the end of the month printed on it. */
export function isExpired(expiry: string, now: number): boolean {
  const [month, year] = expiry.split('/').map(Number);
  if (!month || year == null) return false;
  return now >= new Date(2000 + year, month, 1).getTime();
}

/** Cards whose name, or last digits, contain the search text. */
export function filterCards(cards: BankCard[], search: string): BankCard[] {
  const needle = search.trim().toLowerCase();
  return cards.filter(({ name, number }) => name.toLowerCase().includes(needle) || number.slice(-4).includes(needle));
}
