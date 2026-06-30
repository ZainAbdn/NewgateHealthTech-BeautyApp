// app/detailed-analysis.tsx — Premium Detailed Analysis with interactive 3D face model
//
// Features:
// • Compact overall score pill at top (no scan-ID)
// • Grey geometric 3D-shaded face SVG that zooms/pans per selected zone
// • Horizontal scrollable tab bar (T-Zone, Eyes, Cheeks, Nose, Jaw)
// • Zone-specific metrics only shown for active tab
// • Teal glow overlay on active face region
// • "Get Recommendations" CTA at bottom

import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Animated,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient as SvgGrad, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import GradientButton from '../src/components/GradientButton';
import MetricBar from '../src/components/MetricBar';
import { useTheme } from '../src/contexts/ThemeContext';
import { METRIC_LABELS, MetricKey } from '../src/metrics';
import { MOCK_SCAN_RESPONSE } from '../src/mocks/scanResponse';
import { IvyScanResponse } from '../src/types/biometrics';
import { band, ColorScheme, FONT, RADIUS } from '../src/theme';

// ─── Zone config (mapped to IvyAnalysis.metrics) ─────────────────────────────

interface ZoneConfig {
  key: string;
  label: string;
  icon: string;
  metrics: MetricKey[];
  // SVG viewBox for zoom: [minX, minY, width, height]
  viewBox: string;
}

const ZONES: ZoneConfig[] = [
  {
    key: 'tzone',
    label: 'T-Zone',
    icon: '◇',
    metrics: ['fineLines', 'oiliness'],
    viewBox: '20 5 60 40',
  },
  {
    key: 'eyes',
    label: 'Eyes',
    icon: '◎',
    metrics: ['darkCircles', 'eyeBags'],
    viewBox: '15 30 70 30',
  },
  {
    key: 'cheeks',
    label: 'Cheeks',
    icon: '◐',
    metrics: ['hydration', 'redness', 'evenness'],
    viewBox: '10 40 80 35',
  },
  {
    key: 'nose',
    label: 'Nose',
    icon: '△',
    metrics: ['poreVisibility', 'oiliness'],
    viewBox: '30 35 40 35',
  },
  {
    key: 'jaw',
    label: 'Jaw',
    icon: '⬡',
    metrics: ['firmness', 'pigmentation', 'darkSpots'],
    viewBox: '10 65 80 40',
  },
];

// ─── Recommendation keyword matching ─────────────────────────────────────────

const REC_TERMS: Record<string, string[]> = {
  tzone: ['oil', 'fine line', 'retinol', 'pore'],
  eyes: ['eye', 'circle', 'bag', 'periorbital'],
  cheeks: ['hydrat', 'barrier', 'hyaluronic', 'redness', 'even'],
  nose: ['pore', 'niacinamide', 'sebum'],
  jaw: ['firm', 'pigment', 'collagen', 'dark spot'],
};

function matchRec(zoneKey: string, recs: string[]): string | null {
  const terms = REC_TERMS[zoneKey] ?? [];
  for (const r of recs) {
    const l = r.toLowerCase();
    if (terms.some(t => l.includes(t))) return r;
  }
  return null;
}

// ─── 3D Geometric Face SVG ───────────────────────────────────────────────────

