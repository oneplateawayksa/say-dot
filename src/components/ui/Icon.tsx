import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Brand } from '@/constants/theme';

export type IconName =
  | 'home'
  | 'mic'
  | 'list'
  | 'chart'
  | 'user'
  | 'chat'
  | 'case'
  | 'bulb'
  | 'heart'
  | 'users'
  | 'flame'
  | 'play'
  | 'search'
  | 'bell'
  | 'lock'
  | 'volume'
  | 'x'
  | 'check'
  | 'chev'
  | 'star'
  | 'back'
  | 'refresh'
  | 'settings'
  | 'clock'
  | 'sun'
  | 'globe'
  | 'trash'
  | 'doc'
  | 'logout'
  | 'crown'

type Props = {
  name: IconName;
  color?: string;
  size?: number;
  strokeWidth?: number;
};

/** Stroke icons matching the HTML prototype `ic()` set. */
export function Icon({
  name,
  color = Brand.navy,
  size = 22,
  strokeWidth = 2,
}: Props) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none' as const,
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden>
      {name === 'home' && (
        <Path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" {...common} />
      )}
      {name === 'mic' && (
        <>
          <Rect x={9} y={3} width={6} height={11} rx={3} {...common} />
          <Path d="M5 11a7 7 0 0 0 14 0M12 18v3" {...common} />
        </>
      )}
      {name === 'list' && (
        <>
          <Rect x={4} y={4} width={16} height={16} rx={3} {...common} />
          <Path d="M8 9h8M8 13h5" {...common} />
        </>
      )}
      {name === 'chart' && <Path d="M5 20V12M12 20V6M19 20v-9" {...common} />}
      {name === 'user' && (
        <>
          <Circle cx={12} cy={8} r={4} {...common} />
          <Path d="M4 21a8 8 0 0 1 16 0" {...common} />
        </>
      )}
      {name === 'chat' && (
        <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" {...common} />
      )}
      {name === 'case' && (
        <>
          <Rect x={3} y={7} width={18} height={13} rx={2} {...common} />
          <Path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" {...common} />
        </>
      )}
      {name === 'bulb' && (
        <Path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" {...common} />
      )}
      {name === 'heart' && (
        <Path
          d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l8.8 8.8 8.8-8.8a5.5 5.5 0 0 0 0-7.8z"
          {...common}
        />
      )}
      {name === 'users' && (
        <>
          <Circle cx={9} cy={8} r={3.5} {...common} />
          <Path d="M2 20a7 7 0 0 1 14 0M16 4a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 4 6" {...common} />
        </>
      )}
      {name === 'flame' && (
        <Path
          d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-8z"
          {...common}
        />
      )}
      {name === 'play' && <Path d="M7 4l13 8-13 8z" {...common} />}
      {name === 'search' && (
        <>
          <Circle cx={11} cy={11} r={7} {...common} />
          <Path d="M20 20l-4-4" {...common} />
        </>
      )}
      {name === 'bell' && (
        <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4" {...common} />
      )}
      {name === 'lock' && (
        <>
          <Rect x={4} y={10} width={16} height={11} rx={2} {...common} />
          <Path d="M8 10V7a4 4 0 0 1 8 0v3" {...common} />
        </>
      )}
      {name === 'volume' && (
        <Path d="M11 5L6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" {...common} />
      )}
      {name === 'x' && <Path d="M6 6l12 12M18 6L6 18" {...common} />}
      {name === 'check' && <Path d="M5 12l5 5 9-10" {...common} />}
      {name === 'chev' && <Path d="M9 6l6 6-6 6" {...common} />}
      {name === 'star' && (
        <Path
          d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"
          {...common}
        />
      )}
      {name === 'back' && <Path d="M15 6l-6 6 6 6" {...common} />}
      {name === 'refresh' && <Path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" {...common} />}
      {name === 'settings' && (
        <>
          <Circle cx={12} cy={12} r={3} {...common} />
          <Path
            d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"
            {...common}
          />
        </>
      )}
      {name === 'clock' && (
        <>
          <Circle cx={12} cy={12} r={9} {...common} />
          <Path d="M12 7v5l3 2" {...common} />
        </>
      )}
      {name === 'sun' && (
        <>
          <Circle cx={12} cy={12} r={4} {...common} />
          <Path
            d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            {...common}
          />
        </>
      )}
      {name === 'globe' && (
        <>
          <Circle cx={12} cy={12} r={9} {...common} />
          <Path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" {...common} />
        </>
      )}
      {name === 'trash' && (
        <>
          <Path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M8 7l1 12h6l1-12" {...common} />
        </>
      )}
      {name === 'doc' && (
        <>
          <Path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" {...common} />
          <Path d="M14 3v5h5M9 13h6M9 17h4" {...common} />
        </>
      )}
      {name === 'logout' && (
        <Path d="M10 17l-5-5 5-5M5 12h11M14 5h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-3" {...common} />
      )}
      {name === 'crown' && (
        <Path d="M3 18h18M4 18l2-10 4 4 2-6 2 6 4-4 2 10" {...common} />
      )}
    </Svg>
  );
}
