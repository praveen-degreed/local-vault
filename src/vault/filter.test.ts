import type { Entry } from './entry';
import { filterEntries } from './filter';

function makeEntry(fields: Partial<Entry>): Entry {
  return {
    id: fields.title ?? 'id',
    title: '',
    username: '',
    password: 'secret-value',
    extras: [],
    website: '',
    notes: '',
    category: 'Home',
    color: '#B5341F',
    icon: null,
    history: [],
  apps: [],
    createdAt: 0,
    updatedAt: 0,
    ...fields,
  };
}

const gmail = makeEntry({ title: 'Gmail', username: 'me@example.com', website: 'mail.google.com', category: 'Social' });
const bank = makeEntry({ title: 'HDFC Bank', username: 'cust-4411', category: 'Bank' });
const slack = makeEntry({ title: 'Slack', username: 'me@work.example', category: 'Work' });
const all = [gmail, bank, slack];

const titles = (entries: Entry[]) => entries.map((entry) => entry.title);

describe('filterEntries', () => {
  it('returns everything with no search and no category', () => {
    expect(filterEntries(all, '', null)).toEqual(all);
  });

  it('matches the title without regard to capital letters or spaces around the text', () => {
    expect(titles(filterEntries(all, '  gMAIL ', null))).toEqual(['Gmail']);
  });

  it('matches the username and the website', () => {
    expect(titles(filterEntries(all, 'cust-44', null))).toEqual(['HDFC Bank']);
    expect(titles(filterEntries(all, 'google', null))).toEqual(['Gmail']);
  });

  it('never matches on the password', () => {
    expect(filterEntries(all, 'secret-value', null)).toEqual([]);
  });

  it('keeps only the chosen category', () => {
    expect(titles(filterEntries(all, '', 'Work'))).toEqual(['Slack']);
  });

  it('applies the search inside the chosen category', () => {
    expect(filterEntries(all, 'me@', 'Bank')).toEqual([]);
    expect(titles(filterEntries(all, 'me@', 'Social'))).toEqual(['Gmail']);
  });
});
