import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Appearance } from 'react-native';

import type { ThemeName } from '@/constants/theme';

import type { Update } from '@/updates/release';

export type Preferences = {
  theme: ThemeName;
  /** Light or dark, or whatever the phone is set to. */
  appearance: 'light' | 'dark' | 'phone';
  /** How the vault is shown. */
  vaultView: 'tiles' | 'list';
  /** Seconds the app may stay in the background before the vault locks. 0 locks at once. */
  autoLockSeconds: number;
  /** Seconds a copied password stays on the clipboard. */
  clipboardSeconds: number;
  /** Blocks screenshots, screen recording and the preview in the recent-apps list. */
  blockScreenshots: boolean;
  /** When a backup file was last exported, in milliseconds since 1970. Null when never. */
  lastBackupAt: number | null;
  /** Downloads an icon from an entry's own website when no built-in icon matches. Off unless turned on. */
  siteIcons: boolean;
  /** The Google account Drive backup is connected to, or null when not connected. */
  driveEmail: string | null;
  /** When the backup was last saved to Google Drive, in milliseconds since 1970. */
  lastDriveBackupAt: number | null;
  /** Why the last automatic Drive backup did not go through, or null when it did. */
  driveProblem: 'offline' | 'signed-out' | 'failed' | null;
  /** Asks GitHub once a day for a new version. Null until the person has chosen; nothing is asked before that. */
  updateChecks: boolean | null;
  /** When GitHub last answered, in milliseconds since 1970. */
  lastUpdateCheckAt: number | null;
  /** The newest version found by the last check, or null when there was none. */
  foundUpdate: Update | null;
  /** The build number the person chose "Later" for, so its banner stays away. */
  dismissedBuild: number | null;
};

export const DEFAULT_PREFERENCES: Preferences = {
  theme: 'colour',
  appearance: 'phone',
  vaultView: 'tiles',
  autoLockSeconds: 0,
  clipboardSeconds: 30,
  blockScreenshots: true,
  lastBackupAt: null,
  siteIcons: false,
  driveEmail: null,
  lastDriveBackupAt: null,
  driveProblem: null,
  updateChecks: null,
  lastUpdateCheckAt: null,
  foundUpdate: null,
  dismissedBuild: null,
};

export const AUTO_LOCK_CHOICES = [
  { value: 0, label: 'At once' },
  { value: 60, label: '1 min' },
  { value: 300, label: '5 min' },
];

export const CLIPBOARD_CHOICES = [
  { value: 15, label: '15 s' },
  { value: 30, label: '30 s' },
  { value: 60, label: '60 s' },
];

const KEY = 'app.preferences';

type Store = { preferences: Preferences; change(changes: Partial<Preferences>): void };

const PreferencesContext = createContext<Store | null>(null);

export function usePreferences(): Store {
  const store = useContext(PreferencesContext);
  if (store == null) throw new Error('usePreferences must be used inside PreferencesProvider');
  return store;
}

/** Read before the first screen is drawn, so the app never starts in the wrong look. */
function load(): Preferences {
  const saved = SecureStore.getItem(KEY);
  return saved == null ? DEFAULT_PREFERENCES : { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
}

/** App settings. They hold no secrets and stay on the phone. */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(load);
  // The newest values, so a change made after a long task does not undo one made during it.
  const latest = useRef(preferences);

  useEffect(() => {
    // Also reaches what the app does not draw itself, such as the phone's own questions and keyboard.
    Appearance.setColorScheme(preferences.appearance === 'phone' ? 'auto' : preferences.appearance);
  }, [preferences.appearance]);

  function change(changes: Partial<Preferences>) {
    const next = { ...latest.current, ...changes };
    latest.current = next;
    setPreferences(next);
    void SecureStore.setItemAsync(KEY, JSON.stringify(next));
  }

  return <PreferencesContext.Provider value={{ preferences, change }}>{children}</PreferencesContext.Provider>;
}