function GeometricFace({ zone, viewBox, c }: { zone: string; viewBox: string; c: ColorScheme }) {
  const hi = c.teal;

  // Zone-specific highlight overlays
  const zoneHighlights: Record<string, React.ReactNode> = {
    tzone: (
      <G>
        {/* Forehead band */}
        <Ellipse cx={50} cy={22} rx={24} ry={10} fill={hi} opacity={0.18} />
        {/* Nose bridge */}
        <Rect x={46} y={30} width={8} height={28} rx={4} fill={hi} opacity={0.14} />
      </G>
    ),
    eyes: (
      <G>
        <Ellipse cx={35} cy={43} rx={12} ry={6} fill={hi} opacity={0.2} />
        <Ellipse cx={65} cy={43} rx={12} ry={6} fill={hi} opacity={0.2} />
      </G>
    ),
    cheeks: (
      <G>
        <Ellipse cx={28} cy={60} rx={14} ry={11} fill={hi} opacity={0.18} />
        <Ellipse cx={72} cy={60} rx={14} ry={11} fill={hi} opacity={0.18} />
      </G>
    ),
    nose: (
      <G>
        <Path d="M45 38 L50 68 L55 38 Z" fill={hi} opacity={0.14} />
        <Ellipse cx={50} cy={65} rx={8} ry={5} fill={hi} opacity={0.18} />
      </G>
    ),
    jaw: (
      <G>
        <Path d="M18 72 C26 92 40 100 50 102 C60 100 74 92 82 72 L82 80 C74 98 60 106 50 108 C40 106 26 98 18 80 Z" fill={hi} opacity={0.15} />
      </G>
    ),
  };

  return (
    <Svg width="100%" height="100%" viewBox={viewBox}>
      <Defs>
        {/* Shading gradients for 3D depth */}
        <SvgGrad id="faceShade" x1="0.3" y1="0" x2="0.7" y2="1">
          <Stop offset="0" stopColor={c.isDark ? '#3A3A40' : '#C8CDD0'} />
          <Stop offset="0.5" stopColor={c.isDark ? '#2A2A30' : '#B0B5B8'} />
          <Stop offset="1" stopColor={c.isDark ? '#1E1E24' : '#969BA0'} />
        </SvgGrad>
        <SvgGrad id="noseShade" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={c.isDark ? '#404048' : '#BFC4C8'} />
          <Stop offset="1" stopColor={c.isDark ? '#2E2E34' : '#A0A5A8'} />
        </SvgGrad>
        <RadialGradient id="glowFx" cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor={hi} stopOpacity="0.3" />
          <Stop offset="1" stopColor={hi} stopOpacity="0" />
        </RadialGradient>
      </Defs>

      {/* Face base shape — geometric shaded 3D model */}
      <G>
        {/* Main face form */}
        <Path
          d="M50 6 C28 6 14 22 14 50 C14 80 28 106 50 106 C72 106 86 80 86 50 C86 22 72 6 50 6 Z"
          fill="url(#faceShade)"
          stroke={c.isDark ? '#4A4A52' : '#A0A5AA'}
          strokeWidth={0.8}
        />

        {/* Forehead planes — geometric facets */}
        <Path d="M50 8 L30 14 L22 30 L50 26 Z" fill={c.isDark ? '#353540' : '#B8BDC0'} opacity={0.6} />
        <Path d="M50 8 L70 14 L78 30 L50 26 Z" fill={c.isDark ? '#2F2F38' : '#AEB3B6'} opacity={0.6} />

        {/* Cheek planes */}
        <Path d="M22 30 L16 55 L30 70 L44 55 L50 26 Z" fill={c.isDark ? '#323238' : '#B3B8BC'} opacity={0.4} />
        <Path d="M78 30 L84 55 L70 70 L56 55 L50 26 Z" fill={c.isDark ? '#2C2C32' : '#A8ADB0'} opacity={0.4} />

        {/* Jaw planes */}
        <Path d="M16 55 L18 78 L36 94 L50 100 L30 70 Z" fill={c.isDark ? '#282830' : '#A5AAB0'} opacity={0.35} />
        <Path d="M84 55 L82 78 L64 94 L50 100 L70 70 Z" fill={c.isDark ? '#242430' : '#A0A5AA'} opacity={0.35} />

        {/* Eyebrow ridges */}
        <Path d="M26 36 L42 34 L42 36 L26 38 Z" fill={c.isDark ? '#454550' : '#9EA3A8'} opacity={0.7} />
        <Path d="M74 36 L58 34 L58 36 L74 38 Z" fill={c.isDark ? '#454550' : '#9EA3A8'} opacity={0.7} />

        {/* Eye sockets — recessed geometry */}
        <Ellipse cx={35} cy={44} rx={9} ry={5.5} fill={c.isDark ? '#1A1A22' : '#8A9095'} opacity={0.5} />
        <Ellipse cx={65} cy={44} rx={9} ry={5.5} fill={c.isDark ? '#1A1A22' : '#8A9095'} opacity={0.5} />
        {/* Eye forms */}
        <Ellipse cx={35} cy={44} rx={6} ry={3.5} fill={c.isDark ? '#242430' : '#98A0A5'} />
        <Ellipse cx={65} cy={44} rx={6} ry={3.5} fill={c.isDark ? '#242430' : '#98A0A5'} />
        {/* Iris hints */}
        <Circle cx={35} cy={44} r={2} fill={c.isDark ? '#3A3A44' : '#889098'} />
        <Circle cx={65} cy={44} r={2} fill={c.isDark ? '#3A3A44' : '#889098'} />

        {/* Nose — 3D ridge */}
        <Path d="M50 32 L47 52 L44 64 L50 66 L56 64 L53 52 Z" fill="url(#noseShade)" opacity={0.6} />
        {/* Nose tip */}
        <Ellipse cx={50} cy={64} rx={6} ry={3.5} fill={c.isDark ? '#38384000' : '#A5AAB000'} stroke={c.isDark ? '#404048' : '#A0A5AA'} strokeWidth={0.6} />
        {/* Nostrils */}
        <Ellipse cx={44} cy={66} rx={3} ry={2} fill={c.isDark ? '#18181E' : '#888D92'} opacity={0.5} />
        <Ellipse cx={56} cy={66} rx={3} ry={2} fill={c.isDark ? '#18181E' : '#888D92'} opacity={0.5} />

        {/* Mouth */}
        <Path d="M40 80 C44 77 50 76 50 76 C50 76 56 77 60 80" stroke={c.isDark ? '#505058' : '#909598'} strokeWidth={0.8} fill="none" />
        <Path d="M40 80 C44 84 50 85 50 85 C50 85 56 84 60 80" stroke={c.isDark ? '#454550' : '#9A9FA5'} strokeWidth={0.6} fill={c.isDark ? '#202028' : '#A0A5AA'} opacity={0.4} />

        {/* Chin */}
        <Ellipse cx={50} cy={96} rx={10} ry={6} fill={c.isDark ? '#303038' : '#ABB0B5'} opacity={0.3} />

        {/* Geometric edge lines for faceted look */}
        <G stroke={c.isDark ? '#4A4A55' : '#B8BDC2'} strokeWidth={0.3} opacity={0.5} fill="none">
          <Line x1={50} y1={8} x2={50} y2={26} />
          <Line x1={50} y1={26} x2={22} y2={30} />
          <Line x1={50} y1={26} x2={78} y2={30} />
          <Line x1={50} y1={26} x2={44} y2={55} />
          <Line x1={50} y1={26} x2={56} y2={55} />
          <Line x1={22} y1={30} x2={16} y2={55} />
          <Line x1={78} y1={30} x2={84} y2={55} />
          <Line x1={16} y1={55} x2={30} y2={70} />
          <Line x1={84} y1={55} x2={70} y2={70} />
          <Line x1={30} y1={70} x2={50} y2={100} />
          <Line x1={70} y1={70} x2={50} y2={100} />
        </G>
      </G>

      {/* Zone-specific glow highlight */}
      {zoneHighlights[zone]}
    </Svg>
  );
}

