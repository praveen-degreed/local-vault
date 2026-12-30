import { fetchUpdate, getUpdate, isCheckDue, parseReleaseTag, RELEASE_REPO } from './release';

const apk = (tag: string, name = `LocalVault-${tag}.apk`) => ({
  name,
  size: 54_000_000,
  browser_download_url: `https://github.com/${RELEASE_REPO}/releases/download/${tag}/${name}`,
});

describe('parseReleaseTag', () => {
  it.each([
    ['v0.4', '0.4.0', 400],
    ['v0.10', '0.10.0', 1000],
    ['1.2.3', '1.2.3', 10203],
  ])('reads %s', (tag, version, build) => {
    expect(parseReleaseTag(tag)).toEqual({ version, build });
  });

  it.each(['', 'latest', 'v1', 'v1.2.3-beta', 'v1.100'])('refuses "%s"', (tag) => {
    expect(parseReleaseTag(tag)).toBeNull();
  });
});

describe('getUpdate', () => {
  it('offers a newer release', () => {
    expect(getUpdate({ tag_name: 'v0.5', assets: [apk('v0.5')] }, 400)).toEqual({
      version: '0.5.0',
      build: 500,
      url: `https://github.com/${RELEASE_REPO}/releases/download/v0.5/LocalVault-v0.5.apk`,
      size: 54_000_000,
    });
  });

  it('compares numbers, so 0.10 is newer than 0.9', () => {
    expect(getUpdate({ tag_name: 'v0.10', assets: [apk('v0.10')] }, 900)?.version).toBe('0.10.0');
  });

  it('offers nothing for the installed or an older version', () => {
    expect(getUpdate({ tag_name: 'v0.4', assets: [apk('v0.4')] }, 400)).toBeNull();
    expect(getUpdate({ tag_name: 'v0.3', assets: [apk('v0.3')] }, 400)).toBeNull();
  });

  it('waits until the app is attached to the release', () => {
    expect(getUpdate({ tag_name: 'v0.5', assets: [] }, 400)).toBeNull();
    expect(getUpdate({ tag_name: 'v0.5' }, 400)).toBeNull();
  });

  it('ignores other files and files kept somewhere else', () => {
    const elsewhere = { ...apk('v0.5'), browser_download_url: 'https://example.com/LocalVault-v0.5.apk' };
    expect(getUpdate({ tag_name: 'v0.5', assets: [apk('v0.5', 'other.apk'), elsewhere] }, 400)).toBeNull();
  });
});

describe('fetchUpdate', () => {
  it('asks GitHub for the newest release', async () => {
    const fetcher = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ tag_name: 'v0.5', assets: [apk('v0.5')] }),
    });
    await expect(fetchUpdate(400, fetcher)).resolves.toMatchObject({ version: '0.5.0' });
    expect(fetcher.mock.calls[0][0]).toBe(`https://api.github.com/repos/${RELEASE_REPO}/releases/latest`);
  });

  it('fails when GitHub refuses, rather than saying the app is up to date', async () => {
    const fetcher = jest.fn().mockResolvedValue({ ok: false, status: 403 });
    await expect(fetchUpdate(400, fetcher)).rejects.toThrow('403');
  });
});

describe('isCheckDue', () => {
  const now = Date.UTC(2027, 0, 10);
  const hour = 60 * 60 * 1000;

  it('checks once a day', () => {
    expect(isCheckDue(null, now)).toBe(true);
    expect(isCheckDue(now - 23 * hour, now)).toBe(false);
    expect(isCheckDue(now - 24 * hour, now)).toBe(true);
  });

  it('is not stopped by a clock that was set back', () => {
    expect(isCheckDue(now + 48 * hour, now)).toBe(true);
  });
});
