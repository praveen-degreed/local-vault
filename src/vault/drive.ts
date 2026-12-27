/**
 * Keeps one encrypted backup file in the app's own hidden folder on Google Drive.
 * Only the already-encrypted backup text ever goes through here; Drive never sees a password.
 * The app can reach nothing else on the person's Drive (scope drive.appdata).
 */
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
export const DRIVE_FILE_NAME = 'LocalVault.lvbackup';

const FILES = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

export type DriveBackupInfo = { id: string; modifiedAt: number; size: number };

/** Why a Drive request failed: 'signed-out' means the token was refused and sign-in is needed again. */
export class DriveError extends Error {
  constructor(
    readonly reason: 'signed-out' | 'offline' | 'failed',
    detail: string,
  ) {
    super(`Google Drive: ${detail}`);
    this.name = 'DriveError';
  }
}

async function send(fetcher: typeof fetch, token: string, url: string, init: RequestInit = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetcher(url, {
      ...init,
      headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new DriveError('offline', 'no connection');
  }
  if (response.status === 401) throw new DriveError('signed-out', 'sign-in has expired');
  if (!response.ok) throw new DriveError('failed', `request refused (${response.status})`);
  return response;
}

/** The backup in Drive, or null when there is none yet. The newest wins if there is ever more than one. */
export async function findDriveBackup(token: string, fetcher: typeof fetch = fetch): Promise<DriveBackupInfo | null> {
  const query = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name = '${DRIVE_FILE_NAME}'`,
    orderBy: 'modifiedTime desc',
    pageSize: '1',
    fields: 'files(id,modifiedTime,size)',
  });
  const response = await send(fetcher, token, `${FILES}?${query}`);
  const { files } = (await response.json()) as { files?: { id: string; modifiedTime: string; size?: string }[] };
  const file = files?.[0];
  return file ? { id: file.id, modifiedAt: Date.parse(file.modifiedTime), size: Number(file.size ?? 0) } : null;
}

/** Saves the encrypted backup, replacing the one already there. */
export async function uploadDriveBackup(token: string, encrypted: string, fetcher: typeof fetch = fetch): Promise<void> {
  const existing = await findDriveBackup(token, fetcher);
  if (existing) {
    await send(fetcher, token, `${UPLOAD}/${existing.id}?uploadType=media`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: encrypted,
    });
    return;
  }

  const boundary = 'localvault-backup-boundary';
  const metadata = JSON.stringify({ name: DRIVE_FILE_NAME, parents: ['appDataFolder'] });
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
    `--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n${encrypted}\r\n--${boundary}--`;
  await send(fetcher, token, `${UPLOAD}?uploadType=multipart`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
}

/** The encrypted backup text from Drive, or null when there is none. */
export async function downloadDriveBackup(token: string, fetcher: typeof fetch = fetch): Promise<string | null> {
  const existing = await findDriveBackup(token, fetcher);
  if (existing == null) return null;
  const response = await send(fetcher, token, `${FILES}/${existing.id}?alt=media`);
  return response.text();
}

/** Removes the backup from Drive. Used when the person disconnects and asks for it to be deleted. */
export async function deleteDriveBackup(token: string, fetcher: typeof fetch = fetch): Promise<void> {
  const existing = await findDriveBackup(token, fetcher);
  if (existing) await send(fetcher, token, `${FILES}/${existing.id}`, { method: 'DELETE' });
}
