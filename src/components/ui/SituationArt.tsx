import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { CategoryName } from '@/types';

type Kind = CategoryName | 'Everyday' | 'Interviews' | 'Pitching' | 'Feelings';

/** Situation card illustrations from the HTML prototype. */
export function SituationArt({ kind }: { kind: Kind }) {
  if (kind === 'Feelings' || kind === 'Difficult') {
    return (
      <Svg width={88} height={70} viewBox="0 0 88 70">
        <Rect width={88} height={70} rx={12} fill="#FFE4DC" />
        <Path
          d="M44 54c-12-9-28-20-28-32a14 14 0 0 1 28-2 14 14 0 0 1 28 2c0 12-16 23-28 32z"
          fill="#F2A48A"
          stroke="#8A2E17"
          strokeWidth={3}
        />
      </Svg>
    );
  }
  if (kind === 'Everyday' || kind === 'Networking') {
    return (
      <Svg width={88} height={70} viewBox="0 0 88 70">
        <Rect width={88} height={70} rx={12} fill="#D8ECFB" />
        <Path
          d="M0 22c0-8 6-14 14-14h26c9 0 16 7 16 16s-7 16-16 16H0z"
          fill="#0A3CC2"
        />
        <Path
          d="M88 32c0-2-2-4-4-4H46c-9 0-16 7-16 16s7 16 16 16c3 0 38-2 38-2 2 0 4-2 4-4z"
          fill="#5B97E6"
        />
      </Svg>
    );
  }
  if (kind === 'Interviews' || kind === 'Meetings' || kind === 'Confidence') {
    return (
      <Svg width={88} height={70} viewBox="0 0 88 70">
        <Rect width={88} height={70} rx={12} fill="#E9E3FB" />
        <Rect
          x={18}
          y={14}
          width={58}
          height={42}
          rx={7}
          fill="#C9BCF2"
          stroke="#7B66C9"
          strokeWidth={2.5}
          rotation={-8}
          origin="47, 35"
        />
        <Rect
          x={12}
          y={12}
          width={58}
          height={40}
          rx={7}
          fill="#F5F2FE"
          stroke="#C9BCF2"
          strokeWidth={2}
          rotation={4}
          origin="41, 32"
        />
        <Path
          d="M22 24l40 3M21 32l40 3M20 40l40 3"
          stroke="#5A4A9E"
          strokeWidth={2.8}
          strokeLinecap="round"
        />
      </Svg>
    );
  }
  return (
    <Svg width={88} height={70} viewBox="0 0 88 70">
      <Rect width={88} height={70} rx={12} fill="#FFE0C7" />
      <Circle cx={38} cy={36} r={27} fill="#F7A66A" stroke="#6B3A22" strokeWidth={5} />
      <Circle cx={38} cy={36} r={15} fill="none" stroke="#6B3A22" strokeWidth={5} />
      <Circle cx={38} cy={36} r={4.5} fill="#6B3A22" />
      <Path d="M40 35l37-25" stroke="#14254D" strokeWidth={6} strokeLinecap="round" />
    </Svg>
  );
}
