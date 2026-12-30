import { Platform, type TextStyle } from 'react-native';

/** The colour behind the splash screen and the app icon. */
export const SPLASH_COLOR = '#0B5C8A';

/** Everything that makes up a look. Screens read these and never name a colour, a font or a corner themselves. */
export type Theme = {
  background: string;
  text: string;
  textSecondary: string;
  /** Fills cards, fields and quiet buttons. */
  card: string;
  border: string;
  /** Links and icons that can be tapped. */
  accentText: string;
  /** The main button, and what is chosen among several. */
  primary: string;
  onPrimary: string;
  /** Behind the white knob of a switch that is on. */
  switchOn: string;
  danger: string;
  success: string;
  /** The coloured blocks of an entry, in the order of `TILE_COLORS`. */
  tiles: readonly Block[];
  /** Blocks that say how something is going. */
  good: Block;
  attention: Block;
  font: string;
  titleWeight: TextStyle['fontWeight'];
  radius: { card: number; button: number; field: number; tabBar: number; header: number };
};

/**
 * A filled area and what is written on it. `shade` sets a button or a large mark apart from the background, and
 * `onDark` says whether the clock and battery above it have to be white.
 */
export type Block = { background: string; text: string; shade: string; onDark: boolean };

const INK = '#14151A';
const WHITE = '#FFFFFF';

const bright = (background: string): Block => ({ background, text: INK, shade: 'rgba(20,21,26,0.10)', onDark: false });
const deep = (background: string): Block => ({ background, text: WHITE, shade: 'rgba(255,255,255,0.18)', onDark: true });

const mint = bright('#5FD3A6');
const yellow = bright('#FFD23F');

const colourShapes = {
  tiles: [bright('#FF8A3D'), deep('#2447D8'), bright('#FF9EC4'), deep('#6B3FD4'), mint, yellow],
  good: mint,
  attention: yellow,
  font: 'Bricolage Grotesque',
  titleWeight: '800',
  radius: { card: 26, button: 30, field: 20, tabBar: 34, header: 40 },
} as const;

export const THEMES: Record<'colour', { light: Theme; dark: Theme }> = {
  colour: {
    light: {
      ...colourShapes,
      background: WHITE,
      text: INK,
      textSecondary: '#5A5D68',
      card: '#F0F1F4',
      border: '#DCDEE5',
      accentText: '#2447D8',
      primary: INK,
      onPrimary: WHITE,
      switchOn: '#2447D8',
      danger: '#B3261E',
      success: '#17683F',
    },
    dark: {
      ...colourShapes,
      background: '#0F1014',
      text: '#F6F6F8',
      textSecondary: '#B4B6C0',
      card: '#1E2027',
      border: '#343741',
      accentText: '#AFC0FF',
      primary: '#F6F6F8',
      onPrimary: '#0F1014',
      switchOn: '#5B78F0',
      danger: '#FFB4A8',
      success: '#8FE3BE',
    },
  },
};

export const Mono = Platform.select({ ios: 'ui-monospace', default: 'monospace' });

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
