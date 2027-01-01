import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { addAccount, listAccounts, updateAccount } from './accounts';
import type { BankAccount, BankAccountInput } from './bank-account';
import type { BankCard, BankCardInput } from './bank-card';
import { findBrandIcon } from './brand-icons';
import { addCard, listCards, updateCard } from './cards';
import { replaceContents, type VaultContents } from './contents';
import {
  forgetAllDeleted,
  forgetDeleted,
  forgetOldDeleted,
  listDeleted,
  moveToDeleted,
  restoreDeleted,
  type DeletedItem,
  type DeletedKind,
} from './deleted';
import { markDriveBackupPending } from './drive-pending';
import { addEntries, addEntry, clearHistory, listEntries, setEntryApps, setEntryIcon, updateEntry } from './entries';
import type { AppLink, Entry, EntryInput } from './entry';
import { usePreferences } from './preferences';
import { useVault } from './session';
import { fetchSiteIcon, toDataUri } from './site-icons';

type EntriesStore = {
  /** Every entry in the open vault, alphabetical. Empty while locked. */
  entries: Entry[];
  /** Every bank card in the open vault, alphabetical. Empty while locked. */
  cards: BankCard[];
  /** Every bank account in the open vault, alphabetical. Empty while locked. */
  accounts: BankAccount[];
  /** What was deleted and can still be brought back, the newest first. Empty while locked. */
  deleted: DeletedItem[];
  /** True once the open vault's contents are loaded. False while locked or still loading. */
  ready: boolean;
  /** Goes up every time something a backup holds has changed. */
  revision: number;
  /** Says the backup is out of date for a reason outside the entries, such as a new master password. */
  markChanged(): void;
  add(input: EntryInput): Promise<Entry>;
  /** Adds many entries, all or nothing. */
  addAll(inputs: EntryInput[]): Promise<void>;
  update(id: string, input: EntryInput): Promise<void>;
  /** Takes something out of the vault. It can be brought back for a while. */
  remove(kind: DeletedKind, id: string): Promise<void>;
  /** Puts something deleted back in the vault. */
  bringBack(id: string): Promise<void>;
  /** Removes something deleted for good. */
  forget(id: string): Promise<void>;
  /** Removes everything deleted for good. */
  forgetAll(): Promise<void>;
  /** Sets the apps an entry is filled into. */
  setApps(id: string, apps: AppLink[]): Promise<void>;
  /** Forgets the past passwords of an entry. */
  clearHistory(id: string): Promise<void>;
  addCard(input: BankCardInput): Promise<void>;
  updateCard(id: string, input: BankCardInput): Promise<void>;
  addAccount(input: BankAccountInput): Promise<void>;
  updateAccount(id: string, input: BankAccountInput): Promise<void>;
  /** Swaps the whole vault for the given contents, all or nothing. */
  replaceAll(contents: VaultContents): Promise<void>;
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

type Loaded = VaultContents & { deleted: DeletedItem[] };

async function loadContents(db: Parameters<typeof listEntries>[0]): Promise<Loaded> {
  await forgetOldDeleted(db);
  return {
    entries: await listEntries(db),
    cards: await listCards(db),
    accounts: await listAccounts(db),
    deleted: await listDeleted(db),
  };
}

/** Keeps the vault's contents in memory while the vault is unlocked and drops them the moment it locks. */
export function EntriesProvider({ children }: { children: ReactNode }) {
  const { db } = useVault();
  const { preferences } = usePreferences();
  // The contents are remembered together with the database they came from, so a lock hides them at once.
  const [loaded, setLoaded] = useState<{ db: unknown } & Loaded>({
    db: null,
    entries: [],
    cards: [],
    accounts: [],
    deleted: [],
  });
  const ready = db != null && loaded.db === db;
  const entries = ready ? loaded.entries : [];
  const cards = ready ? loaded.cards : [];
  const accounts = ready ? loaded.accounts : [];
  const deleted = ready ? loaded.deleted : [];
  const [revision, setRevision] = useState(0);

  function markChanged() {
    void markDriveBackupPending();
    setRevision((current) => current + 1);
  }

  useEffect(() => {
    if (db == null) return;
    let current = true;
    void loadContents(db).then((contents) => {
      if (current) setLoaded({ db, ...contents });
    });
    return () => {
      current = false;
    };
  }, [db]);

  async function refresh() {
    const open = requireDb();
    setLoaded({ db: open, ...(await loadContents(open)) });
  }

  async function reload() {
    await refresh();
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
    cards,
    accounts,
    deleted,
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
      await replaceContents(requireDb(), next);
      await reload();
    },
    async addCard(input) {
      await addCard(requireDb(), input);
      await reload();
    },
    async updateCard(id, input) {
      await updateCard(requireDb(), id, input);
      await reload();
    },
    async addAccount(input) {
      await addAccount(requireDb(), input);
      await reload();
    },
    async updateAccount(id, input) {
      await updateAccount(requireDb(), id, input);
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
    async remove(kind, id) {
      await moveToDeleted(requireDb(), kind, id);
      await reload();
    },
    async bringBack(id) {
      await restoreDeleted(requireDb(), id);
      await reload();
    },
    // What was deleted is not in a backup, so forgetting it leaves the backup up to date.
    async forget(id) {
      await forgetDeleted(requireDb(), id);
      await refresh();
    },
    async forgetAll() {
      await forgetAllDeleted(requireDb());
      await refresh();
    },
  };

  return <EntriesContext.Provider value={store}>{children}</EntriesContext.Provider>;
}
