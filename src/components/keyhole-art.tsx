import { useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

type Props = {
  /** Only the middle row, for a screen that also holds a field and a keyboard. */
  compact?: boolean;
};

/** Coloured shapes around a keyhole, across the width of the screen. */
export function KeyholeArt({ compact = false }: Props) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const [orange, blue, pink, purple, mint, yellow] = theme.tiles.map((block) => block.background);
  // On a short phone the picture gets smaller, so the buttons below still fit.
  const side = Math.min(width, height * 0.42);

  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ alignItems: 'center' }}>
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
    </View>
  );
}
