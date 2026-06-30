// src/components/FaceOverlay.tsx — SVG face wireframe with teal-highlighted zones

import React from 'react';
import { View } from 'react-native';
import Svg, { Ellipse, G, Line, Path } from 'react-native-svg';

import { useTheme } from '../contexts/ThemeContext';

export type FaceZone = 'cheeks' | 'tzone' | 'forehead' | 'periorbital' | 'full';

interface Props {
  zone: FaceZone;
  size?: number;
}

// viewBox 0..100 x, 0..120 y
export default function FaceOverlay({ zone, size = 200 }: Props) {
  const { c } = useTheme();
  const line = c.teal;
  const hi = c.teal;

  const highlights: Record<FaceZone, React.ReactNode> = {
    cheeks: (
      <>
        <Ellipse cx={32} cy={66} rx={13} ry={11} fill={hi} opacity={0.22} />
        <Ellipse cx={68} cy={66} rx={13} ry={11} fill={hi} opacity={0.22} />
      </>
    ),
    tzone: (
      <>
        <Ellipse cx={50} cy={28} rx={22} ry={10} fill={hi} opacity={0.22} />
        <Ellipse cx={50} cy={60} rx={7} ry={20} fill={hi} opacity={0.22} />
      </>
    ),
    forehead: <Ellipse cx={50} cy={26} rx={26} ry={12} fill={hi} opacity={0.22} />,
    periorbital: (
      <>
        <Ellipse cx={34} cy={46} rx={12} ry={8} fill={hi} opacity={0.24} />
        <Ellipse cx={66} cy={46} rx={12} ry={8} fill={hi} opacity={0.24} />
      </>
    ),
    full: <Ellipse cx={50} cy={58} rx={36} ry={52} fill={hi} opacity={0.12} />,
  };

  return (
    <View style={{ width: size, height: size * 1.2, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size * 1.2} viewBox="0 0 100 120">
        {/* Zone highlight (under wireframe) */}
        {highlights[zone]}

        <G stroke={line} strokeWidth={0.9} fill="none" opacity={0.85}>
          {/* Face outline */}
          <Path d="M50 8 C72 8 86 26 86 54 C86 84 70 112 50 112 C30 112 14 84 14 54 C14 26 28 8 50 8 Z" />
          {/* Brows */}
          <Line x1={26} y1={40} x2={42} y2={38} />
          <Line x1={58} y1={38} x2={74} y2={40} />
          {/* Eyes */}
          <Ellipse cx={34} cy={47} rx={7} ry={4} />
          <Ellipse cx={66} cy={47} rx={7} ry={4} />
          {/* Nose */}
          <Path d="M50 48 L50 66 M50 66 C46 70 46 72 44 72 M50 66 C54 70 54 72 56 72" />
          {/* Mouth */}
          <Path d="M40 84 C46 88 54 88 60 84" />
          {/* Cheek contour hints */}
          <Path d="M22 56 C26 70 32 78 40 84" opacity={0.5} />
          <Path d="M78 56 C74 70 68 78 60 84" opacity={0.5} />
        </G>
      </Svg>
    </View>
  );
}
