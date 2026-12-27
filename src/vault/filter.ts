import type { Category, Entry } from './entry';

/** Entries in the chosen category whose title, username or website contains the search text. */
export function filterEntries(entries: Entry[], search: string, category: Category | null): Entry[] {
  const needle = search.trim().toLowerCase();
  return entries.filter((entry) => {
    if (category != null && entry.category !== category) return false;
    if (needle === '') return true;
    return [entry.title, entry.username, entry.website].some((text) => text.toLowerCase().includes(needle));
  });
}
