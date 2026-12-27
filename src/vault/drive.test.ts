import {
  deleteDriveBackup,
  downloadDriveBackup,
  DRIVE_FILE_NAME,
  DriveError,
  findDriveBackup,
  uploadDriveBackup,
} from './drive';

type Stored = { id: string; name: string; parents: string[]; content: string; modifiedTime: string };

/** A small stand-in for Google Drive that keeps files in memory and records every request. */
function makeDrive(options: { token?: string; offline?: boolean } = {}) {
  const files: Stored[] = [];
  const requests: { method: string; url: string }[] = [];
  const reply = (status: number, body: unknown = {}) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => String(body),
  });

  const fetcher = (async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? 'GET';
    requests.push({ method, url });
    if (options.offline) throw new TypeError('Network request failed');
    const headers = init.headers as Record<string, string>;
    if (headers.Authorization !== `Bearer ${options.token ?? 'good-token'}`) return reply(401);

    const address = new URL(url);
    const id = address.pathname.split('/files/')[1];
    if (method === 'GET' && !id) {
      if (address.searchParams.get('spaces') !== 'appDataFolder') return reply(400);
      const found = files.filter((file) => address.searchParams.get('q') === `name = '${file.name}'`);
      return reply(200, { files: found.map((f) => ({ id: f.id, modifiedTime: f.modifiedTime, size: `${f.content.length}` })) });
    }
    if (method === 'GET') return reply(200, files.find((file) => file.id === id)?.content);
    if (method === 'POST') {
      const [, metadataPart, contentPart] = String(init.body).split('--localvault-backup-boundary');
      const metadata = JSON.parse(metadataPart.split('\r\n\r\n')[1]);
      const content = contentPart.split('\r\n\r\n')[1].replace(/\r\n$/, '');
      files.push({ id: `file${files.length + 1}`, ...metadata, content, modifiedTime: '2026-12-27T10:00:00.000Z' });
      return reply(200);
    }
    const file = files.find((candidate) => candidate.id === id);
    if (!file) return reply(404);
    if (method === 'PATCH') {
      file.content = String(init.body);
      file.modifiedTime = '2026-12-28T10:00:00.000Z';
    } else if (method === 'DELETE') files.splice(files.indexOf(file), 1);
    return reply(method === 'DELETE' ? 204 : 200);
  }) as unknown as typeof fetch;

  return { fetcher, files, requests };
}

const ENCRYPTED = '{"format":"localvault","kind":"backup","data":"b64+/=="}';

describe('Drive backup', () => {
  it('finds nothing in a new account', async () => {
    const { fetcher } = makeDrive();

    expect(await findDriveBackup('good-token', fetcher)).toBeNull();
    expect(await downloadDriveBackup('good-token', fetcher)).toBeNull();
  });

  it('saves the first backup into the hidden app folder and reads it back unchanged', async () => {
    const { fetcher, files } = makeDrive();

    await uploadDriveBackup('good-token', ENCRYPTED, fetcher);

    expect(files).toEqual([expect.objectContaining({ name: DRIVE_FILE_NAME, parents: ['appDataFolder'] })]);
    expect(await downloadDriveBackup('good-token', fetcher)).toBe(ENCRYPTED);
  });

  it('replaces the backup instead of piling up copies', async () => {
    const { fetcher, files } = makeDrive();
    await uploadDriveBackup('good-token', 'first', fetcher);

    await uploadDriveBackup('good-token', 'second', fetcher);

    expect(files).toHaveLength(1);
    expect(await downloadDriveBackup('good-token', fetcher)).toBe('second');
  });

  it('reports when the backup was last saved and its size', async () => {
    const { fetcher } = makeDrive();
    await uploadDriveBackup('good-token', ENCRYPTED, fetcher);

    expect(await findDriveBackup('good-token', fetcher)).toEqual({
      id: 'file1',
      modifiedAt: Date.parse('2026-12-27T10:00:00.000Z'),
      size: ENCRYPTED.length,
    });
  });

  it('deletes the backup when asked', async () => {
    const { fetcher, files } = makeDrive();
    await uploadDriveBackup('good-token', ENCRYPTED, fetcher);

    await deleteDriveBackup('good-token', fetcher);

    expect(files).toEqual([]);
  });

  it('only ever talks to Google', async () => {
    const { fetcher, requests } = makeDrive();
    await uploadDriveBackup('good-token', ENCRYPTED, fetcher);
    await downloadDriveBackup('good-token', fetcher);

    for (const request of requests) expect(new URL(request.url).host).toBe('www.googleapis.com');
  });

  it('says sign-in is needed again when the token is refused', async () => {
    const { fetcher } = makeDrive();

    await expect(uploadDriveBackup('expired-token', ENCRYPTED, fetcher)).rejects.toMatchObject({ reason: 'signed-out' });
  });

  it('says offline when there is no connection', async () => {
    const { fetcher } = makeDrive({ offline: true });

    const failure = await findDriveBackup('good-token', fetcher).catch((error) => error);

    expect(failure).toBeInstanceOf(DriveError);
    expect(failure.reason).toBe('offline');
  });
});
