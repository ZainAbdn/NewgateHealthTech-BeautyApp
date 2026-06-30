// src/components/TabPill.tsx — horizontal segmented toggle / scrollable tabs

import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useTheme } from '../contexts/ThemeContext';
import { FONT, RADIUS } from '../theme';

interface Props {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  scrollable?: boolean;   // underline style for many tabs
}

export default function TabPill({ options, value, onChange, scrollable }: Props) {
  const { c } = useTheme();
  const select = (o: string) => { Haptics.selectionAsync().catch(() => {}); onChange(o); };

  if (scrollable) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 22, paddingHorizontal: 22 }}>
        {options.map(o => {
          const active = o === value;
          return (
            <Pressable key={o} onPress={() => select(o)} style={{ paddingVertical: 10 }}>
              <Text style={{ color: active ? c.teal : c.textMuted, fontFamily: active ? FONT.bold : FONT.medium, fontSize: 14 }}>{o}</Text>
              <View style={{ height: 2.5, borderRadius: 2, marginTop: 8, backgroundColor: active ? c.teal : 'transparent' }} />
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.surfaceAlt, borderRadius: RADIUS.pill, padding: 4 }}>
      {options.map(o => {
        const active = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => select(o)}
            style={{ flex: 1, paddingVertical: 11, borderRadius: RADIUS.pill, backgroundColor: active ? c.surface : 'transparent', alignItems: 'center' }}
          >
            <Text style={{ color: active ? c.teal : c.textMuted, fontFamily: active ? FONT.bold : FONT.medium, fontSize: 13.5 }}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
