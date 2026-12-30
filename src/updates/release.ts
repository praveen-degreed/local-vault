/** Where releases are published. A copy of this project with its own signing key should name its own repository. */
export const RELEASE_REPO = 'praveen-degreed/local-vault';

export type Update = {
  /** As people see it, such as "0.5.0". */
  version: string;
  /** Android's build number. Android installs an update only when this is higher than the installed one. */
  build: number;
  url: string;
  /** Size of the download in bytes. */
  size: number;
};

const TIMEOUT_MS = 10_000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Reads a release tag such as v0.5 or 1.2.3 the way scripts/set-version.mjs does when it builds that release. */
export function parseReleaseTag(tag: string): { version: string; build: number } | null {
  const match = /^v?(\d+)\.(\d{1,2})(?:\.(\d{1,2}))?$/.exec(tag);
  if (match == null) return null;
  const [major, minor, patch] = match.slice(1).map((part) => Number(part ?? 0));
  return { version: `${major}.${minor}.${patch}`, build: major * 10000 + minor * 100 + patch };
}

type Release = { tag_name?: string; assets?: { name: string; size: number; browser_download_url: string }[] };

/**
 * The update a release offers over the installed build, or null when it is not newer. A release also
 * offers nothing while its app is still being built, which takes about 20 minutes after publishing.
 */
export function getUpdate(release: Release, installedBuild: number): Update | null {
  const tag = release.tag_name ?? '';
  const parsed = parseReleaseTag(tag);
  if (parsed == null || parsed.build <= installedBuild) return null;
  const url = `https://github.com/${RELEASE_REPO}/releases/download/${tag}/LocalVault-${tag}.apk`;
  const asset = release.assets?.find((file) => file.browser_download_url === url);
  return asset ? { ...parsed, url, size: asset.size } : null;
}

/** Asks GitHub for the newest release. Throws when GitHub cannot be reached or does not answer properly. */
export async function fetchUpdate(installedBuild: number, fetcher: typeof fetch = fetch): Promise<Update | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const response = await fetcher(`https://api.github.com/repos/${RELEASE_REPO}/releases/latest`, {
      credentials: 'omit',
      headers: { Accept: 'application/vnd.github+json' },
      signal: abort.signal,
    });
    if (!response.ok) throw new Error(`GitHub refused the request (${response.status})`);
    return getUpdate((await response.json()) as Release, installedBuild);
  } finally {
    clearTimeout(timer);
  }
}

/** Automatic checks run at most once a day. A clock that was set back does not stop them. */
export function isCheckDue(lastCheckAt: number | null, now: number): boolean {
  return lastCheckAt == null || now - lastCheckAt >= DAY_MS || now < lastCheckAt;
}
