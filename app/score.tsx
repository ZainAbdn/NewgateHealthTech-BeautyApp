// app/score.tsx — Premium zone-based scrollable Skin Report

import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import GradientButton from '../src/components/GradientButton';
import MetricIcon from '../src/components/MetricIcon';
import ScoreRing from '../src/components/ScoreRing';
import { useTheme } from '../src/contexts/ThemeContext';
import { METRIC_LABELS, MetricKey, newgateFor } from '../src/metrics';
import { MOCK_SCAN_RESPONSE } from '../src/mocks/scanResponse';
import { saveScan } from '../src/services/history';
import { IvyAnalysis, IvyScanResponse } from '../src/types/biometrics';
import { ZONE_IMAGES, ZoneId } from '../src/zoneImages';
import { band, ColorScheme, FONT, RADIUS } from '../src/theme';

interface Zone {
  id: ZoneId;
  title: string;
  metrics: MetricKey[];
  keywords: string[];
}

const ZONES: Zone[] = [
  { id: 'forehead', title: 'Forehead & T-Zone', metrics: ['fineLines', 'oiliness'], keywords: ['retinol', 'fine line', 'oil', 'sebum', 'niacinamide'] },
  { id: 'eyes', title: 'Eye Area', metrics: ['darkCircles', 'eyeBags'], keywords: ['eye', 'circle'] },
  { id: 'cheeks', title: 'Cheeks & Tone', metrics: ['hydration', 'redness', 'evenness'], keywords: ['hydrat', 'barrier', 'tone', 'redness', 'even', 'vitamin c'] },
  { id: 'nose', title: 'Nose & Pores', metrics: ['poreVisibility', 'oiliness'], keywords: ['pore', 'niacinamide'] },
  { id: 'jawline', title: 'Jawline & Surface', metrics: ['firmness', 'pigmentation', 'darkSpots'], keywords: ['firm', 'peptide', 'pigment', 'dark spot', 'bright', 'vitamin c'] },
];

