import { Platform, type TextStyle } from 'react-native';

/** The colours behind the splash screen, the same as in app.json. */
export const SPLASH_COLORS = { light: '#FFFFFF', dark: '#14151A' };

export type ThemeName = 'colour' | 'calm' | 'bold';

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
  tabBar: { background: string; border: string; text: string; selected: string; onSelected: string };
  /** Behind the white knob of a switch that is on. */
  switchOn: string;
  danger: string;
  success: string;
  /** An entry in the grid, in the order of `TILE_COLORS`. */
  tiles: readonly Block[];
  /** The small square with the first letter of an entry, in the same order. */
  squares: readonly Block[];
  /** Bank cards, in the same order. */
  cards: readonly Block[];
  cardFinish: 'flat' | 'gradient';
  /** Whether a tile shows that square, or the letter or brand mark straight on its own colour. */
  tileMark: 'square' | 'plain';
  /** The top of an entry's own screen, in the same order. */
  headers: readonly Block[];
  /** Blocks that say how something is going. */
  good: Block;
  attention: Block;
  /** The picture on the welcome and lock screens. */
  art: 'shapes' | 'logo' | 'keyhole';
  font: string;
  /** For titles and the names of entries. */
  heading: { fontFamily: string; fontWeight: TextStyle['fontWeight'] };
  titleSize: number;
  nameSize: number;
  radius: { card: number; button: number; field: number; tabBar: number; header: number };
};

/** A filled area and what is on it. */
export type Block = {
  background: string;
  text: string;
  /** Less important text. */
  detail: string;
  /** Sets a very large mark apart from the background. */
  shade: string;
  /** A round button with an icon. */
  button: string;
  onButton: string;
  /** Whether the clock and battery above it have to be white. */
  onDark: boolean;
};

const INK = '#14151A';
const WHITE = '#FFFFFF';

const makeBlock = (background: string, text: string, onDark: boolean, changes: Partial<Block> = {}): Block => {
  const shade = onDark ? 'rgba(255,255,255,0.18)' : 'rgba(20,21,26,0.10)';
  return { background, text, detail: text, shade, button: shade, onButton: text, onDark, ...changes };
};

const bright = (background: string) => makeBlock(background, INK, false);
const deep = (background: string) => makeBlock(background, WHITE, true);

const mint = bright('#5FD3A6');
const yellow = bright('#FFD23F');
const colourBlocks = [bright('#FF8A3D'), deep('#2447D8'), bright('#FF9EC4'), deep('#6B3FD4'), mint, yellow];

const colourShapes = {
  tiles: colourBlocks,
  squares: colourBlocks,
  cards: colourBlocks,
  cardFinish: 'flat',
  tileMark: 'plain',
  headers: colourBlocks,
  good: mint,
  attention: yellow,
  art: 'shapes',
  font: 'Bricolage Grotesque',
  heading: { fontFamily: 'Bricolage Grotesque', fontWeight: '800' },
  titleSize: 42,
  nameSize: 18,
  radius: { card: 26, button: 30, field: 20, tabBar: 34, header: 40 },
} as const;

/** Calm keeps colour for the small squares. Everything else is the colour of a card. */
function makeCalmShapes(card: string, text: string, detail: string, accent: string, shade: string, dark: boolean) {
  const tile = makeBlock(card, text, dark, { detail, button: 'transparent', onButton: accent });
  const header = makeBlock(card, text, dark, { detail, shade, button: shade });

  return {
    tiles: Array<Block>(6).fill(tile),
    squares: ['#8A4B08', '#1F4E9E', '#A3122B', '#5B3A9E', '#157A3C', '#24292F'].map(deep),
    cards: ['#24292F', '#3D45D6', '#A3122B', '#5B3A9E', '#157A3C', '#8A4B08'].map(deep),
    cardFinish: 'gradient',
    tileMark: 'square',
    headers: Array<Block>(6).fill(header),
    good: tile,
    attention: tile,
    art: 'logo',
    font: 'Inter',
    heading: { fontFamily: 'Inter', fontWeight: '700' },
    titleSize: 36,
    nameSize: 17,
    radius: { card: 22, button: 26, field: 18, tabBar: 34, header: 30 },
  } as const;
}

const ORANGE = '#FF5A26';
const COAL = '#0C0E12';
const FOG = '#F3F5F7';

