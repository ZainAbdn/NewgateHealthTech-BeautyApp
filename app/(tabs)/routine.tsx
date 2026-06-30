// app/(tabs)/routine.tsx — Personalized Routine

import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import GradientButton from '../../src/components/GradientButton';
import TabPill from '../../src/components/TabPill';
import { useTheme } from '../../src/contexts/ThemeContext';
import { newgateFor } from '../../src/metrics';
import { getLatestScan } from '../../src/services/history';
import { ScanRecord } from '../../src/types/history';
import { ColorScheme, FONT, RADIUS } from '../../src/theme';

type Slot = 'AM' | 'PM' | 'Weekly';

export default function Routine() {
  const router = useRouter();
  const { c, shadow } = useTheme();
  const s = makeStyles(c);
  const [latest, setLatest] = useState<ScanRecord | null>(null);
  const [slot, setSlot] = useState<Slot>('AM');

  useFocusEffect(useCallback(() => { getLatestScan().then(setLatest); }, []));

  // Map recommendations → unique Newgate products with their slot.
  const products = useMemo(() => {
    if (!latest) return [];
    const seen = new Set<string>();
    const out: { product: string; desc: string; slot: Slot; rec: string }[] = [];
    for (const rec of latest.analysis.skincareRecommendations) {
      const p = newgateFor(rec);
      if (p && !seen.has(p.product)) { seen.add(p.product); out.push({ product: p.product, desc: p.desc, slot: p.slot, rec }); }
    }
    return out;
  }, [latest]);

  const filtered = products.filter(p => p.slot === slot);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <Text style={s.title}>Your Personalized Routine</Text>
          <Text style={s.subtitle}>Based on your skin analysis</Text>
        </View>

        {!latest ? (
          <View style={[s.empty, shadow.soft]}>
            <View style={s.emptyIcon}><Ionicons name="sparkles" size={26} color={c.teal} /></View>
            <Text style={s.emptyTitle}>No routine yet</Text>
            <Text style={s.emptyText}>Complete a scan to receive your personalized routine.</Text>
            <GradientButton label="Start a Scan" onPress={() => router.push('/scan')} style={{ marginTop: 18, alignSelf: 'stretch' }} />
          </View>
        ) : (
          <>
            <View style={s.tabs}><TabPill options={['AM', 'PM', 'Weekly']} value={slot} onChange={v => setSlot(v as Slot)} /></View>

            {filtered.length === 0 ? (
              <Text style={s.noneText}>No {slot} products for this analysis.</Text>
            ) : (
              filtered.map((p, i) => (
                <View key={i} style={[s.productCard, shadow.soft]}>
                  <View style={s.productIcon}><Ionicons name="flask" size={20} color={c.teal} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.productName}>{p.product}</Text>
                    <Text style={s.productDesc}>{p.desc}</Text>
                  </View>
                  <View style={s.slotTag}><Text style={s.slotTagText}>{p.slot}</Text></View>
                </View>
              ))
            )}

            <GradientButton label="View Full Routine" arrow onPress={() => router.push('/recommendations')} style={s.cta} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ColorScheme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  scroll: { paddingBottom: 40, paddingTop: 8 },
  header: { paddingHorizontal: 22, paddingVertical: 12 },
  title: { color: c.textPrimary, fontFamily: FONT.extra, fontSize: 24, letterSpacing: -0.5, lineHeight: 30 },
  subtitle: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 14, marginTop: 4 },

  empty: { marginHorizontal: 18, marginTop: 30, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 26, alignItems: 'center' },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 18 },
  emptyText: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 13.5, textAlign: 'center', lineHeight: 20, marginTop: 6 },

  tabs: { marginHorizontal: 18, marginBottom: 18 },
  noneText: { color: c.textMuted, fontFamily: FONT.medium, fontSize: 13, textAlign: 'center', marginTop: 20 },

  productCard: { marginHorizontal: 18, marginBottom: 10, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  productIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center' },
  productName: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 14.5 },
  productDesc: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 12, marginTop: 2 },
  slotTag: { backgroundColor: c.tealSoft, borderRadius: RADIUS.pill, paddingVertical: 4, paddingHorizontal: 10 },
  slotTagText: { color: c.tealDeep, fontFamily: FONT.bold, fontSize: 10, letterSpacing: 0.5 },

  cta: { marginHorizontal: 18, marginTop: 18 },
});
