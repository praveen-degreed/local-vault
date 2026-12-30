import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { findBrandIcon } from './brand-icons';
import { markDriveBackupPending } from './drive-pending';
import { addEntries, addEntry, clearHistory, deleteEntry, listEntries, replaceAllEntries, setEntryApps, setEntryIcon, updateEntry } from './entries';
import type { AppLink, Entry, EntryInput } from './entry';
import { usePreferences } from './preferences';
import { useVault } from './session';
import { fetchSiteIcon, toDataUri } from './site-icons';

type EntriesStore = {
  /** Every entry in the open vault, alphabetical. Empty while locked. */
  entries: Entry[];
  /** True once the open vault's entries are loaded. False while locked or still loading. */
  ready: boolean;
  /** Goes up every time something a backup holds has changed. */
  revision: number;
  /** Says the backup is out of date for a reason outside the entries, such as a new master password. */
  markChanged(): void;
  add(input: EntryInput): Promise<Entry>;
  /** Adds many entries, all or nothing. */
  addAll(inputs: EntryInput[]): Promise<void>;
  update(id: string, input: EntryInput): Promise<void>;
  remove(id: string): Promise<void>;
  /** Sets the apps an entry is filled into. */
  setApps(id: string, apps: AppLink[]): Promise<void>;
  /** Forgets the past passwords of an entry. */
  clearHistory(id: string): Promise<void>;
  /** Swaps the whole vault for the given entries, all or nothing. */
  replaceAll(entries: Entry[]): Promise<void>;
  /** Downloads a site icon for every entry that has neither a built-in nor a downloaded one. */
  downloadMissingIcons(): Promise<void>;
  /** Removes every downloaded icon. */
  clearIcons(): Promise<void>;
};

const EntriesContext = createContext<EntriesStore | null>(null);

export function useEntries(): EntriesStore {
  const store = useContext(EntriesContext);
  if (store == null) throw new Error('useEntries must be used inside EntriesProvider');
  return store;
}

/** Keeps the entry list in memory while the vault is unlocked and drops it the moment it locks. */
export function EntriesProvider({ children }: { children: ReactNode }) {
  const { db } = useVault();
  const { preferences } = usePreferences();
  // Entries are remembered together with the database they came from, so a lock hides them at once.
  const [loaded, setLoaded] = useState<{ db: unknown; entries: Entry[] }>({ db: null, entries: [] });
  const ready = db != null && loaded.db === db;
  const entries = ready ? loaded.entries : [];
  const [revision, setRevision] = useState(0);

  function markChanged() {
    void markDriveBackupPending();
    setRevision((current) => current + 1);
  }

  useEffect(() => {
    if (db == null) return;
    let current = true;
    void listEntries(db).then((list) => {
      if (current) setLoaded({ db, entries: list });
    });
    return () => {
      current = false;
    };
  }, [db]);

  async function reload() {
    const open = requireDb();
    setLoaded({ db: open, entries: await listEntries(open) });
    markChanged();
  }

  function requireDb() {
    if (db == null) throw new Error('The vault is locked');
    return db;
  }

  /** Asks the entry's own website for an icon. Quietly does nothing when offline, locked or not needed. */
  async function downloadIcon(entry: Entry): Promise<boolean> {
    if (entry.icon != null || findBrandIcon(entry.title, entry.website) != null) return false;
    const icon = await fetchSiteIcon(entry.website);
    if (icon == null) return false;
    try {
      await setEntryIcon(requireDb(), entry.id, toDataUri(icon));
      return true;
    } catch {
      // The vault locked while the icon was on its way.
      return false;
    }
  }

  function downloadIconInBackground(entry: Entry | null) {
    if (entry == null || !preferences.siteIcons) return;
    void downloadIcon(entry).then((saved) => (saved ? reload().catch(() => {}) : undefined));
  }

  const store: EntriesStore = {
    entries,
    ready,
    revision,
    markChanged,
    async add(input) {
      const entry = await addEntry(requireDb(), input);
      await reload();
      downloadIconInBackground(entry);
      return entry;
    },
    async addAll(inputs) {
      await addEntries(requireDb(), inputs);
      await reload();
    },
    async update(id, input) {
      const entry = await updateEntry(requireDb(), id, input);
      await reload();
      downloadIconInBackground(entry);
    },
    async replaceAll(next) {
      await replaceAllEntries(requireDb(), next);
      await reload();
    },
    async downloadMissingIcons() {
      let saved = false;
      for (const entry of entries) saved = (await downloadIcon(entry)) || saved;
      if (saved) await reload().catch(() => {});
    },
    async clearIcons() {
      const open = requireDb();
      for (const entry of entries) if (entry.icon != null) await setEntryIcon(open, entry.id, null);
      await reload();
    },
    async setApps(id, apps) {
      await setEntryApps(requireDb(), id, apps);
      await reload();
    },
    async clearHistory(id) {
      await clearHistory(requireDb(), id);
      await reload();
    },
    async remove(id) {
      await deleteEntry(requireDb(), id);
      await reload();
    },
  };

  return <EntriesContext.Provider value={store}>{children}</EntriesContext.Provider>;
}
