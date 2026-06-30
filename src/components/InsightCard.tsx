// src/components/InsightCard.tsx — teal-icon insight bullet

import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '../contexts/ThemeContext';
import { FONT, RADIUS } from '../theme';

interface Props {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
}

export default function InsightCard({ icon = 'sparkles', title, text }: Props) {
  const { c, shadow } = useTheme();
  return (
    <View style={[{ flexDirection: 'row', gap: 14, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 18 }, shadow.soft]}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={20} color={c.teal} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: c.textPrimary, fontFamily: FONT.bold, fontSize: 14 }}>{title}</Text>
        <Text style={{ color: c.textSecondary, fontFamily: FONT.regular, fontSize: 12.5, lineHeight: 18 }}>{text}</Text>
      </View>
    </View>
  );
}
