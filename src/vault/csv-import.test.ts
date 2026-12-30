import { parseCsv, planImport, readLogins, toEntryInputs, UnreadableCsvError } from './csv-import';
import type { Entry } from './entry';

const HEADER = 'name,url,username,password,note';
const read = (...rows: string[]) => readLogins([HEADER, ...rows].join('\n'));

const entry = (changes: Partial<Entry>): Entry => ({
  id: '1', title: 'Netflix', username: 'anna@example.com', password: 'old', extras: [], website: 'netflix.com', notes: '',
  category: 'Home', color: '#FF8A3D', icon: null, history: [], apps: [], createdAt: 0, updatedAt: 0, ...changes,
});

describe('parseCsv', () => {
  it('reads commas, line breaks and quotes inside a quoted value', () => {
    expect(parseCsv('a,"b,1\nb2","say ""hi"""\r\nc,,d')).toEqual([['a', 'b,1\nb2', 'say "hi"'], ['c', '', 'd']]);
  });

  it('keeps a quote in the middle of a value that is not quoted', () => {
    expect(parseCsv('a"b,c')).toEqual([['a"b', 'c']]);
  });

  it('ignores a byte order mark and empty lines', () => {
    expect(parseCsv('\uFEFFa,b\n\nc,d\n')).toEqual([['a', 'b'], ['c', 'd']]);
  });

  it('refuses text that ends inside a quote, because passwords would be lost', () => {
    expect(() => parseCsv('a,"b\nc,d')).toThrow(UnreadableCsvError);
  });
});

describe('readLogins', () => {
  it('reads a login of Chrome and names it after the brand', () => {
    expect(read('www.netflix.com,https://www.netflix.com/login,anna@example.com,"p,""1"" ",my note')).toEqual({
      logins: [{ title: 'Netflix', username: 'anna@example.com', password: 'p,"1" ', website: 'netflix.com', notes: 'my note' }],
      skipped: 0,
    });
  });

  it('keeps a name someone gave it, and the address of an unknown site', () => {
    const { logins } = read('Work mail,https://mail.example.org/,a,b,', 'shop.example.org,https://shop.example.org/,a,b,');
    expect(logins.map(({ title }) => title)).toEqual(['Work mail', 'shop.example.org']);
  });

  it('names a login without a name after its site', () => {
    expect(read(',https://shop.example.org/,a,b,').logins[0].title).toBe('shop.example.org');
  });

  it('does not take the address of an app for a website', () => {
    const { logins } = read(',android://c2lnbmF0dXJl==@com.example.bank/,a,b,', 'My bank,android://x@com.example.bank/,a,b,');
    expect(logins.map(({ title, website }) => [title, website])).toEqual([['com.example.bank', ''], ['My bank', '']]);
  });

  it('counts rows without a password', () => {
    expect(read('a.test,https://a.test,me,,', 'b.test,https://b.test,,pw,')).toMatchObject({ skipped: 1, logins: [{ password: 'pw' }] });
  });

  it('finds columns by name, in any order', () => {
    expect(readLogins('Password,URL,Username\npw,https://a.test,me').logins).toMatchObject([{ password: 'pw', username: 'me', website: 'a.test' }]);
  });

  it.each(['', 'just some text', 'name,phone\nAnna,123'])('refuses "%s"', (text) => {
    expect(() => readLogins(text)).toThrow(UnreadableCsvError);
  });
});

describe('planImport', () => {
  const login = (changes = {}) => ({ title: 'Netflix', username: 'anna@example.com', password: 'old', website: 'netflix.com', notes: '', ...changes });

  it('adds only what the vault does not have', () => {
    const other = login({ username: 'ben@example.com' });
    expect(planImport([login({ username: 'Anna@Example.com' }), other], [entry({ website: 'https://www.netflix.com' })])).toEqual({ added: [other], known: 1, different: [] });
  });

  it('leaves an account alone when the passwords differ', () => {
    const changed = login({ password: 'new' });
    expect(planImport([changed], [entry({})])).toEqual({ added: [], known: 0, different: [changed] });
  });

  it('keeps both passwords when the file has two for one account', () => {
    const [first, second] = [login({ password: '1' }), login({ password: '2' })];
    expect(planImport([first, second, first], [])).toEqual({ added: [first, second], known: 1, different: [] });
  });

  it('finds an entry typed by hand without a website by its name', () => {
    const typed = entry({ title: 'netflix ', website: '' });
    expect(planImport([login()], [typed])).toMatchObject({ added: [], known: 1 });
    expect(planImport([login({ password: 'new' })], [typed])).toMatchObject({ added: [], different: [{ password: 'new' }] });
  });

  it('finds an entry named after its site', () => {
    const typed = entry({ title: 'Amazon', website: '' });
    expect(planImport([login({ title: 'amazon.com', website: 'amazon.com' })], [typed])).toMatchObject({ added: [], known: 1 });
  });

  it('adds a login for another site with the same name', () => {
    const other = login({ website: 'netflix.example.org' });
    expect(planImport([other], [entry({})]).added).toEqual([other]);
  });

  it('tells logins without a website apart by name', () => {
    const bank = login({ title: 'Bank', website: '' });
    expect(planImport([bank], [entry({ title: 'Work', website: '' })]).added).toEqual([bank]);
  });

  it('finds nothing new when the same file is imported again', () => {
    const logins = [login(), login({ password: '2' }), login({ website: '', title: 'Bank' })];
    const saved = toEntryInputs(logins, 0).map((input) => entry(input));
    expect(planImport(logins, saved)).toEqual({ added: [], known: 3, different: [] });
  });
});
