import { findBrandIcon, getHost } from './brand-icons';
import { TILE_COLORS, type Entry, type EntryInput } from './entry';

/** Thrown when a file is not a list of passwords this app understands. */
export class UnreadableCsvError extends Error {
  constructor(reason: string) {
    super(`This is not a list of passwords: ${reason}`);
    this.name = 'UnreadableCsvError';
  }
}

/** Splits comma-separated text into rows. A quoted value may hold commas, line breaks and doubled quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;

  const endRow = () => {
    row.push(value);
    value = '';
    if (row.length > 1 || row[0] !== '') rows.push(row);
    row = [];
  };

  for (let i = text.startsWith('\uFEFF') ? 1 : 0; i < text.length; i++) {
    const letter = text[i];
    if (quoted) {
      if (letter !== '"') value += letter;
      else if (text[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = false;
    } else if (letter === '"' && value === '') quoted = true;
    else if (letter === ',') {
      row.push(value);
      value = '';
    } else if (letter === '\n' || letter === '\r') {
      if (letter === '\r' && text[i + 1] === '\n') i++;
      endRow();
    } else value += letter;
  }
  if (quoted) throw new UnreadableCsvError('a quote is never closed');
  endRow();
  return rows;
}

export type ImportedLogin = Pick<EntryInput, 'title' | 'username' | 'password' | 'website' | 'notes'>;

/** The address Chrome gives a login of an app: android://signature@com.example.app/. */
const APP_ADDRESS = /^android:\/\/.*@([^/]+)/;

function toLogin(name: string, url: string, username: string, password: string, notes: string): ImportedLogin {
  const app = APP_ADDRESS.exec(url);
  const website = app ? '' : getHost(url);
  // Chrome names a login after its address. The name of the brand is easier to find in a list.
  const isAddress = name === '' || getHost(name) === website;
  const title = isAddress ? (findBrandIcon('', website)?.name ?? (website || app?.[1])) : name;
  return { title: title || 'No name', username: username.trim(), password, website, notes };
}

/**
 * Reads the passwords Chrome exports: columns named name, url, username, password and note, in any order. Rows
 * without a password are counted in `skipped`.
 */
export function readLogins(text: string): { logins: ImportedLogin[]; skipped: number } {
  const [header, ...rows] = parseCsv(text);
  if (header == null) throw new UnreadableCsvError('it is empty');
  const names = header.map((name) => name.trim().toLowerCase());
  const [name, url, username, password] = ['name', 'url', 'username', 'password'].map((column) => names.indexOf(column));
  const notes = names.findIndex((column) => column === 'note' || column === 'notes');
  if (url === -1 || username === -1 || password === -1) throw new UnreadableCsvError('the column names are missing');

  const logins = rows
    .filter((row) => (row[password] ?? '') !== '')
    .map((row) => toLogin((row[name] ?? '').trim(), (row[url] ?? '').trim(), row[username] ?? '', row[password], row[notes] ?? ''));
  return { logins, skipped: rows.length - logins.length };
}

export type ImportPlan = {
  /** Logins the vault does not have. */
  added: ImportedLogin[];
  /** How many the vault has already, or the file lists twice. */
  known: number;
  /** Logins the vault has with another password. They are left alone, because either one can be the newer. */
  different: ImportedLogin[];
};

type Account = Pick<EntryInput, 'title' | 'website' | 'username' | 'password'>;

/** What an account may be called: its name, and the parts of its address, so that "Amazon" is found for amazon.com. */
const getNames = ({ title, website }: Account) => [
  title.trim().toLowerCase(),
  ...getHost(website).split('.').slice(0, -1),
];

/** Same username on the same site. The name decides when one of them has no website, as with an entry typed by hand. */
function isSameAccount(a: Account, b: Account): boolean {
  if (a.username.trim().toLowerCase() !== b.username.trim().toLowerCase()) return false;
  const [hostA, hostB] = [getHost(a.website), getHost(b.website)];
  if (hostA !== '' && hostB !== '') return hostA === hostB;
  const names = getNames(b);
  return getNames(a).some((name) => name !== '' && names.includes(name));
}

/** Compares the logins of a file with the vault. Nothing the vault has is ever changed by an import. */
export function planImport(logins: ImportedLogin[], entries: Entry[]): ImportPlan {
  const plan: ImportPlan = { added: [], known: 0, different: [] };
  for (const login of logins) {
    const saved = entries.filter((entry) => isSameAccount(entry, login));
    const isKnown = [...saved, ...plan.added.filter((other) => isSameAccount(other, login))].some(
      ({ password }) => password === login.password,
    );
    if (isKnown) plan.known++;
    else if (saved.length > 0) plan.different.push(login);
    else plan.added.push(login);
  }
  return plan;
}

/** Fills in what a file does not say. Colours take turns, starting after the ones in the vault. */
export function toEntryInputs(logins: ImportedLogin[], existing: number): EntryInput[] {
  return logins.map((login, index) => ({
    ...login,
    extras: [],
    category: 'Home',
    color: TILE_COLORS[(existing + index) % TILE_COLORS.length],
  }));
}
