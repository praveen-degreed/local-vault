import { getDomain } from 'tldts';

import { getHost } from '@/vault/brand-icons';
import type { AppLink, Entry } from '@/vault/entry';

/** Where a login is asked for: a page in a browser, or another app on the phone. */
export type FillTarget = { kind: 'site'; host: string; secure: boolean } | ({ kind: 'app' } & AppLink);

export function getTargetName(target: FillTarget): string {
  return target.kind === 'site' ? target.host : target.name;
}

/**
 * True when both addresses belong to the same owner: login.netflix.com and netflix.com do, netflix.com and
 * netflix.evil.com do not. Uses the Public Suffix List, so two sites under co.uk or github.io stay apart.
 */
export function isSameSite(website: string, host: string): boolean {
  const saved = getHost(website);
  const asked = getHost(host);
  if (saved === '' || asked === '') return false;
  if (saved === asked) return true;
  const domain = getDomain(asked, { allowPrivateDomains: true });
  return domain != null && getDomain(saved, { allowPrivateDomains: true }) === domain;
}

/** The same app from the same maker. The name is only for reading: any app can call itself anything. */
export const isSameApp = (a: AppLink, b: AppLink): boolean => a.packageName === b.packageName && a.signer === b.signer;

/** The entries that belong to the target. The exact address comes before others of the same site. */
export function findMatches(entries: Entry[], target: FillTarget): Entry[] {
  if (target.kind === 'app') return entries.filter((entry) => entry.apps.some((app) => isSameApp(app, target)));
  const exact = (entry: Entry) => (getHost(entry.website) === getHost(target.host) ? 0 : 1);
  return entries.filter((entry) => isSameSite(entry.website, target.host)).sort((a, b) => exact(a) - exact(b));
}

/**
 * Entries the person may connect to the target. An entry saved for another website is never offered on a page,
 * because that is how a look-alike site would get its password.
 */
export function findConnectable(entries: Entry[], target: FillTarget): Entry[] {
  const matches = new Set(findMatches(entries, target));
  const place = getTargetName(target).toLowerCase();
  const similar = (entry: Entry) => (entry.title !== '' && place.includes(entry.title.toLowerCase()) ? 0 : 1);
  return entries
    .filter((entry) => !matches.has(entry) && (target.kind === 'app' || getHost(entry.website) === ''))
    .sort((a, b) => similar(a) - similar(b));
}
