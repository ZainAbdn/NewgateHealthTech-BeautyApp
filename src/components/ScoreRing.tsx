// src/components/ScoreRing.tsx — circular progress ring (teal arc)

import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '../contexts/ThemeContext';
import { FONT } from '../theme';

interface Props {
  score: number;          // 0-100
  size?: number;
  stroke?: number;
  label?: string;         // severity label under score
  showOutOf?: boolean;
}

export default function ScoreRing({ score, size = 180, stroke = 12, label, showOutOf }: Props) {
  const { c } = useTheme();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.max(0, Math.min(100, score)) / 100);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.tealSoft} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2} cy={size / 2} r={r} stroke={c.teal} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={`${circ} ${circ}`} strokeDashoffset={offset}
        />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <Text style={{ color: c.textPrimary, fontFamily: FONT.extra, fontSize: size * 0.32, letterSpacing: -1 }}>{score}</Text>
          {showOutOf && (
            <Text style={{ color: c.textMuted, fontFamily: FONT.bold, fontSize: size * 0.11, marginBottom: size * 0.07 }}>/100</Text>
          )}
        </View>
        {label && (
          <Text style={{ color: c.teal, fontFamily: FONT.bold, fontSize: size * 0.085, letterSpacing: 1.5, marginTop: 2 }}>
            {label.toUpperCase()}
          </Text>
        )}
      </View>
    </View>
  );
}
