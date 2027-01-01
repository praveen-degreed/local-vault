import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

type Props = {
  /** Only the middle row, for a screen that also holds a field and a keyboard. */
  compact?: boolean;
};

/** The picture of the theme, above the welcome and lock screens. */
export function KeyholeArt({ compact = false }: Props) {
  const { art } = useTheme();

  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.art}>
      {art === 'shapes' && <Shapes compact={compact} />}
      {art === 'logo' && <Logo compact={compact} />}
      {art === 'keyhole' && <Keyhole compact={compact} />}
    </View>
  );
}

/** Coloured shapes around a keyhole. */
function Shapes({ compact }: Required<Props>) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const [orange, blue, pink, purple, mint, yellow] = theme.tiles.map((block) => block.background);
  // On a short phone the picture gets smaller, so the buttons below still fit.
  const side = Math.min(width, height * 0.42);

  return (
    <Svg
      width={compact ? width : side}
      height={compact ? Math.min(width, 480) / 3 : side}
      viewBox={compact ? '0 101 300 98' : '0 0 300 300'}>
      <Rect width={100} height={100} fill={blue} />
      <Path d="M100 0a100 100 0 0 1 100 100H100z" fill={yellow} />
      <Circle cx={250} cy={50} r={50} fill={pink} />
      <Path d="M100 100A100 100 0 0 0 0 200h100z" fill={orange} />
      <Circle cx={150} cy={150} r={50} fill={theme.primary} />
      <Path d="M200 100h100a100 100 0 0 1-100 100z" fill={blue} />
      <Circle cx={50} cy={250} r={50} fill={mint} />
      <Rect x={100} y={200} width={100} height={100} fill={purple} />
      <Path d="M200 200h100v100a100 100 0 0 1-100-100z" fill={yellow} />
      <Circle cx={150} cy={140} r={13} fill={theme.onPrimary} />
      <Path d="M144 146h12l5.5 29h-23z" fill={theme.onPrimary} />
    </Svg>
  );
}

/** The app icon, with room around it. scripts/build-app-icon.py draws the same shapes. */
function Logo({ compact }: Required<Props>) {
  const { height } = useWindowDimensions();
  const size = compact ? 76 : 128;

  return (
    <View style={[styles.logo, { height: compact ? 120 : height * 0.38 }]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Rect width={100} height={100} rx={27} fill="#FFFFFF" />
        <Rect x={19} y={19} width={29} height={29} rx={8.5} fill="#FF8A3D" />
        <Rect x={52} y={19} width={29} height={29} rx={8.5} fill="#5FD3A6" />
        <Rect x={19} y={52} width={29} height={29} rx={8.5} fill="#FF9EC4" />
        <Rect x={52} y={52} width={29} height={29} rx={8.5} fill="#FFD23F" />
        <Circle cx={66.5} cy={60.8} r={6.2} fill="#14151A" />
        <Path d="M63.8 63h5.4l3 14.2H60.8z" fill="#14151A" />
      </Svg>
    </View>
  );
}

/** One very large keyhole that runs off the bottom of a filled area. */
function Keyhole({ compact }: Required<Props>) {
  const theme = useTheme();
  const { height } = useWindowDimensions();

  return (
    <View style={[styles.keyhole, { height: compact ? 130 : height * 0.4, backgroundColor: theme.primary }]}>
      <Svg width="100%" height="86%" viewBox="0 0 200 270" preserveAspectRatio="xMidYMax meet">
        <Circle cx={100} cy={85} r={80} fill={theme.onPrimary} />
        <Path d="M66 130h68l66 140H0z" fill={theme.onPrimary} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: 'center' },
  logo: { justifyContent: 'center' },
  keyhole: { alignSelf: 'stretch', justifyContent: 'flex-end' },
});
