import { detectImageType, fetchSiteIcon, getFetchableHost, toDataUri } from './site-icons';

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3];
const ICO = [0, 0, 1, 0, 1, 0, 16, 16];

/** A stand-in for the network: answers each URL from the table, and records what was asked. */
function makeNetwork(replies: Record<string, { status?: number; bytes?: number[] } | 'offline'>) {
  const asked: { url: string; credentials?: string; headers?: Record<string, string> }[] = [];
  const fetcher = (async (url: string, options?: RequestInit) => {
    asked.push({ url, credentials: options?.credentials, headers: options?.headers as Record<string, string> });
    const reply = replies[url];
    if (reply === 'offline') throw new TypeError('Network request failed');
    const status = reply?.status ?? (reply ? 200 : 404);
    return {
      ok: status >= 200 && status < 300,
      arrayBuffer: async () => new Uint8Array(reply?.bytes ?? []).buffer,
    };
  }) as unknown as typeof fetch;
  return { fetcher, asked };
}

describe('getFetchableHost', () => {
  it.each([
    ['https://www.netflix.com/login', 'netflix.com'],
    ['shop.example.co.uk', 'shop.example.co.uk'],
  ])('allows %p', (website, host) => {
    expect(getFetchableHost(website)).toBe(host);
  });

  it.each(['', 'router', '192.168.1.1', 'nas.local', 'printer.lan', 'localhost', 'http://10.0.0.2:8080'])(
    'refuses %p',
    (website) => {
      expect(getFetchableHost(website)).toBeNull();
    },
  );
});

describe('detectImageType', () => {
  it('recognises PNG, JPEG and WebP by their first bytes', () => {
    expect(detectImageType(new Uint8Array(PNG))).toBe('image/png');
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(detectImageType(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))).toBe(
      'image/webp',
    );
  });

  it('refuses anything else, such as an HTML error page or an ICO file', () => {
    expect(detectImageType(new TextEncoder().encode('<!doctype html>'))).toBeNull();
    expect(detectImageType(new Uint8Array(ICO))).toBeNull();
  });
});

describe('toDataUri', () => {
  it('makes the address an image is stored and shown as', () => {
    expect(toDataUri({ mime: 'image/png', base64: 'AAEC' })).toBe('data:image/png;base64,AAEC');
  });
});

describe('fetchSiteIcon', () => {
  it('returns the first icon the site has', async () => {
    const { fetcher } = makeNetwork({ 'https://example.com/apple-touch-icon.png': { bytes: PNG } });

    expect(await fetchSiteIcon('example.com', fetcher)).toEqual({
      mime: 'image/png',
      base64: btoa(String.fromCharCode(...PNG)),
    });
  });

  it('tries the next address when one is missing', async () => {
    const { fetcher, asked } = makeNetwork({ 'https://example.com/favicon.png': { bytes: PNG } });

    expect((await fetchSiteIcon('example.com', fetcher))?.mime).toBe('image/png');
    expect(asked.map((request) => request.url)).toEqual([
      'https://example.com/apple-touch-icon.png',
      'https://example.com/favicon.png',
    ]);
  });

  it('asks only the site itself, over https, without credentials', async () => {
    const { fetcher, asked } = makeNetwork({});

    await fetchSiteIcon('http://www.example.com/account?id=7', fetcher);

    expect(asked).toHaveLength(3);
    for (const request of asked) {
      expect(request.url.startsWith('https://example.com/')).toBe(true);
      expect(request.credentials).toBe('omit');
    }
  });

  it('says which app is asking, because many sites refuse a request that does not', async () => {
    const { fetcher, asked } = makeNetwork({});

    await fetchSiteIcon('example.com', fetcher);

    expect(asked[0].headers?.['User-Agent']).toContain('LocalVault');
  });

  it('gives nothing when offline', async () => {
    const { fetcher } = makeNetwork({
      'https://example.com/apple-touch-icon.png': 'offline',
      'https://example.com/favicon.png': 'offline',
      'https://example.com/favicon.ico': 'offline',
    });

    expect(await fetchSiteIcon('example.com', fetcher)).toBeNull();
  });

  it('gives nothing when the site only has an ICO file or an error page', async () => {
    const { fetcher } = makeNetwork({
      'https://example.com/apple-touch-icon.png': { bytes: [...new TextEncoder().encode('<html>Not found')] },
      'https://example.com/favicon.ico': { bytes: ICO },
    });

    expect(await fetchSiteIcon('example.com', fetcher)).toBeNull();
  });

  it('refuses a file larger than 200 KB', async () => {
    const huge = [...PNG, ...new Array(200 * 1024).fill(0)];
    const { fetcher } = makeNetwork({ 'https://example.com/apple-touch-icon.png': { bytes: huge } });

    expect(await fetchSiteIcon('example.com', fetcher)).toBeNull();
  });

  it('makes no request for a local or missing website', async () => {
    const { fetcher, asked } = makeNetwork({});

    expect(await fetchSiteIcon('192.168.1.1', fetcher)).toBeNull();
    expect(await fetchSiteIcon('', fetcher)).toBeNull();
    expect(asked).toEqual([]);
  });
});
