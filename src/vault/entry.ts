export const CATEGORIES = ['Bank', 'Work', 'Social', 'Home'] as const;
export type Category = (typeof CATEGORIES)[number];

/** The colours an entry can have, as saved. How each one looks is up to the theme. */
export const TILE_COLORS = ['#FF8A3D', '#2447D8', '#FF9EC4', '#6B3FD4', '#5FD3A6', '#FFD23F'] as const;

/** The same colours as saved before version 0.7, in the same order. */
const OLD_TILE_COLORS = ['#B5341F', '#1F6FBF', '#B53A6A', '#8A4BB8', '#177A5B', '#9A5B0C'];
const OLD_DEFAULT = OLD_TILE_COLORS[1];

/**
 * Which of `TILE_COLORS` an entry has. The old blue was what nearly every entry got without anyone choosing it, so
 * those get a colour from their name instead. Otherwise the whole vault would be one colour.
 */
export function getTileIndex({ color, title }: Pick<EntryInput, 'color' | 'title'>): number {
  const index = (TILE_COLORS as readonly string[]).indexOf(color);
  if (index !== -1) return index;
  const oldIndex = OLD_TILE_COLORS.indexOf(color);
  if (oldIndex !== -1 && color !== OLD_DEFAULT) return oldIndex;
  const sum = [...title.trim().toLowerCase()].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return sum % TILE_COLORS.length;
}

/**
 * Something more an account needs than one username and password. Banks have many: a customer ID and an
 * account number (readable), a profile and a transaction password (`secret`, hidden until shown).
 */
export type ExtraField = { name: string; value: string; secret: boolean };

/** Fields offered when adding one. Any other name can be typed. */
export const EXTRA_FIELD_CHOICES: readonly Omit<ExtraField, 'value'>[] = [
  { name: 'Customer ID', secret: false },
  { name: 'Account number', secret: false },
  { name: 'IFSC code', secret: false },
  { name: 'Profile password', secret: true },
  { name: 'Transaction password', secret: true },
  { name: 'PIN', secret: true },
];

/** Drops extras left without a value and gives unnamed ones a name. */
export function tidyExtras(extras: ExtraField[]): ExtraField[] {
  return extras
    .filter((extra) => extra.value.trim() !== '')
    .map(({ name, value, secret }) => ({
      name: name.trim() || (secret ? 'Other password' : 'Other detail'),
      // A space can be part of a password, but in a number it is a slip that would be copied along.
      value: secret ? value : value.trim(),
      secret,
    }));
}

/** What the person fills in. */
export type EntryInput = {
  title: string;
  username: string;
  password: string;
  extras: ExtraField[];
  website: string;
  notes: string;
  category: Category;
  color: string;
};

/** A password that was replaced, and when. */
export type PastPassword = { name: string; value: string; replacedAt: number };

/**
 * An app this entry may be filled into, chosen by the person. `signer` is the fingerprint of the certificate the app
 * is signed with, so another app using the same package name does not count as this one.
 */
export type AppLink = { packageName: string; signer: string; name: string };

/** A saved entry. Times are milliseconds since 1970. */
export type Entry = EntryInput & {
  id: string;
  /** A downloaded site icon as a data: address, or null. Only filled when the person turned site icons on. */
  icon: string | null;
  /** Passwords this entry had before, newest first. */
  history: PastPassword[];
  /** Apps this entry is offered in by autofill. */
  apps: AppLink[];
  createdAt: number;
  updatedAt: number;
};
