import { useEffect, useRef, useState } from 'react';

import { serializeBackup } from './backup';
import { DriveError, uploadDriveBackup } from './drive';
import { withDrive } from './drive-account';
import { clearDriveBackupPending, isDriveBackupPending } from './drive-pending';
import { useEntries } from './entries-context';
import { usePreferences } from './preferences';
import { useVault } from './session';

/**
 * Keeps the Google Drive backup up to date while Drive is connected: after every change, and at
 * the next unlock when an earlier try failed. Shows nothing. Only the encrypted backup is sent.
 */
export function DriveSync() {
  const vault = useVault();
  const { entries, cards, accounts, ready, revision } = useEntries();
  const { preferences, change } = usePreferences();
  const connected = preferences.driveEmail != null;
  const running = useRef(false);
  const savedRevision = useRef(0);
  const newestRevision = useRef(0);
  const [finished, setFinished] = useState(0);

  useEffect(() => {
    newestRevision.current = revision;
    if (!ready || !connected || running.current) return;
    running.current = true;

    void (async () => {
      const started = revision;
      try {
        if (started <= savedRevision.current && !(await isDriveBackupPending())) return;
        const now = Date.now();
        const encrypted = await vault.sealBackup(serializeBackup({ entries, cards, accounts }, now));
        await withDrive((token) => uploadDriveBackup(token, encrypted));
        savedRevision.current = started;
        if (newestRevision.current === started) await clearDriveBackupPending();
        change({ lastDriveBackupAt: now, lastBackupAt: now, driveProblem: null });
        // Look again, in case something changed while this upload was on its way.
        setFinished((count) => count + 1);
      } catch (error) {
        // Stays pending; the next change or unlock tries again.
        change({ driveProblem: error instanceof DriveError ? error.reason : 'failed' });
      } finally {
        running.current = false;
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the vault changes, not when helpers are recreated
  }, [ready, connected, revision, finished]);

  return null;
}
