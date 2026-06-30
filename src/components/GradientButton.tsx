// src/components/GradientButton.tsx — teal→tealDeep CTA with haptic

import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '../contexts/ThemeContext';
import { FONT, RADIUS } from '../theme';

interface Props {
  label: string;
  onPress: () => void;
  arrow?: boolean;
  style?: any;
  haptic?: Haptics.ImpactFeedbackStyle;
}

export default function GradientButton({ label, onPress, arrow, style, haptic = Haptics.ImpactFeedbackStyle.Medium }: Props) {
  const { c } = useTheme();
  const handle = () => {
    Haptics.impactAsync(haptic).catch(() => {});
    onPress();
  };
  return (
    <Pressable
      onPress={handle}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [{ borderRadius: RADIUS.pill, transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}
    >
      <LinearGradient
        colors={[c.teal, c.tealDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, borderRadius: RADIUS.pill, paddingVertical: 17 }}
      >
        <Text style={{ color: c.onTeal, fontFamily: FONT.bold, fontSize: 15, letterSpacing: 0.2 }}>{label}</Text>
        {arrow && (
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: c.onTeal, fontFamily: FONT.bold, fontSize: 14, marginTop: -1 }}>→</Text>
          </View>
        )}
      </LinearGradient>
    </Pressable>
  );
}
