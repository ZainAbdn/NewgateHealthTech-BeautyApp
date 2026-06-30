// app/detailed-analysis.tsx — Detailed Analysis (tabbed by clinical category)

import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import FaceOverlay from '../src/components/FaceOverlay';
import MetricBar from '../src/components/MetricBar';
import TabPill from '../src/components/TabPill';
import { useTheme } from '../src/contexts/ThemeContext';
import { CATEGORIES, METRIC_LABELS, MetricKey } from '../src/metrics';
import { MOCK_SCAN_RESPONSE } from '../src/mocks/scanResponse';
import { IvyScanResponse } from '../src/types/biometrics';
import { band, ColorScheme, FONT, RADIUS } from '../src/theme';

const REC_TERMS: Record<string, string[]> = {
  hydration: ['hydrat', 'barrier', 'hyaluronic'],
  fineLines: ['retinol', 'fine line', 'peptide'],
  poreVisibility: ['pore', 'niacinamide'],
  pigmentation: ['pigment', 'vitamin c', 'bright', 'dark spot', 'tone'],
  darkCircles: ['eye', 'circle'],
};

function matchRec(primary: MetricKey, recs: string[]): string | null {
  const terms = REC_TERMS[primary] ?? [];
  for (const r of recs) { const l = r.toLowerCase(); if (terms.some(t => l.includes(t))) return r; }
  return recs[0] ?? null;
}

export default function DetailedAnalysis() {
  const router = useRouter();
  const { c, shadow } = useTheme();
  const s = makeStyles(c);
  const { payload } = useLocalSearchParams<{ payload?: string }>();

  const response = useMemo<IvyScanResponse>(() => {
    if (payload) { try { const p = JSON.parse(payload) as IvyScanResponse; if (p?.success && p.data) return p; } catch {} }
    return MOCK_SCAN_RESPONSE;
  }, [payload]);
  const { analysis } = response.data!;

  // Only categories whose primary metric exists.
  const cats = CATEGORIES.filter(cat => analysis.metrics[cat.primary]);
  const [tab, setTab] = useState(cats[0]?.title ?? '');
  const active = cats.find(cat => cat.title === tab) ?? cats[0];

  if (!active) return <SafeAreaView style={s.safe} />;

  const primary = analysis.metrics[active.primary]!;
  const secondaries = active.secondary.filter(k => analysis.metrics[k]);
  const rec = matchRec(active.primary, analysis.skincareRecommendations);
  const sev = primary.score >= 75 ? 'Good' : primary.score >= 60 ? 'Fair' : 'Needs Care';

  const goBack = () => { Haptics.selectionAsync().catch(() => {}); router.back(); };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Pressable style={[s.iconBtn, shadow.soft]} onPress={goBack} hitSlop={10}><Text style={s.chevron}>‹</Text></Pressable>
        <Text style={s.headerTitle}>Detailed Analysis</Text>
        <View style={s.iconBtn} />
      </View>

      <View style={s.tabs}>
        <TabPill scrollable options={cats.map(cat => cat.title)} value={tab} onChange={setTab} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Primary header */}
        <View style={s.primaryRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.primaryName}>{METRIC_LABELS[active.primary]}</Text>
            <View style={s.scoreRow}>
              <Text style={[s.primaryScore, { color: band(primary.score, c) }]}>{primary.score}</Text>
              <Text style={s.outOf}>/100</Text>
              <View style={[s.sevPill, { backgroundColor: c.tealSoft }]}><Text style={[s.sevText, { color: band(primary.score, c) }]}>{sev.toUpperCase()}</Text></View>
            </View>
          </View>
        </View>

        {/* Face illustration */}
        <View style={s.faceWrap}><FaceOverlay zone={active.zone} size={200} /></View>

        {/* Secondary metrics */}
        {secondaries.length > 0 && (
          <View style={[s.card, shadow.soft]}>
            {secondaries.map((k, i) => (
              <View key={k} style={i < secondaries.length - 1 ? s.barBorder : undefined}>
                <MetricBar label={METRIC_LABELS[k]} score={analysis.metrics[k]!.score} />
              </View>
            ))}
          </View>
        )}

        {/* Clinical note */}
        <View style={[s.noteCard, shadow.soft]}>
          <Text style={s.noteLabel}>CLINICAL NOTE</Text>
          <Text style={s.noteText}>{primary.note}</Text>
          {rec && (
            <View style={s.recRow}>
              <View style={s.recDot} />
              <Text style={s.recText}>{rec}</Text>
            </View>
          )}
        </View>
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

  tabs: { borderBottomWidth: 1, borderBottomColor: c.border, marginTop: 6 },
  scroll: { paddingBottom: 40 },

  primaryRow: { flexDirection: 'row', paddingHorizontal: 24, marginTop: 22 },
  primaryName: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 20 },
  scoreRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 6, gap: 6 },
  primaryScore: { fontFamily: FONT.extra, fontSize: 44, letterSpacing: -1.5, lineHeight: 46 },
  outOf: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 14, marginBottom: 8 },
  sevPill: { borderRadius: RADIUS.pill, paddingVertical: 5, paddingHorizontal: 12, marginBottom: 8, marginLeft: 6 },
  sevText: { fontFamily: FONT.bold, fontSize: 9, letterSpacing: 1 },

  faceWrap: { alignItems: 'center', marginVertical: 16 },

  card: { marginHorizontal: 18, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, paddingHorizontal: 18, paddingVertical: 4, marginBottom: 16 },
  barBorder: { borderBottomWidth: 1, borderBottomColor: c.border },

  noteCard: { marginHorizontal: 18, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 20, gap: 10 },
  noteLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2 },
  noteText: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 13.5, lineHeight: 21 },
  recRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 4, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border },
  recDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.teal, marginTop: 6 },
  recText: { flex: 1, color: c.textPrimary, fontFamily: FONT.medium, fontSize: 13, lineHeight: 20 },
});
