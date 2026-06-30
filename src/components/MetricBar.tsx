// src/components/MetricBar.tsx — horizontal metric bar, colored by score band

import React from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '../contexts/ThemeContext';
import { band, FONT } from '../theme';

interface Props {
  label: string;
  score: number;          // 0-100
  delta?: number;         // optional +/- change
  compact?: boolean;      // bar only (no label/score row)
}

export default function MetricBar({ label, score, delta, compact }: Props) {
  const { c } = useTheme();
  const color = band(score, c);

  if (compact) {
    return (
      <View style={{ height: 5, borderRadius: 3, backgroundColor: c.surfaceAlt, overflow: 'hidden' }}>
        <View style={{ height: '100%', width: `${Math.max(0, Math.min(100, score))}%`, borderRadius: 3, backgroundColor: color }} />
      </View>
    );
  }

  return (
    <View style={{ paddingVertical: 11 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Text style={{ color: c.textPrimary, fontFamily: FONT.semibold, fontSize: 14 }}>{label}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {delta != null && delta !== 0 && (
            <Text style={{ color: delta > 0 ? c.good : c.concern, fontFamily: FONT.bold, fontSize: 12 }}>
              {delta > 0 ? '+' : ''}{delta}
            </Text>
          )}
          <Text style={{ color: c.textSecondary, fontFamily: FONT.bold, fontSize: 13 }}>
            {score}<Text style={{ color: c.textMuted, fontFamily: FONT.medium, fontSize: 11 }}>/100</Text>
          </Text>
        </View>
      </View>
      <View style={{ height: 7, borderRadius: 4, backgroundColor: c.surfaceAlt, overflow: 'hidden' }}>
        <View style={{ height: '100%', width: `${Math.max(0, Math.min(100, score))}%`, borderRadius: 4, backgroundColor: color }} />
      </View>
    </View>
  );
}
