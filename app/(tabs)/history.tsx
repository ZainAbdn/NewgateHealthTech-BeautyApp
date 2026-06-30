// app/(tabs)/history.tsx — Compare Progress

import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import GradientButton from '../../src/components/GradientButton';
import MetricBar from '../../src/components/MetricBar';
import { useTheme } from '../../src/contexts/ThemeContext';
import { METRIC_LABELS, METRIC_ORDER } from '../../src/metrics';
import { getHistory } from '../../src/services/history';
import { ScanRecord } from '../../src/types/history';
import { ColorScheme, FONT, RADIUS } from '../../src/theme';

export default function History() {
  const router = useRouter();
  const { c, shadow } = useTheme();
  const s = makeStyles(c);
  const [records, setRecords] = useState<ScanRecord[]>([]);

  useFocusEffect(useCallback(() => { getHistory().then(setRecords); }, []));

  const enough = records.length >= 2;
  const current = records[0];
  const previous = records[1];

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <Text style={s.title}>Compare Progress</Text>
          <View style={s.filterPill}><Text style={s.filterText}>Last 30 Days</Text><Ionicons name="chevron-down" size={13} color={c.textMuted} /></View>
        </View>

        {!enough ? (
          <View style={[s.empty, shadow.soft]}>
            <View style={s.emptyIcon}><Ionicons name="trending-up" size={26} color={c.teal} /></View>
            <Text style={s.emptyTitle}>Not enough scans yet</Text>
            <Text style={s.emptyText}>Run at least two scans to compare your progress over time.</Text>
            <GradientButton label="Start a Scan" onPress={() => router.push('/scan')} style={{ marginTop: 18, alignSelf: 'stretch' }} />
          </View>
        ) : (
          <>
            {/* Score comparison */}
            <View style={[s.compareCard, shadow.card]}>
              <View style={s.compareCol}>
                <Text style={s.compareLabel}>PREVIOUS</Text>
                <Text style={s.compareScorePrev}>{previous.analysis.overallHealthScore}</Text>
              </View>
              <Ionicons name="arrow-forward" size={20} color={c.textMuted} />
              <View style={s.compareCol}>
                <Text style={s.compareLabel}>CURRENT</Text>
                <Text style={s.compareScoreCur}>{current.analysis.overallHealthScore}</Text>
              </View>
              <DeltaBadge c={c} delta={current.analysis.overallHealthScore - previous.analysis.overallHealthScore} />
            </View>

            {/* Metric deltas */}
            <Text style={s.sectionLabel}>METRIC CHANGES</Text>
            <View style={[s.card, shadow.soft]}>
              {METRIC_ORDER.filter(k => current.analysis.metrics[k]).map((k, i, arr) => {
                const cur = current.analysis.metrics[k]!.score;
                const prev = previous.analysis.metrics[k]?.score;
                return (
                  <View key={k} style={i < arr.length - 1 ? s.barBorder : undefined}>
                    <MetricBar label={METRIC_LABELS[k]} score={cur} delta={prev != null ? cur - prev : undefined} />
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function DeltaBadge({ c, delta }: { c: ColorScheme; delta: number }) {
  const up = delta >= 0;
  return (
    <View style={{ position: 'absolute', top: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: up ? c.tealSoft : '#FBEAE6', borderRadius: RADIUS.pill, paddingVertical: 4, paddingHorizontal: 9 }}>
      <Ionicons name={up ? 'arrow-up' : 'arrow-down'} size={11} color={up ? c.teal : c.concern} />
      <Text style={{ color: up ? c.tealDeep : c.concern, fontFamily: FONT.bold, fontSize: 11 }}>{up ? '+' : ''}{delta}</Text>
    </View>
  );
}

const makeStyles = (c: ColorScheme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  scroll: { paddingBottom: 40, paddingTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingVertical: 12 },
  title: { color: c.textPrimary, fontFamily: FONT.extra, fontSize: 24, letterSpacing: -0.5 },
  filterPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: RADIUS.pill, paddingVertical: 8, paddingHorizontal: 12 },
  filterText: { color: c.textSecondary, fontFamily: FONT.semibold, fontSize: 12 },

  empty: { marginHorizontal: 18, marginTop: 30, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 26, alignItems: 'center' },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 18 },
  emptyText: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 13.5, textAlign: 'center', lineHeight: 20, marginTop: 6 },

  compareCard: { marginHorizontal: 18, marginTop: 14, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  compareCol: { alignItems: 'center', gap: 6 },
  compareLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 8.5, letterSpacing: 1.5 },
  compareScorePrev: { color: c.textMuted, fontFamily: FONT.extra, fontSize: 40, letterSpacing: -1.5 },
  compareScoreCur: { color: c.teal, fontFamily: FONT.extra, fontSize: 40, letterSpacing: -1.5 },

  sectionLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2.5, marginHorizontal: 24, marginTop: 28, marginBottom: 12 },
  card: { marginHorizontal: 18, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, paddingHorizontal: 18, paddingVertical: 4 },
  barBorder: { borderBottomWidth: 1, borderBottomColor: c.border },
});
