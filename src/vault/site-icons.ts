import { getHost } from './brand-icons';

export type SiteIcon = { mime: 'image/png' | 'image/jpeg' | 'image/webp'; base64: string };

const MAX_BYTES = 200 * 1024;
const TIMEOUT_MS = 6000;
// Many sites refuse a request that does not say what is asking. This names the app and nothing about the person.
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (Linux; Android) LocalVault/1.0', Accept: 'image/png,image/jpeg,image/webp' };

/** Where a site usually keeps a good icon, best first. Only ever on the site itself, over https. */
export function getIconUrls(host: string): string[] {
  return [`https://${host}/apple-touch-icon.png`, `https://${host}/favicon.png`, `https://${host}/favicon.ico`];
}

/**
 * The public host to ask for an icon, or null when nothing should be fetched:
 * no website, a bare name, an IP address or a local network name.
 */
export function getFetchableHost(website: string): string | null {
  const host = getHost(website);
  const isName = /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(host);
  const isLocal = /\.(local|lan|home|internal|test|localhost)$/.test(host);
  return isName && !isLocal ? host : null;
}

/** Reads the image type from the first bytes, so a mislabelled or non-image reply is refused. */
export function detectImageType(bytes: Uint8Array): SiteIcon['mime'] | null {
  const starts = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg';
  const isRiff = starts(0x52, 0x49, 0x46, 0x46);
  if (isRiff && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  return null;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

async function fetchImage(url: string, fetcher: typeof fetch): Promise<SiteIcon | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    // No cookies or other credentials go with the request.
    const response = await fetcher(url, { credentials: 'omit', headers: HEADERS, signal: abort.signal });
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_BYTES) return null;
    const mime = detectImageType(bytes);
    return mime ? { mime, base64: toBase64(bytes) } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The form an icon is stored and shown in. */
export function toDataUri(icon: SiteIcon): string {
  return `data:${icon.mime};base64,${icon.base64}`;
}

/**
 * Downloads a site's own icon. Returns null when offline, when the site has none in a format
 * the phone can show, or when the website is not a public address.
 */
export async function fetchSiteIcon(website: string, fetcher: typeof fetch = fetch): Promise<SiteIcon | null> {
  const host = getFetchableHost(website);
  if (host == null) return null;
  for (const url of getIconUrls(host)) {
    const icon = await fetchImage(url, fetcher);
    if (icon) return icon;
  }
  return null;
}
