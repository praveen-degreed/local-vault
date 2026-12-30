import * as Application from 'expo-application';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { usePreferences } from '@/vault/preferences';
import { useVault } from '@/vault/session';

import { clearDownloads, downloadUpdate, openInstaller } from './install';
import { fetchUpdate, isCheckDue, type Update } from './release';

/** Only the Android app is installed from GitHub. */
export const UPDATES_SUPPORTED = Platform.OS === 'android';

const INSTALLED_BUILD = Number(Application.nativeBuildVersion ?? 0);

export type CheckState = 'idle' | 'checking' | 'current' | 'failed';

type Updates = {
  /** The newer version that was found, or null. */
  update: Update | null;
  checkState: CheckState;
  /** Share of the download that is done, from 0 to 1, or null when nothing is downloading. */
  progress: number | null;
  installFailed: boolean;
  check(): Promise<void>;
  /** Downloads the update and opens Android's installer. */
  install(): Promise<void>;
};

const UpdatesContext = createContext<Updates | null>(null);

export function useUpdates(): Updates {
  const updates = useContext(UpdatesContext);
  if (updates == null) throw new Error('useUpdates must be used inside UpdatesProvider');
  return updates;
}

/** Looks for new versions on GitHub: once a day after unlocking when that is turned on, or when asked. */
export function UpdatesProvider({ children }: { children: ReactNode }) {
  const { status } = useVault();
  const { preferences, change } = usePreferences();
  const [checkState, setCheckState] = useState<CheckState>('idle');
  const [progress, setProgress] = useState<number | null>(null);
  const [installFailed, setInstallFailed] = useState(false);
  const installing = useRef(false);

  // What was found is kept between starts. It stops being an update once it is installed.
  const found = preferences.foundUpdate;
  const update = found != null && found.build > INSTALLED_BUILD ? found : null;

  /** Asks GitHub and keeps the answer. Returns whether there is an update. */
  async function lookUp(): Promise<boolean> {
    const foundUpdate = await fetchUpdate(INSTALLED_BUILD);
    change({ foundUpdate, lastUpdateCheckAt: Date.now() });
    return foundUpdate != null;
  }

  async function check() {
    setCheckState('checking');
    try {
      setCheckState((await lookUp()) ? 'idle' : 'current');
    } catch {
      setCheckState('failed');
    }
  }

  async function install() {
    if (update == null || installing.current) return;
    installing.current = true;
    setInstallFailed(false);
    setProgress(0);
    try {
      const file = await downloadUpdate(update, setProgress);
      setProgress(null);
      await openInstaller(file);
    } catch {
      setInstallFailed(true);
    } finally {
      installing.current = false;
      setProgress(null);
    }
  }

  useEffect(() => {
    if (!UPDATES_SUPPORTED || status !== 'unlocked') return;
    if (update == null) clearDownloads();
    if (preferences.updateChecks && isCheckDue(preferences.lastUpdateCheckAt, Date.now())) {
      // Nobody asked for this check, so a failure stays silent and the next unlock tries again.
      void lookUp().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs at each unlock and when checks are turned on
  }, [status, preferences.updateChecks]);

  return (
    <UpdatesContext.Provider value={{ update, checkState, progress, installFailed, check, install }}>
      {children}
    </UpdatesContext.Provider>
  );
}
