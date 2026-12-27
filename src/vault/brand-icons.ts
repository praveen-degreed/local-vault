import { BRAND_ICONS, type BrandIcon } from './brand-icons.generated';

const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The host of what was typed as a website: "https://www.Netflix.com/login" gives "netflix.com". */
export function getHost(website: string): string {
  return website
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/[/?#:].*$/, '')
    .replace(/^www\./, '');
}

/**
 * The built-in icon for an entry, or null when there is none. The website decides when it is
 * filled in; the name is used only when there is no website. Nothing is looked up online.
 */
export function findBrandIcon(title: string, website: string): BrandIcon | null {
  const host = getHost(website);
  if (host !== '') {
    // The longest matching domain wins, so mail.google.com is Gmail and not Google.
    let best: { icon: BrandIcon; length: number } | null = null;
    for (const icon of BRAND_ICONS) {
      for (const domain of icon.domains) {
        const matches = host === domain || host.endsWith(`.${domain}`);
        if (matches && (best == null || domain.length > best.length)) best = { icon, length: domain.length };
      }
    }
    return best?.icon ?? null;
  }

  const name = normalize(title);
  if (name === '') return null;
  return BRAND_ICONS.find((icon) => normalize(icon.name) === name) ?? null;
}

/** White on a dark brand colour, near-black on a light one. */
export function pickGlyphColor(background: string): string {
  const [r, g, b] = [1, 3, 5].map((start) => parseInt(background.slice(start, start + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? '#10212A' : '#FFFFFF';
}
