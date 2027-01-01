import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

const shapes = {
  next: <Path d="M9 6l6 6-6 6" />,
  fingerprint: (
    <Path d="M5 14v-2a7 7 0 0 1 14 0v3M8.5 19c-.6-2-.8-4-.8-7a4.3 4.3 0 0 1 8.6 0c0 3 0 5-.6 7.500M12 12v3c0 2-.1 3.5-.6 5.5" />
  ),
  cloud: <Path d="M7 18a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17 9.5 4.3 4.3 0 0 1 17 18z" />,
  look: (
    <>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M12 3.500v17M12 7.500h7M12 12h8.500M12 16.500h7" />
    </>
  ),
  star: <Path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />,
  trash: <Path d="M5 7h14M10 4h4M7 7l1 13h8l1-13M10 11v5M14 11v5" />,
  back: <Path d="M15 6l-6 6 6 6" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  check: <Path d="M5 12l5 5 9-10" />,
  refresh: <Path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />,
  edit: <Path d="M4 20h4L19 9l-4-4L4 16z" />,
  download: <Path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  file: <Path d="M6 3h8l4 4v14H6zM14 3v4h4" />,
  face: (
    <Path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 10v1M15 10v1M9 15c1.5 1.5 4.5 1.5 6 0" />
  ),
  shield: (
    <>
      <Path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
      <Path d="M9 12l2 2 4-4" />
    </>
  ),
  key: (
    <>
      <Circle cx={8} cy={15} r={4} />
      <Path d="M11 12l9-9M16 7l3 3" />
    </>
  ),
  settings: (
    <>
      <Path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <Circle cx={16} cy={7} r={2} />
      <Circle cx={8} cy={17} r={2} />
    </>
  ),
  lock: (
    <>
      <Rect x={5} y={11} width={14} height={9} rx={2} />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  search: (
    <>
      <Circle cx={11} cy={11} r={6} />
      <Path d="M20 20l-4-4" />
    </>
  ),
  copy: (
    <>
      <Rect x={9} y={9} width={11} height={11} rx={2} />
      <Path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </>
  ),
  share: (
    <>
      <Circle cx={18} cy={5.5} r={2.5} />
      <Circle cx={6} cy={12} r={2.5} />
      <Circle cx={18} cy={18.5} r={2.5} />
      <Path d="M8.3 10.8l7.4-4.1M8.3 13.2l7.4 4.1" />
    </>
  ),
  bank: <Path d="M3 9.5L12 4l9 5.5zM6 10v7.5M12 10v7.5M18 10v7.5M3 20h18" />,
  eye: (
    <>
      <Path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <Circle cx={12} cy={12} r={3} />
    </>
  ),
} as const;

export type IconName = keyof typeof shapes;

export function Icon({ name, color, size = 22 }: { name: IconName; color: ColorValue; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round">
      {shapes[name]}
    </Svg>
  );
}
