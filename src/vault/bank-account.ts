import { getDigits } from './bank-card';
import { TILE_COLORS } from './entry';

export const ACCOUNT_KINDS = ['Savings', 'Current', 'Other'] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];

/**
 * What the person fills in about a bank account: only what someone needs to send them money.
 * It has no place for a password, a PIN or notes, so sharing it cannot give one away.
 */
export type BankAccountInput = {
  bank: string;
  holder: string;
  /** Digits only. */
  number: string;
  /** Indian bank branch code, or empty. */
  ifsc: string;
  branch: string;
  kind: AccountKind;
  /** An address for UPI payments, or empty. */
  upi: string;
  /** One of `TILE_COLORS`. */
  color: string;
};

/** A saved bank account. Times are milliseconds since 1970. */
export type BankAccount = BankAccountInput & { id: string; createdAt: number; updatedAt: number };

export const BLANK_ACCOUNT: BankAccountInput = {
  bank: '',
  holder: '',
  number: '',
  ifsc: '',
  branch: '',
  kind: 'Savings',
  upi: '',
  color: TILE_COLORS[0],
};

const MIN_DIGITS = 6;
const MAX_DIGITS = 20;

export const toAccountNumber = (text: string) => getDigits(text).slice(0, MAX_DIGITS);

export const toIfsc = (text: string) => text.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 11);

/** Takes the spaces off the ends of everything typed. */
export function tidyAccount(input: BankAccountInput): BankAccountInput {
  const { bank, holder, branch, upi } = input;
  return { ...input, bank: bank.trim(), holder: holder.trim(), branch: branch.trim(), upi: upi.trim() };
}

/** Why an account cannot be saved yet, or null. `numberAgain` is the account number typed a second time. */
export function findAccountProblem(input: BankAccountInput, numberAgain: string): string | null {
  const { bank, holder, number, ifsc, upi } = tidyAccount(input);
  if (bank === '') return 'Enter the name of the bank.';
  if (holder === '') return 'Enter the name of the account holder.';
  if (number.length < MIN_DIGITS) return 'Enter the whole account number.';
  if (number !== numberAgain) return 'The two account numbers are not the same.';
  if (ifsc !== '' && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
    return 'Check the IFSC code. It has 4 letters, a zero, then 6 letters or digits, like ABCD0123456.';
  }
  if (upi !== '' && !/^[\w.-]+@[a-z][a-z0-9]*$/i.test(upi)) return 'Check the UPI ID. It looks like name@bank.';
  return null;
}

export type AccountDetail = { label: string; value: string };

/** Everything filled in, in the order a payment form asks for it. */
export function listDetails({ holder, bank, number, ifsc, branch, kind, upi }: BankAccountInput): AccountDetail[] {
  return [
    { label: 'Name', value: holder },
    { label: 'Bank', value: bank },
    { label: 'Account number', value: number },
    { label: 'IFSC code', value: ifsc },
    { label: 'Branch', value: branch },
    { label: 'Account type', value: kind === 'Other' ? '' : kind },
    { label: 'UPI ID', value: upi },
  ].filter(({ value }) => value !== '');
}

/** The message to send, one detail on each line. */
export const writeMessage = (details: AccountDetail[]) => details.map(({ label, value }) => `${label}: ${value}`).join('\n');

/** Accounts whose bank or holder, or last digits, contain the search text. */
export function filterAccounts(accounts: BankAccount[], search: string): BankAccount[] {
  const needle = search.trim().toLowerCase();
  return accounts.filter(({ bank, holder, number }) =>
    [bank.toLowerCase(), holder.toLowerCase(), number.slice(-4)].some((text) => text.includes(needle)),
  );
}