export default function ScoreScreen() {
  const router = useRouter();
  const { c, shadow } = useTheme();
  const s = makeStyles(c);
  const { payload } = useLocalSearchParams<{ payload?: string }>();
  const savedRef = useRef(false);
  const fade = useRef(new Animated.Value(0)).current;

  const response = useMemo<IvyScanResponse>(() => {
    if (payload) { try { const p = JSON.parse(payload) as IvyScanResponse; if (p?.success && p.data) return p; } catch {} }
    return MOCK_SCAN_RESPONSE;
  }, [payload]);
  const { analysis, scanId } = response.data!;

  useEffect(() => {
    if (!savedRef.current) { savedRef.current = true; saveScan(analysis); }
    Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  const score = analysis.overallHealthScore;
  const status =
    score >= 80 ? 'Your skin is in excellent condition' :
    score >= 70 ? 'Your skin is in good condition' :
    score >= 60 ? 'Your skin is in fair condition — room for improvement' :
                  'Several areas need attention';

  const activeZones = ZONES.filter(z => z.metrics.some(m => analysis.metrics[m]));

  const goBack = () => { Haptics.selectionAsync().catch(() => {}); router.replace('/'); };

  return (
    <SafeAreaView style={s.safe}>
      {/* Header */}
      <View style={s.header}>
        <Pressable style={[s.iconBtn, shadow.soft]} onPress={goBack} hitSlop={10}><Text style={s.chevron}>‹</Text></Pressable>
        <Text style={s.headerTitle}>Skin Report</Text>
        <Text style={s.scanMeta}>{scanId.toUpperCase().slice(3, 11)}</Text>
      </View>

      <Animated.View style={{ flex: 1, opacity: fade }}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {/* Overall hero */}
          <View style={[s.hero, shadow.card]}>
            {ZONE_IMAGES.overall ? (
              <Image source={ZONE_IMAGES.overall} style={s.heroBg} blurRadius={18} />
            ) : (
              <LinearGradient colors={c.isDark ? ['#15302B', '#16201D'] : ['#E9F8F4', '#FFFFFF']} style={s.heroBg} />
            )}
            <View style={s.heroContent}>
              <ScoreRing score={score} size={168} stroke={13} showOutOf />
              <Text style={s.skinType}>{analysis.cosmeticSkinType}</Text>
              <Text style={s.status}>{status}</Text>
            </View>
          </View>

          {/* Zone sections */}
          {activeZones.map(zone => (
            <ZoneCard key={zone.id} zone={zone} analysis={analysis} c={c} s={s} shadowSoft={shadow.soft} />
          ))}

          {/* Strengths */}
          {analysis.skinStrengths.length > 0 && (
            <>
              <Text style={s.sectionLabel}>SKIN STRENGTHS</Text>
              <View style={[s.card, shadow.soft]}>
                {analysis.skinStrengths.map((t, i) => (
                  <View key={i} style={[s.listRow, i < analysis.skinStrengths.length - 1 && s.rowBorder]}>
                    <View style={s.bullet} /><Text style={s.listText}>{t}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* Lifestyle */}
          {analysis.lifestyleTips.length > 0 && (
            <>
              <Text style={s.sectionLabel}>LIFESTYLE TIPS</Text>
              <View style={[s.card, shadow.soft]}>
                {analysis.lifestyleTips.map((t, i) => (
                  <View key={i} style={[s.listRow, i < analysis.lifestyleTips.length - 1 && s.rowBorder]}>
                    <View style={s.bullet} /><Text style={s.listText}>{t}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          <Text style={s.disclaimer}>{analysis.disclaimer}</Text>

          <GradientButton label="View Detailed Analysis" arrow onPress={() => router.push({ pathname: '/detailed-analysis', params: { payload: JSON.stringify(response) } })} style={s.cta} />
          <View style={s.linkRow}>
            <Pressable style={s.link} onPress={() => router.push('/focus')}><Text style={s.linkText}>Focus on a Concern</Text></Pressable>
            <Text style={s.linkDivider}>·</Text>
            <Pressable style={s.link} onPress={() => { Haptics.selectionAsync().catch(() => {}); router.replace('/scan'); }}><Text style={s.linkText}>New Analysis</Text></Pressable>
          </View>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

// ─── Zone card ───────────────────────────────────────────────────────────────

function ZoneCard({ zone, analysis, c, s, shadowSoft }: { zone: Zone; analysis: IvyAnalysis; c: ColorScheme; s: any; shadowSoft: any }) {
  const present = zone.metrics.filter(m => analysis.metrics[m]);
  const agg = Math.round(present.reduce((sum, m) => sum + analysis.metrics[m]!.score, 0) / present.length);
  const img = ZONE_IMAGES[zone.id];

  // matched recommendation for this zone
  const rec = analysis.skincareRecommendations.find(r => { const l = r.toLowerCase(); return zone.keywords.some(k => l.includes(k)); });
  const product = rec ? newgateFor(rec) : null;

  return (
    <View style={[s.zoneCard, shadowSoft]}>
      {/* Zone header */}
      <View style={s.zoneHeader}>
        {img ? (
          <Image source={img} style={s.zoneImg} />
        ) : (
          <LinearGradient colors={[c.tealSoft, c.isDark ? c.surfaceAlt : '#FFFFFF']} style={s.zoneImg}>
            <MetricIcon name={present[0]} color={c.teal} size={32} />
          </LinearGradient>
        )}
        <View style={{ flex: 1 }}>
          <Text style={s.zoneTitle}>{zone.title}</Text>
          <Text style={s.zoneSub}>{present.length} metric{present.length > 1 ? 's' : ''}</Text>
        </View>
        <View style={[s.aggBadge, { backgroundColor: band(agg, c) + '22' }]}>
          <Text style={[s.aggScore, { color: band(agg, c) }]}>{agg}</Text>
          <Text style={s.aggOutOf}>/100</Text>
        </View>
      </View>

      {/* Metric rows */}
      {present.map((m, i) => {
        const metric = analysis.metrics[m]!;
        const color = band(metric.score, c);
        return (
          <View key={m} style={[s.metricRow, i < present.length - 1 && s.rowBorder]}>
            <View style={s.metricTop}>
              <View style={s.metricIconTile}><MetricIcon name={m} color={color} size={22} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.metricLabel}>{METRIC_LABELS[m]}</Text>
                <View style={[s.sevPill, { backgroundColor: color + '1F' }]}><Text style={[s.sevText, { color }]}>{cap(metric.label)}</Text></View>
              </View>
              <View style={s.scoreCol}>
                <Text style={s.scoreNum}>{metric.score}</Text>
                <Text style={s.scoreOut}>/100</Text>
              </View>
            </View>
            <Text style={s.metricNote}>{metric.note}</Text>
            <View style={s.barTrack}><View style={[s.barFill, { width: `${metric.score}%`, backgroundColor: color }]} /></View>
          </View>
        );
      })}

      {/* Zone recommendation */}
      {product && (
        <View style={s.recRow}>
          <View style={s.recRx}><Text style={s.recRxText}>Rx</Text></View>
          <Text style={s.recText}>{product.product}</Text>
        </View>
      )}
    </View>
  );
}

function cap(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }

const makeStyles = (c: ColorScheme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 6, gap: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
  chevron: { color: c.textPrimary, fontSize: 26, marginTop: -3, fontFamily: FONT.regular },
  headerTitle: { flex: 1, color: c.textPrimary, fontFamily: FONT.bold, fontSize: 17 },
  scanMeta: { color: c.textMuted, fontFamily: FONT.semibold, fontSize: 10, letterSpacing: 1.5 },

  scroll: { paddingBottom: 44 },

  // Hero
  hero: { marginHorizontal: 18, marginTop: 8, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, overflow: 'hidden' },
  heroBg: { ...StyleSheet.absoluteFillObject, opacity: 0.9, width: undefined, height: undefined },
  heroContent: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20 },
  skinType: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 18, marginTop: 18, textAlign: 'center' },
  status: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 13.5, marginTop: 6, textAlign: 'center', lineHeight: 19 },

  // Zone card
  zoneCard: { marginHorizontal: 18, marginTop: 16, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 16 },
  zoneHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: c.border },
  zoneImg: { width: 64, height: 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  zoneTitle: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 16 },
  zoneSub: { color: c.textMuted, fontFamily: FONT.medium, fontSize: 11, marginTop: 2 },
  aggBadge: { flexDirection: 'row', alignItems: 'flex-end', borderRadius: RADIUS.pill, paddingVertical: 6, paddingHorizontal: 12 },
  aggScore: { fontFamily: FONT.extra, fontSize: 18, letterSpacing: -0.5 },
  aggOutOf: { color: c.textMuted, fontFamily: FONT.semibold, fontSize: 9, marginBottom: 2, marginLeft: 1 },

  // Metric row
  metricRow: { paddingVertical: 14 },
  metricTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  metricIconTile: { width: 38, height: 38, borderRadius: 11, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  metricLabel: { color: c.textPrimary, fontFamily: FONT.semibold, fontSize: 14.5 },
  sevPill: { alignSelf: 'flex-start', borderRadius: RADIUS.pill, paddingVertical: 2, paddingHorizontal: 9, marginTop: 4 },
  sevText: { fontFamily: FONT.bold, fontSize: 9.5, letterSpacing: 0.3 },
  scoreCol: { flexDirection: 'row', alignItems: 'flex-end' },
  scoreNum: { color: c.textPrimary, fontFamily: FONT.extra, fontSize: 22, letterSpacing: -1 },
  scoreOut: { color: c.textMuted, fontFamily: FONT.semibold, fontSize: 11, marginBottom: 3, marginLeft: 1 },
  metricNote: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 12.5, lineHeight: 18.5, marginTop: 10 },
  barTrack: { height: 5, borderRadius: 3, backgroundColor: c.surfaceAlt, overflow: 'hidden', marginTop: 12 },
  barFill: { height: '100%', borderRadius: 3 },

  rowBorder: { borderBottomWidth: 1, borderBottomColor: c.border },

  // Recommendation
  recRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border },
  recRx: { width: 30, height: 30, borderRadius: 9, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center' },
  recRxText: { color: c.tealDeep, fontFamily: FONT.extra, fontSize: 12 },
  recText: { flex: 1, color: c.textPrimary, fontFamily: FONT.semibold, fontSize: 13.5 },

  // Lists
  sectionLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2.5, marginHorizontal: 24, marginTop: 28, marginBottom: 12 },
  card: { marginHorizontal: 18, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, paddingHorizontal: 18 },
  listRow: { flexDirection: 'row', gap: 11, paddingVertical: 13, alignItems: 'flex-start' },
  bullet: { width: 5, height: 5, borderRadius: 3, backgroundColor: c.teal, marginTop: 7 },
  listText: { flex: 1, color: c.textSecondary, fontFamily: FONT.regular, fontSize: 13.5, lineHeight: 21 },

  disclaimer: { marginHorizontal: 24, marginTop: 22, color: c.textMuted, fontFamily: FONT.regular, fontSize: 11, lineHeight: 17 },

  cta: { marginHorizontal: 18, marginTop: 24 },
  linkRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 },
  link: { alignItems: 'center', paddingVertical: 14 },
  linkText: { color: c.teal, fontFamily: FONT.bold, fontSize: 13 },
  linkDivider: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 13 },
});
