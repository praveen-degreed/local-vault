import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { addEntry, deleteEntry, listEntries, replaceAllEntries, updateEntry } from './entries';
import type { Entry, EntryInput } from './entry';
import { useVault } from './session';

type EntriesStore = {
  /** Every entry in the open vault, alphabetical. Empty while locked. */
  entries: Entry[];
  add(input: EntryInput): Promise<Entry>;
  update(id: string, input: EntryInput): Promise<void>;
  remove(id: string): Promise<void>;
  /** Swaps the whole vault for the given entries, all or nothing. */
  replaceAll(entries: Entry[]): Promise<void>;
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
  // Entries are remembered together with the database they came from, so a lock hides them at once.
  const [loaded, setLoaded] = useState<{ db: unknown; entries: Entry[] }>({ db: null, entries: [] });
  const entries = db != null && loaded.db === db ? loaded.entries : [];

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
  }

  function requireDb() {
    if (db == null) throw new Error('The vault is locked');
    return db;
  }

  const store: EntriesStore = {
    entries,
    async add(input) {
      const entry = await addEntry(requireDb(), input);
      await reload();
      return entry;
    },
    async update(id, input) {
      await updateEntry(requireDb(), id, input);
      await reload();
    },
    async replaceAll(next) {
      await replaceAllEntries(requireDb(), next);
      await reload();
    },
    async remove(id) {
      await deleteEntry(requireDb(), id);
      await reload();
    },
  };

  return <EntriesContext.Provider value={store}>{children}</EntriesContext.Provider>;
}