/** Bold has three kinds of tile: orange, the opposite of the background, and the colour of a card. */
function makeBoldShapes(card: string, text: string, dark: boolean) {
  const clear = { button: 'transparent' };
  const orange = makeBlock(ORANGE, COAL, false, clear);
  const opposite = dark ? makeBlock(FOG, COAL, false, clear) : makeBlock(COAL, FOG, true, clear);
  const plain = makeBlock(card, text, dark, clear);

  return {
    tiles: [orange, opposite, plain, orange, opposite, plain],
    squares: Array<Block>(6).fill(opposite),
    cards: [opposite, orange, plain, opposite, orange, plain],
    cardFinish: 'flat',
    tileMark: 'plain',
    headers: Array<Block>(6).fill(makeBlock(ORANGE, COAL, false, { button: COAL, onButton: FOG })),
    good: plain,
    attention: plain,
    art: 'keyhole',
    font: 'Archivo',
    heading: { fontFamily: 'Archivo Narrow', fontWeight: '700' },
    titleSize: 54,
    nameSize: 23,
    radius: { card: 0, button: 0, field: 0, tabBar: 0, header: 0 },
  } as const;
}

export const THEMES: Record<ThemeName, { label: string; light: Theme; dark: Theme }> = {
  colour: {
    label: 'Colour',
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
      tabBar: { background: '#F0F1F4', border: '#DCDEE5', text: '#5A5D68', selected: INK, onSelected: WHITE },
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
      tabBar: {
        background: '#1E2027',
        border: '#343741',
        text: '#B4B6C0',
        selected: '#F6F6F8',
        onSelected: '#0F1014',
      },
      switchOn: '#5B78F0',
      danger: '#FFB4A8',
      success: '#8FE3BE',
    },
  },
  calm: {
    label: 'Calm',
    light: {
      ...makeCalmShapes(WHITE, '#111114', '#5F5F68', '#3D45D6', '#EEEFF8', false),
      background: '#F2F2F7',
      text: '#111114',
      textSecondary: '#5F5F68',
      card: WHITE,
      border: '#E3E3E9',
      accentText: '#3D45D6',
      primary: '#3D45D6',
      onPrimary: WHITE,
      tabBar: { background: WHITE, border: '#E3E3E9', text: '#5F5F68', selected: '#E6E8FF', onSelected: '#3D45D6' },
      switchOn: '#3D45D6',
      danger: '#B3261E',
      success: '#17683F',
    },
    dark: {
      ...makeCalmShapes('#1C1C1F', WHITE, '#A5A5AE', '#A9B4FF', '#2C2C31', true),
      background: '#000000',
      text: WHITE,
      textSecondary: '#A5A5AE',
      card: '#1C1C1F',
      border: '#38383D',
      accentText: '#A9B4FF',
      primary: '#A9B4FF',
      onPrimary: '#0B1040',
      tabBar: {
        background: '#1C1C1F',
        border: '#38383D',
        text: '#A5A5AE',
        selected: '#262A4A',
        onSelected: '#A9B4FF',
      },
      switchOn: '#6A76F0',
      danger: '#FFB4A8',
      success: '#8FE3BE',
    },
  },
  bold: {
    label: 'Bold',
    light: {
      ...makeBoldShapes('#DCE1E7', COAL, false),
      background: '#EDF0F3',
      text: COAL,
      textSecondary: '#4C535C',
      card: '#DCE1E7',
      border: '#BCC4CD',
      accentText: '#A82D04',
      primary: ORANGE,
      onPrimary: COAL,
      tabBar: { background: COAL, border: COAL, text: '#C9CED6', selected: ORANGE, onSelected: COAL },
      switchOn: '#C73A0A',
      danger: '#A31515',
      success: '#14572F',
    },
    dark: {
      ...makeBoldShapes('#1D2026', FOG, true),
      background: COAL,
      text: FOG,
      textSecondary: '#A7ADB6',
      card: '#1D2026',
      border: '#363B45',
      accentText: ORANGE,
      primary: ORANGE,
      onPrimary: COAL,
      tabBar: { background: '#1D2026', border: '#1D2026', text: '#C9CED6', selected: ORANGE, onSelected: COAL },
      switchOn: '#D9430F',
      danger: '#FFB4A8',
      success: '#8FE3BE',
    },
  },
};

export const Mono = Platform.select({ ios: 'ui-monospace', default: 'monospace' });

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
