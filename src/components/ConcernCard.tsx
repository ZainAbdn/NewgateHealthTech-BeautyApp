// src/components/ConcernCard.tsx — selectable concern card with SVG pattern bg

import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '../contexts/ThemeContext';
import { FONT, RADIUS } from '../theme';

interface Props {
  label: string;
  subtitle?: string;
  selected?: boolean;
  onPress: () => void;
}

function DotPattern({ color }: { color: string }) {
  const dots = [];
  for (let y = 12; y < 120; y += 16) for (let x = 12; x < 200; x += 16) dots.push({ x, y });
  return (
    <Svg width="100%" height="100%" style={{ position: 'absolute', opacity: 0.5 }}>
      {dots.map((d, i) => <Circle key={i} cx={d.x} cy={d.y} r={1.3} fill={color} />)}
    </Svg>
  );
}

export default function ConcernCard({ label, subtitle, selected, onPress }: Props) {
  const { c } = useTheme();
  const handle = () => { Haptics.selectionAsync().catch(() => {}); onPress(); };
  return (
    <Pressable
      onPress={handle}
      style={({ pressed }) => [{
        flex: 1, minHeight: 112, borderRadius: RADIUS.lg, padding: 16, justifyContent: 'flex-end',
        backgroundColor: c.tealSoft, overflow: 'hidden',
        borderWidth: 2, borderColor: selected ? c.teal : 'transparent',
        transform: [{ scale: pressed ? 0.98 : 1 }],
      }]}
    >
      <DotPattern color={c.teal} />
      <Text style={{ color: c.textPrimary, fontFamily: FONT.bold, fontSize: 15, lineHeight: 20 }}>{label}</Text>
      {subtitle && <Text style={{ color: c.tealDeep, fontFamily: FONT.medium, fontSize: 11, marginTop: 3 }}>{subtitle}</Text>}
    </Pressable>
  );
}
