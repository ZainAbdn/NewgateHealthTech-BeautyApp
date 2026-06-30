// app/(tabs)/insights.tsx — Skin Insights (Trends + Analytics)

import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useMemo, useState } from 'react';
import { Dimensions, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import GradientButton from '../../src/components/GradientButton';
import InsightCard from '../../src/components/InsightCard';
import MetricBar from '../../src/components/MetricBar';
import TabPill from '../../src/components/TabPill';
import { useTheme } from '../../src/contexts/ThemeContext';
import { METRIC_LABELS, METRIC_ORDER, MetricKey } from '../../src/metrics';
import { getHistory } from '../../src/services/history';
import { ScanRecord } from '../../src/types/history';
import { ColorScheme, FONT, RADIUS } from '../../src/theme';

const SCREEN_W = Dimensions.get('window').width;

export default function Insights() {
  const router = useRouter();
  const { c, shadow } = useTheme();
  const s = makeStyles(c);
  const [records, setRecords] = useState<ScanRecord[]>([]);
  const [view, setView] = useState('Trends');
  const [metric, setMetric] = useState<'overall' | MetricKey>('overall');

  useFocusEffect(useCallback(() => { getHistory().then(setRecords); }, []));

  const chrono = useMemo(() => [...records].sort((a, b) => a.timestamp - b.timestamp), [records]);
  const enough = chrono.length >= 2;

  const series = chrono.map(r => metric === 'overall' ? r.analysis.overallHealthScore : (r.analysis.metrics[metric]?.score ?? 0));
  const latest = chrono[chrono.length - 1];
  const prev = chrono[chrono.length - 2];

  const metricOptions: ('overall' | MetricKey)[] = ['overall', ...METRIC_ORDER.filter(k => latest?.analysis.metrics[k])];

  const insights = useMemo(() => {
    if (!enough) return [];
    const out: { title: string; text: string; icon: any }[] = [];
    const dOverall = latest.analysis.overallHealthScore - prev.analysis.overallHealthScore;
    out.push({
      icon: dOverall >= 0 ? 'trending-up' : 'trending-down',
      title: dOverall >= 0 ? `Overall score up ${dOverall} points` : `Overall score down ${Math.abs(dOverall)} points`,
      text: dOverall >= 0 ? 'Your skin health is trending in the right direction.' : 'Review your routine — small adjustments can help.',
    });
    // Biggest mover
    let best: { k: MetricKey; d: number } | null = null;
    for (const k of METRIC_ORDER) {
      const a = latest.analysis.metrics[k]?.score, b = prev.analysis.metrics[k]?.score;
      if (a != null && b != null && (!best || Math.abs(a - b) > Math.abs(best.d))) best = { k, d: a - b };
    }
    if (best && best.d !== 0) out.push({ icon: 'analytics', title: `${METRIC_LABELS[best.k]} ${best.d > 0 ? 'improved' : 'declined'} by ${Math.abs(best.d)}`, text: `Your biggest change since the last scan.` });
    out.push({ icon: 'sparkles', title: 'Consistency is key', text: 'Keep following your routine to maintain your gains.' });
    return out;
  }, [enough, latest, prev]);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.header}><Text style={s.title}>Skin Insights</Text></View>
        <View style={s.segment}><TabPill options={['Trends', 'Analytics']} value={view} onChange={setView} /></View>

        {!enough ? (
          <View style={[s.empty, shadow.soft]}>
            <View style={s.emptyIcon}><Ionicons name="analytics" size={26} color={c.teal} /></View>
            <Text style={s.emptyTitle}>Track your journey</Text>
            <Text style={s.emptyText}>Complete more scans to see trends and analytics over time.</Text>
            <GradientButton label="Start a Scan" onPress={() => router.push('/scan')} style={{ marginTop: 18, alignSelf: 'stretch' }} />
          </View>
        ) : view === 'Trends' ? (
          <>
            {/* Metric selector */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.metricRow}>
              {metricOptions.map(m => {
                const active = m === metric;
                return (
                  <Pressable key={m} onPress={() => setMetric(m)} style={[s.metricChip, active && s.metricChipActive]}>
                    <Text style={[s.metricChipText, active && s.metricChipTextActive]}>{m === 'overall' ? 'Overall Score' : METRIC_LABELS[m]}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Chart */}
            <View style={[s.chartCard, shadow.soft]}>
              <LineChart c={c} values={series} labels={chrono.map(r => shortDate(r.timestamp))} />
            </View>

            <Text style={s.sectionLabel}>KEY INSIGHTS</Text>
            <View style={{ gap: 10, marginHorizontal: 18 }}>
              {insights.map((ins, i) => <InsightCard key={i} icon={ins.icon} title={ins.title} text={ins.text} />)}
            </View>
          </>
        ) : (
          <>
            <Text style={s.sectionLabel}>LATEST BREAKDOWN</Text>
            <View style={[s.card, shadow.soft]}>
              {METRIC_ORDER.filter(k => latest.analysis.metrics[k]).map((k, i, arr) => (
                <View key={k} style={i < arr.length - 1 ? s.barBorder : undefined}>
                  <MetricBar label={METRIC_LABELS[k]} score={latest.analysis.metrics[k]!.score} delta={prev.analysis.metrics[k] ? latest.analysis.metrics[k]!.score - prev.analysis.metrics[k]!.score : undefined} />
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function LineChart({ c, values, labels }: { c: ColorScheme; values: number[]; labels: string[] }) {
  const W = SCREEN_W - 36 - 40; // card margins + padding
  const H = 170;
  const padL = 6, padR = 6, padT = 14, padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const n = values.length;
  const x = (i: number) => padL + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v: number) => padT + innerH * (1 - Math.max(0, Math.min(100, v)) / 100);
  const pts = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');

  return (
    <Svg width={W} height={H}>
      {[0, 25, 50, 75, 100].map(g => (
        <Line key={g} x1={padL} y1={y(g)} x2={W - padR} y2={y(g)} stroke={c.border} strokeWidth={1} />
      ))}
      <Polyline points={pts} fill="none" stroke={c.teal} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {values.map((v, i) => (
        <Circle key={i} cx={x(i)} cy={y(v)} r={4} fill={c.surface} stroke={c.teal} strokeWidth={2.5} />
      ))}
    </Svg>
  );
}

function shortDate(ts: number) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

const makeStyles = (c: ColorScheme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  scroll: { paddingBottom: 40, paddingTop: 8 },
  header: { paddingHorizontal: 22, paddingVertical: 12 },
  title: { color: c.textPrimary, fontFamily: FONT.extra, fontSize: 24, letterSpacing: -0.5 },
  segment: { marginHorizontal: 18, marginBottom: 18 },

  empty: { marginHorizontal: 18, marginTop: 20, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 26, alignItems: 'center' },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 18 },
  emptyText: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 13.5, textAlign: 'center', lineHeight: 20, marginTop: 6 },

  metricRow: { gap: 8, paddingHorizontal: 18, marginBottom: 14 },
  metricChip: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: RADIUS.pill, paddingVertical: 8, paddingHorizontal: 14 },
  metricChipActive: { backgroundColor: c.teal, borderColor: c.teal },
  metricChipText: { color: c.textSecondary, fontFamily: FONT.semibold, fontSize: 12.5 },
  metricChipTextActive: { color: c.onTeal },

  chartCard: { marginHorizontal: 18, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 20 },

  sectionLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2.5, marginHorizontal: 24, marginTop: 28, marginBottom: 12 },
  card: { marginHorizontal: 18, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, paddingHorizontal: 18, paddingVertical: 4 },
  barBorder: { borderBottomWidth: 1, borderBottomColor: c.border },
});
