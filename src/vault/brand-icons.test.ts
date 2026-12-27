import { findBrandIcon, getHost, pickGlyphColor } from './brand-icons';
import { BRAND_ICONS } from './brand-icons.generated';

describe('getHost', () => {
  it.each([
    ['https://www.Netflix.com/login?next=1', 'netflix.com'],
    ['netflix.com', 'netflix.com'],
    ['  http://mail.google.com:443/u/0 ', 'mail.google.com'],
    ['', ''],
  ])('reads %p as %p', (typed, host) => {
    expect(getHost(typed)).toBe(host);
  });
});

describe('findBrandIcon', () => {
  it('finds a brand by its website', () => {
    expect(findBrandIcon('My films', 'https://www.netflix.com')?.name).toBe('Netflix');
  });

  it('matches a subdomain of a brand', () => {
    expect(findBrandIcon('Work board', 'mycompany.atlassian.net')?.name).toBe('Jira');
  });

  it('prefers the most specific domain', () => {
    expect(findBrandIcon('Mail', 'mail.google.com')?.name).toBe('Gmail');
    expect(findBrandIcon('Account', 'accounts.google.com')?.name).toBe('Google');
  });

  it('does not match a look-alike domain', () => {
    expect(findBrandIcon('Netflix', 'netflix.com.evil.example')).toBeNull();
    expect(findBrandIcon('Films', 'notnetflix.com')).toBeNull();
  });

  it('uses the name when there is no website', () => {
    expect(findBrandIcon('  git hub ', '')?.name).toBe('GitHub');
  });

  it('lets the website win over the name', () => {
    expect(findBrandIcon('Netflix', 'spotify.com')?.name).toBe('Spotify');
  });

  it('returns nothing for an unknown service, so the letter tile is used', () => {
    expect(findBrandIcon('Home wifi', '')).toBeNull();
    expect(findBrandIcon('Local shop', 'shop.example')).toBeNull();
  });
});

describe('built-in icon data', () => {
  it('has a colour, a drawing and at least one domain for every brand', () => {
    for (const icon of BRAND_ICONS) {
      expect(icon.color).toMatch(/^#[0-9A-F]{6}$/i);
      expect(icon.path.length).toBeGreaterThan(20);
      expect(icon.domains.length).toBeGreaterThan(0);
    }
  });

  it('gives each domain to one brand only', () => {
    const domains = BRAND_ICONS.flatMap((icon) => icon.domains);

    expect(new Set(domains).size).toBe(domains.length);
  });
});

describe('pickGlyphColor', () => {
  it('is white on a dark colour and dark on a light one', () => {
    expect(pickGlyphColor('#E50914')).toBe('#FFFFFF');
    expect(pickGlyphColor('#FFFC00')).toBe('#10212A');
  });
});
