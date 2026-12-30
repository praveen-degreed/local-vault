import type { AppLink, Entry } from '@/vault/entry';

import { findConnectable, findMatches, isSameSite, type FillTarget } from './match';

const entry = (title: string, website: string, apps: AppLink[] = []): Entry => ({
  id: title,
  title,
  username: 'me@example.com',
  password: 'Sunny-Lake-48!rT',
  extras: [],
  website,
  notes: '',
  category: 'Home',
  color: '#1F6FBF',
  icon: null,
  history: [],
  apps,
  createdAt: 1,
  updatedAt: 1,
});

const site = (host: string): FillTarget => ({ kind: 'site', host, secure: true });
const netflixApp = { packageName: 'com.netflix.mediaclient', signer: 'AA', name: 'Netflix' };
const titles = (entries: Entry[]) => entries.map((item) => item.title);

describe('isSameSite', () => {
  it.each([
    ['netflix.com', 'www.netflix.com'],
    ['https://www.netflix.com/login', 'netflix.com'],
    ['accounts.google.com', 'mail.google.com'],
    ['shop.example.co.uk', 'example.co.uk'],
    ['192.168.1.1', '192.168.1.1'],
    ['http://localhost:8080', 'localhost'],
  ])('%s and %s are the same site', (saved, asked) => {
    expect(isSameSite(saved, asked)).toBe(true);
  });

  it.each([
    ['netflix.com', 'netflix.com.evil.com'],
    ['netflix.com', 'evilnetflix.com'],
    ['netflix.com', 'netflix.co'],
    ['paypal.com', 'paypa1.com'],
    ['one.co.uk', 'two.co.uk'],
    ['me.github.io', 'you.github.io'],
    ['192.168.1.1', '192.168.1.2'],
    ['', 'netflix.com'],
    ['netflix.com', ''],
  ])('%s and %s are not', (saved, asked) => {
    expect(isSameSite(saved, asked)).toBe(false);
  });
});

describe('findMatches', () => {
  it('puts the exact address before others of the same site', () => {
    const entries = [entry('Google', 'accounts.google.com'), entry('Mail', 'mail.google.com'), entry('Bank', 'bank.com')];
    expect(titles(findMatches(entries, site('mail.google.com')))).toEqual(['Mail', 'Google']);
  });

  it('matches an app only by package and signer', () => {
    const entries = [entry('Netflix', 'netflix.com', [netflixApp]), entry('Bank', 'bank.com')];
    expect(titles(findMatches(entries, { kind: 'app', ...netflixApp }))).toEqual(['Netflix']);
    expect(findMatches(entries, { kind: 'app', ...netflixApp, signer: 'BB' })).toEqual([]);
    expect(findMatches(entries, { kind: 'app', ...netflixApp, packageName: 'com.fake' })).toEqual([]);
  });
});

describe('findConnectable', () => {
  it('never offers a login of another website on a page', () => {
    const entries = [entry('PayPal', 'paypal.com'), entry('Wifi', '')];
    expect(titles(findConnectable(entries, site('paypa1.com')))).toEqual(['Wifi']);
  });

  it('offers every other entry in an app, the one with a similar name first', () => {
    const entries = [entry('Bank', 'bank.com'), entry('Netflix', 'netflix.com')];
    expect(titles(findConnectable(entries, { kind: 'app', ...netflixApp }))).toEqual(['Netflix', 'Bank']);
  });
});
