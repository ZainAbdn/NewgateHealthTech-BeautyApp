// src/components/MetricIcon.tsx — custom geometric SVG icons per metric
//
// Thin-stroke, clinical/SF-Symbols aesthetic. Color is passed in (band color).

import React from 'react';
import Svg, { Circle, Line, Path, Polygon, Rect, G } from 'react-native-svg';

import { MetricKey } from '../metrics';

interface Props {
  name: MetricKey;
  color: string;
  size?: number;
}

function hexPoints(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 90);
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

export default function MetricIcon({ name, color, size = 24 }: Props) {
  const sw = 1.7;
  const common = { stroke: color, strokeWidth: sw, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

  const body = (() => {
    switch (name) {
      case 'hydration': // droplet
        return <Path d="M12 3.5 C12 3.5 6 10 6 14.5 A6 6 0 0 0 18 14.5 C18 10 12 3.5 12 3.5 Z" {...common} />;

      case 'fineLines': // three wavy lines
        return (
          <G {...common}>
            <Path d="M4 8 C6.5 6 9 10 12 8 C15 6 17.5 10 20 8" />
            <Path d="M4 12 C6.5 10 9 14 12 12 C15 10 17.5 14 20 12" />
            <Path d="M4 16 C6.5 14 9 18 12 16 C15 14 17.5 18 20 16" />
          </G>
        );

      case 'firmness': // upward triangle
        return <Path d="M12 4 L19.5 18 L4.5 18 Z" {...common} />;

      case 'poreVisibility': // 3 hexagons
        return (
          <G {...common}>
            <Polygon points={hexPoints(8.5, 8.5, 3.4)} />
            <Polygon points={hexPoints(15.5, 8.5, 3.4)} />
            <Polygon points={hexPoints(12, 15, 3.4)} />
          </G>
        );

      case 'oiliness': // half-filled circle
        return (
          <G>
            <Circle cx={12} cy={12} r={7} {...common} />
            <Path d="M12 5 A7 7 0 0 0 12 19 Z" fill={color} />
          </G>
        );

      case 'redness': // concentric target
        return (
          <G>
            <Circle cx={12} cy={12} r={7.5} {...common} />
            <Circle cx={12} cy={12} r={4} {...common} />
            <Circle cx={12} cy={12} r={1.5} fill={color} />
          </G>
        );

      case 'evenness': // 2x2 grid
        return (
          <G {...common}>
            <Rect x={4.5} y={4.5} width={6} height={6} rx={1.4} />
            <Rect x={13.5} y={4.5} width={6} height={6} rx={1.4} />
            <Rect x={4.5} y={13.5} width={6} height={6} rx={1.4} />
            <Rect x={13.5} y={13.5} width={6} height={6} rx={1.4} />
          </G>
        );

      case 'pigmentation': // sun / radial burst
        return (
          <G {...common}>
            <Circle cx={12} cy={12} r={3.8} />
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (Math.PI / 180) * (45 * i);
              const x1 = 12 + 5.6 * Math.cos(a), y1 = 12 + 5.6 * Math.sin(a);
              const x2 = 12 + 8.2 * Math.cos(a), y2 = 12 + 8.2 * Math.sin(a);
              return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
            })}
          </G>
        );

      case 'darkSpots': // cluster of filled circles
        return (
          <G fill={color}>
            <Circle cx={8.5} cy={10} r={2.2} />
            <Circle cx={14.5} cy={8} r={1.7} />
            <Circle cx={13} cy={15} r={2.4} />
          </G>
        );

      case 'darkCircles': // crescent moon
        return <Path d="M16.5 4.5 A8 8 0 1 0 16.5 19.5 A6.2 6.2 0 1 1 16.5 4.5 Z" fill={color} />;

      case 'eyeBags': // arc under a line
        return (
          <G {...common}>
            <Line x1={5} y1={9} x2={19} y2={9} />
            <Path d="M6 12 Q12 18.5 18 12" />
          </G>
        );

      default:
        return <Circle cx={12} cy={12} r={6} {...common} />;
    }
  })();

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {body}
    </Svg>
  );
}