// ─── Main ────────────────────────────────────────────────────────────────────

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

  // Only zones with at least one available metric
  const availableZones = ZONES.filter(z => z.metrics.some(m => analysis.metrics[m]));
  const [activeKey, setActiveKey] = useState(availableZones[0]?.key ?? 'tzone');
  const active = availableZones.find(z => z.key === activeKey) ?? availableZones[0];

  // Animated viewBox transition
  const faceOpacity = useRef(new Animated.Value(1)).current;

  const selectZone = (key: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    // Fade out, swap, fade in
    Animated.timing(faceOpacity, { toValue: 0.3, duration: 150, useNativeDriver: true }).start(() => {
      setActiveKey(key);
      Animated.timing(faceOpacity, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    });
  };

  if (!active) return <SafeAreaView style={s.safe} />;

  const availableMetrics = active.metrics.filter(k => analysis.metrics[k]);
  const primaryMetric = analysis.metrics[availableMetrics[0]];
  const overallScore = analysis.overallHealthScore;
  const rec = matchRec(active.key, analysis.skincareRecommendations);
  const goBack = () => { Haptics.selectionAsync().catch(() => {}); router.back(); };

  return (
    <SafeAreaView style={s.safe}>
      {/* Header — minimal, no scan-ID */}
      <View style={s.header}>
        <Pressable style={[s.iconBtn, shadow.soft]} onPress={goBack} hitSlop={10}>
          <Text style={s.chevron}>‹</Text>
        </Pressable>
        <Text style={s.headerTitle}>Detailed Analysis</Text>
        {/* Overall score pill */}
        <View style={[s.scorePill, { backgroundColor: c.tealSoft }]}>
          <View style={s.scorePillDot} />
          <Text style={[s.scorePillText, { color: band(overallScore, c) }]}>{overallScore}</Text>
        </View>
      </View>

      {/* Face visualization */}
      <Animated.View style={[s.faceContainer, { opacity: faceOpacity }]}>
        <GeometricFace zone={active.key} viewBox={active.viewBox} c={c} />
      </Animated.View>

      {/* Zone label */}
      <View style={s.zoneLabelRow}>
        <Text style={s.zoneLabelText}>{active.label}</Text>
        {primaryMetric && (
          <View style={s.zoneScoreBadge}>
            <Text style={[s.zoneScoreText, { color: band(primaryMetric.score, c) }]}>
              {primaryMetric.score}/100
            </Text>
          </View>
        )}
      </View>

      {/* Tab bar — horizontal scrollable */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.tabBar}
        style={s.tabBarWrap}
      >
        {availableZones.map(z => {
          const isActive = z.key === activeKey;
          return (
            <Pressable key={z.key} onPress={() => selectZone(z.key)} style={s.tabItem}>
              <View style={[s.tabIconWrap, isActive && { backgroundColor: c.tealSoft }]}>
                <Text style={[s.tabIcon, isActive && { color: c.teal }]}>{z.icon}</Text>
              </View>
              <Text style={[s.tabLabel, isActive && { color: c.teal, fontFamily: FONT.bold }]}>{z.label}</Text>
              <View style={[s.tabUnderline, isActive && { backgroundColor: c.teal }]} />
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Scrollable metrics section */}
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Per-zone metrics */}
        <View style={[s.card, shadow.soft]}>
          {availableMetrics.map((k, i) => {
            const m = analysis.metrics[k]!;
            const sev = m.score >= 75 ? 'Good' : m.score >= 60 ? 'Fair' : 'Needs Care';
            return (
              <View key={k} style={[s.metricRow, i < availableMetrics.length - 1 && s.metricBorder]}>
                <View style={s.metricHeader}>
                  <Text style={s.metricName}>{METRIC_LABELS[k]}</Text>
                  <View style={s.metricScoreRow}>
                    <Text style={[s.metricScore, { color: band(m.score, c) }]}>{m.score}</Text>
                    <Text style={s.metricOutOf}>/100</Text>
                  </View>
                </View>
                <View style={[s.sevBadge, { backgroundColor: c.tealSoft }]}>
                  <Text style={[s.sevText, { color: band(m.score, c) }]}>{sev.toUpperCase()}</Text>
                </View>
                <MetricBar label="" score={m.score} compact />
                <Text style={s.metricNote}>{m.note}</Text>
              </View>
            );
          })}
        </View>

        {/* Matched recommendation */}
        {rec && (
          <View style={[s.recCard, shadow.soft]}>
            <View style={s.recDot} />
            <View style={{ flex: 1 }}>
              <Text style={s.recLabel}>RECOMMENDED</Text>
              <Text style={s.recText}>{rec}</Text>
            </View>
          </View>
        )}

        {/* CTA */}
        <GradientButton
          label="Get Recommendations"
          onPress={() => router.push({ pathname: '/recommendations', params: { payload } })}
          style={{ marginHorizontal: 18, marginTop: 20, marginBottom: 30 }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const makeStyles = (c: ColorScheme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 4 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
  chevron: { color: c.textPrimary, fontSize: 26, marginTop: -3, fontFamily: FONT.regular },
  headerTitle: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 17 },
  scorePill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: RADIUS.pill, paddingVertical: 7, paddingHorizontal: 14 },
  scorePillDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.teal },
  scorePillText: { fontFamily: FONT.extra, fontSize: 16, letterSpacing: -0.5 },

  // Face
  faceContainer: { height: 260, marginHorizontal: 18, marginTop: 8, borderRadius: RADIUS.lg, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, overflow: 'hidden', padding: 12 },

  // Zone label
  zoneLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, marginTop: 14 },
  zoneLabelText: { color: c.textPrimary, fontFamily: FONT.extra, fontSize: 22, letterSpacing: -0.5 },
  zoneScoreBadge: { borderRadius: RADIUS.pill, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, paddingVertical: 5, paddingHorizontal: 14 },
  zoneScoreText: { fontFamily: FONT.bold, fontSize: 14 },

  // Tab bar
  tabBarWrap: { marginTop: 14, borderBottomWidth: 1, borderBottomColor: c.border },
  tabBar: { gap: 0, paddingHorizontal: 10 },
  tabItem: { alignItems: 'center', paddingHorizontal: 14, paddingBottom: 6 },
  tabIconWrap: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  tabIcon: { fontSize: 16, color: c.textMuted },
  tabLabel: { color: c.textMuted, fontFamily: FONT.medium, fontSize: 12, marginBottom: 8 },
  tabUnderline: { width: '100%', height: 2.5, borderRadius: 2, backgroundColor: 'transparent' },

  // Scroll
  scroll: { paddingTop: 16, paddingBottom: 40 },

  // Metric card
  card: { marginHorizontal: 18, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, overflow: 'hidden' },
  metricRow: { padding: 18, gap: 8 },
  metricBorder: { borderBottomWidth: 1, borderBottomColor: c.border },
  metricHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metricName: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 16 },
  metricScoreRow: { flexDirection: 'row', alignItems: 'flex-end' },
  metricScore: { fontFamily: FONT.extra, fontSize: 28, letterSpacing: -1, lineHeight: 30 },
  metricOutOf: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 12, marginBottom: 4, marginLeft: 2 },
  sevBadge: { alignSelf: 'flex-start', borderRadius: RADIUS.pill, paddingVertical: 4, paddingHorizontal: 12 },
  sevText: { fontFamily: FONT.bold, fontSize: 9, letterSpacing: 1 },
  metricNote: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 13, lineHeight: 20, marginTop: 4 },

  // Recommendation
  recCard: { flexDirection: 'row', gap: 12, marginHorizontal: 18, marginTop: 14, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 18, alignItems: 'flex-start' },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.teal, marginTop: 5 },
  recLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2, marginBottom: 4 },
  recText: { color: c.textPrimary, fontFamily: FONT.medium, fontSize: 13.5, lineHeight: 20 },
});
