// app/focus.tsx — Focus On Your Concern

import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import ConcernCard from '../src/components/ConcernCard';
import GradientButton from '../src/components/GradientButton';
import { useTheme } from '../src/contexts/ThemeContext';
import { CONCERNS, METRIC_LABELS } from '../src/metrics';
import { ColorScheme, FONT } from '../src/theme';

export default function Focus() {
  const router = useRouter();
  const { c, shadow } = useTheme();
  const s = makeStyles(c);
  const [selected, setSelected] = useState<string | null>(null);

  const proceed = () => {
    router.push({ pathname: '/recommendations', params: selected ? { concern: selected } : {} });
  };

  // chunk into rows of 2
  const rows: typeof CONCERNS[] = [];
  for (let i = 0; i < CONCERNS.length; i += 2) rows.push(CONCERNS.slice(i, i + 2));

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Pressable style={[s.iconBtn, shadow.soft]} onPress={() => { Haptics.selectionAsync().catch(() => {}); router.back(); }} hitSlop={10}>
          <Text style={s.chevron}>‹</Text>
        </Pressable>
        <Text style={s.headerTitle}>Focus</Text>
        <View style={s.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>Focus On Your Concern</Text>
        <Text style={s.subtitle}>Select the area you want to improve</Text>

        <View style={s.grid}>
          {rows.map((row, ri) => (
            <View key={ri} style={s.row}>
              {row.map(concern => (
                <ConcernCard
                  key={concern.label}
                  label={concern.label}
                  subtitle={concern.metrics.map(m => METRIC_LABELS[m]).join(' · ')}
                  selected={selected === concern.label}
                  onPress={() => setSelected(concern.label)}
                />
              ))}
              {row.length === 1 && <View style={{ flex: 1 }} />}
            </View>
          ))}
        </View>

        <GradientButton label="Get Recommendations" arrow onPress={proceed} style={s.cta} />
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ColorScheme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
  chevron: { color: c.textPrimary, fontSize: 26, marginTop: -3, fontFamily: FONT.regular },
  headerTitle: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 17 },

  scroll: { paddingBottom: 40 },
  title: { color: c.textPrimary, fontFamily: FONT.extra, fontSize: 26, letterSpacing: -0.6, marginTop: 16, marginHorizontal: 22 },
  subtitle: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 14, marginTop: 6, marginHorizontal: 22 },

  grid: { marginTop: 22, paddingHorizontal: 18, gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  cta: { marginHorizontal: 18, marginTop: 24 },
});
