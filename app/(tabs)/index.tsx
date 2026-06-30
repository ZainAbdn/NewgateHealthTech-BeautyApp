// app/(tabs)/index.tsx — Home

import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import GradientButton from '../../src/components/GradientButton';
import ScoreRing from '../../src/components/ScoreRing';
import { useTheme } from '../../src/contexts/ThemeContext';
import { CORE_METRICS, METRIC_LABELS } from '../../src/metrics';
import { getLatestScan } from '../../src/services/history';
import { ScanRecord } from '../../src/types/history';
import { ColorScheme, FONT, RADIUS } from '../../src/theme';

export default function Home() {
  const router = useRouter();
  const { c, shadow } = useTheme();
  const s = makeStyles(c);
  const [latest, setLatest] = useState<ScanRecord | null>(null);

  useFocusEffect(useCallback(() => {
    getLatestScan().then(setLatest);
  }, []));

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Brand header */}
        <View style={s.header}>
          <View style={s.brandRow}>
            <View style={s.logoMark}><Text style={s.logoText}>ng</Text></View>
            <View>
              <Text style={s.brandName}>NEWGATE</Text>
              <Text style={s.brandSub}>HEALTH TECHNOLOGIES</Text>
            </View>
          </View>
        </View>

        {/* Hero */}
        <LinearGradient
          colors={c.isDark ? ['#15302B', '#16201D', c.surface] : ['#E9F8F4', '#F4FBF9', '#FFFFFF']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={[s.hero, shadow.card]}
        >
          <Text style={s.eyebrow}>CLINICAL SKIN INTELLIGENCE</Text>
          <Text style={s.heroTitle}>Your skin,{'\n'}measured with precision.</Text>
          <Text style={s.heroBody}>Clinical skin intelligence in just a scan — hydration, firmness, tone, and more.</Text>
          <GradientButton label="Analyze Now" arrow onPress={() => router.push('/scan')} style={{ marginTop: 22 }} />
          <Pressable style={s.secondaryLink} onPress={() => router.push('/history')}>
            <Text style={s.secondaryLinkText}>Track Progress →</Text>
          </Pressable>
        </LinearGradient>

        {/* What we measure */}
        <Text style={s.sectionLabel}>WHAT WE MEASURE</Text>
        <View style={s.chipWrap}>
          {CORE_METRICS.map(k => (
            <View key={k} style={s.chip}>
              <View style={s.chipDot} />
              <Text style={s.chipText}>{METRIC_LABELS[k]}</Text>
            </View>
          ))}
        </View>

        {/* Last scan */}
        <View style={[s.previewCard, shadow.soft]}>
          <View style={s.previewLeft}>
            <Text style={s.previewLabel}>LATEST READING</Text>
            <Text style={s.previewTitle}>Skin Health</Text>
            <Text style={s.previewMeta}>
              {latest ? `Last scan ${timeAgo(latest.timestamp)}` : 'Run your first analysis'}
            </Text>
          </View>
          {latest ? (
            <ScoreRing score={latest.analysis.overallHealthScore} size={78} stroke={7} />
          ) : (
            <View style={s.emptyRing}><Text style={s.emptyRingText}>—</Text></View>
          )}
        </View>

        {/* Trust */}
        <View style={s.trustRow}>
          <View style={s.trustDot} />
          <Text style={s.trustText}>Reliable AI grounded in dermatological science. Your depth data never leaves this device.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function timeAgo(ts: number) {
  const days = Math.floor((Date.now() - ts) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

const makeStyles = (c: ColorScheme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  scroll: { paddingBottom: 32 },
  header: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 16 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  logoMark: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.teal, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: c.onTeal, fontFamily: FONT.extra, fontSize: 19, marginTop: -1 },
  brandName: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 14, letterSpacing: 2 },
  brandSub: { color: c.textMuted, fontFamily: FONT.semibold, fontSize: 8, letterSpacing: 2.5, marginTop: 1 },

  hero: { marginHorizontal: 18, borderRadius: RADIUS.lg, padding: 26, borderWidth: 1, borderColor: c.border },
  eyebrow: { color: c.teal, fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2.5, marginBottom: 14 },
  heroTitle: { color: c.textPrimary, fontFamily: FONT.extra, fontSize: 30, lineHeight: 37, letterSpacing: -0.8 },
  heroBody: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 14, lineHeight: 22, marginTop: 12 },
  secondaryLink: { alignItems: 'center', paddingVertical: 14 },
  secondaryLinkText: { color: c.teal, fontFamily: FONT.bold, fontSize: 13 },

  sectionLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2.5, marginTop: 28, marginBottom: 12, marginHorizontal: 24 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 18 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: RADIUS.pill, paddingVertical: 9, paddingHorizontal: 14 },
  chipDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.teal },
  chipText: { color: c.textSecondary, fontFamily: FONT.medium, fontSize: 13 },

  previewCard: { marginHorizontal: 18, marginTop: 24, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  previewLeft: { gap: 4 },
  previewLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2 },
  previewTitle: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 20, letterSpacing: -0.3 },
  previewMeta: { color: c.textMuted, fontFamily: FONT.regular, fontSize: 12 },
  emptyRing: { width: 78, height: 78, borderRadius: 39, borderWidth: 7, borderColor: c.tealSoft, alignItems: 'center', justifyContent: 'center' },
  emptyRingText: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 24 },

  trustRow: { flexDirection: 'row', gap: 9, marginHorizontal: 24, marginTop: 26, alignItems: 'flex-start' },
  trustDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.teal, marginTop: 5 },
  trustText: { flex: 1, color: c.textMuted, fontFamily: FONT.regular, fontSize: 12, lineHeight: 18 },
});
