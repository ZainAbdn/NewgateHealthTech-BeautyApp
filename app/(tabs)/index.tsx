// app/(tabs)/index.tsx — Home (Premium Dark-First Design)

import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useRef, useState, useEffect } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient as SvgGrad, Path, Rect, Stop } from 'react-native-svg';

import GradientButton from '../../src/components/GradientButton';
import ScoreRing from '../../src/components/ScoreRing';
import { useTheme } from '../../src/contexts/ThemeContext';
import { CORE_METRICS, METRIC_LABELS, CONCERNS } from '../../src/metrics';
import { getLatestScan } from '../../src/services/history';
import { ScanRecord } from '../../src/types/history';
import { ColorScheme, FONT, RADIUS } from '../../src/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const CONCERN_CARD_W = SCREEN_W * 0.42;

// ─── Concern icons (SVG, clinical style) ─────────────────────────────────────

function ConcernIcon({ type, color, size = 28 }: { type: string; color: string; size?: number }) {
  const sw = 1.6;
  const s = size;
  switch (type) {
    case 'Fine Lines & Firmness':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M4 8 C8 6 12 10 16 8 C18 7 20 6 22 7" stroke={color} strokeWidth={sw} strokeLinecap="round" />
          <Path d="M4 13 C8 11 12 15 16 13 C18 12 20 11 22 12" stroke={color} strokeWidth={sw} strokeLinecap="round" opacity={0.7} />
          <Path d="M4 18 C8 16 12 20 16 18 C18 17 20 16 22 17" stroke={color} strokeWidth={sw} strokeLinecap="round" opacity={0.4} />
        </Svg>
      );
    case 'Dark Spots & Pigmentation':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={sw} />
          <Circle cx={9} cy={10} r={2} fill={color} opacity={0.5} />
          <Circle cx={14} cy={14} r={1.5} fill={color} opacity={0.4} />
          <Circle cx={15} cy={9} r={1} fill={color} opacity={0.6} />
        </Svg>
      );
    case 'Pores & Oiliness':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M12 3 L16.5 9.5 C18 12 18 15 15.5 17.5 C13 20 11 20 8.5 17.5 C6 15 6 12 7.5 9.5 Z" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
          <Circle cx={12} cy={13} r={2} stroke={color} strokeWidth={1} opacity={0.5} />
        </Svg>
      );
    case 'Hydration & Evenness':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2 C12 2 5 10 5 15 C5 19 8 22 12 22 C16 22 19 19 19 15 C19 10 12 2 12 2 Z" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
          <Path d="M9 15 C9 17 10.5 18.5 12 18.5" stroke={color} strokeWidth={sw} strokeLinecap="round" opacity={0.5} />
        </Svg>
      );
    case 'Dark Circles & Eye Bags':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Ellipse cx={12} cy={12} rx={9} ry={6} stroke={color} strokeWidth={sw} />
          <Circle cx={12} cy={12} r={3.5} stroke={color} strokeWidth={sw} />
          <Circle cx={12} cy={12} r={1.5} fill={color} opacity={0.4} />
        </Svg>
      );
    case 'Redness & Sensitivity':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={sw} />
          <Circle cx={12} cy={12} r={5} stroke={color} strokeWidth={sw} opacity={0.6} />
          <Circle cx={12} cy={12} r={1.5} fill={color} />
        </Svg>
      );
    default:
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={sw} />
        </Svg>
      );
  }
}

// ─── Main ────────────────────────────────────────────────────────────────────

export default function Home() {
  const router = useRouter();
  const { c, shadow } = useTheme();
  const s = makeStyles(c);
  const [latest, setLatest] = useState<ScanRecord | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useFocusEffect(useCallback(() => {
    getLatestScan().then(setLatest);
  }, []));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
    ]).start();
  }, []);

  const startScan = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    router.push('/scan');
  };

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Brand header */}
        <View style={s.header}>
          <View style={s.brandRow}>
            <View style={s.logoMark}>
              <Text style={s.logoText}>ng</Text>
            </View>
            <View>
              <Text style={s.brandName}>NEWGATE</Text>
              <Text style={s.brandSub}>HEALTH TECHNOLOGIES</Text>
            </View>
          </View>
          {/* Settings gear */}
          <Pressable
            style={[s.settingsBtn, shadow.soft]}
            onPress={() => router.push('/profile')}
            hitSlop={10}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 15a3 3 0 100-6 3 3 0 000 6z"
                stroke={c.textSecondary}
                strokeWidth={1.5}
              />
              <Path
                d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
                stroke={c.textSecondary}
                strokeWidth={1.5}
                strokeLinecap="round"
              />
            </Svg>
          </Pressable>
        </View>

        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {/* Hero */}
          <LinearGradient
            colors={c.isDark ? ['#15302B', '#16201D', c.surface] : ['#E9F8F4', '#F4FBF9', '#FFFFFF']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={[s.hero, shadow.card]}
          >
            <Text style={s.eyebrow}>CLINICAL SKIN INTELLIGENCE</Text>
            <Text style={s.heroTitle}>Discover your{'\n'}best skin yet</Text>
            <Text style={s.heroBody}>
              AI-powered skin analysis in just a scan. Hydration, firmness, tone, and more — measured with clinical precision.
            </Text>
            <GradientButton label="Start Skin Analysis" arrow onPress={startScan} style={{ marginTop: 24 }} />
            <Pressable style={s.secondaryLink} onPress={() => router.push('/history')}>
              <Text style={s.secondaryLinkText}>Track Progress →</Text>
            </Pressable>
          </LinearGradient>

          {/* What we measure (pill chips) */}
          <Text style={s.sectionLabel}>WHAT WE MEASURE</Text>
          <View style={s.chipWrap}>
            {CORE_METRICS.map(k => (
              <View key={k} style={s.chip}>
                <View style={s.chipDot} />
                <Text style={s.chipText}>{METRIC_LABELS[k]}</Text>
              </View>
            ))}
          </View>

          {/* Last scan preview */}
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

          {/* Shop by Concern — Horizontal scrollable */}
          <Text style={[s.sectionLabel, { marginTop: 30 }]}>SHOP BY CONCERN</Text>
          <Text style={s.sectionSubtext}>Tap a concern for tailored recommendations</Text>
          <FlatList
            horizontal
            data={CONCERNS}
            keyExtractor={(_, i) => String(i)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.concernList}
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [s.concernCard, shadow.soft, pressed && { transform: [{ scale: 0.97 }] }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  router.push({ pathname: '/focus', params: { preselect: item.label } });
                }}
              >
                <LinearGradient
                  colors={c.isDark ? ['#1C2A28', '#1A1A1E'] : ['#EAF6F3', '#F8FBFA']}
                  style={s.concernGradient}
                >
                  <ConcernIcon type={item.label} color={c.teal} size={32} />
                  <Text style={s.concernLabel} numberOfLines={2}>{item.label}</Text>
                  <View style={s.concernArrow}>
                    <Text style={s.concernArrowText}>→</Text>
                  </View>
                </LinearGradient>
              </Pressable>
            )}
          />

          {/* Trust footer */}
          <View style={s.trustRow}>
            <View style={s.trustDot} />
            <Text style={s.trustText}>
              Reliable AI grounded in dermatological science. Your depth data never leaves this device.
            </Text>
          </View>
        </Animated.View>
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
  scroll: { paddingBottom: 40 },

  // Header
  header: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  logoMark: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.teal, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: c.onTeal, fontFamily: FONT.extra, fontSize: 19, marginTop: -1 },
  brandName: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 14, letterSpacing: 2 },
  brandSub: { color: c.textMuted, fontFamily: FONT.semibold, fontSize: 8, letterSpacing: 2.5, marginTop: 1 },
  settingsBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border },

  // Hero
  hero: { marginHorizontal: 18, borderRadius: RADIUS.lg, padding: 26, borderWidth: 1, borderColor: c.border },
  eyebrow: { color: c.teal, fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2.5, marginBottom: 14 },
  heroTitle: { color: c.textPrimary, fontFamily: FONT.extra, fontSize: 30, lineHeight: 37, letterSpacing: -0.8 },
  heroBody: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 14, lineHeight: 22, marginTop: 12 },
  secondaryLink: { alignItems: 'center', paddingVertical: 14 },
  secondaryLinkText: { color: c.teal, fontFamily: FONT.bold, fontSize: 13 },

  // Chips
  sectionLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2.5, marginTop: 28, marginBottom: 12, marginHorizontal: 24 },
  sectionSubtext: { color: c.textMuted, fontFamily: FONT.regular, fontSize: 12, marginHorizontal: 24, marginTop: -6, marginBottom: 14 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 18 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: RADIUS.pill, paddingVertical: 9, paddingHorizontal: 14 },
  chipDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.teal },
  chipText: { color: c.textSecondary, fontFamily: FONT.medium, fontSize: 13 },

  // Preview card
  previewCard: { marginHorizontal: 18, marginTop: 24, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  previewLeft: { gap: 4 },
  previewLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2 },
  previewTitle: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 20, letterSpacing: -0.3 },
  previewMeta: { color: c.textMuted, fontFamily: FONT.regular, fontSize: 12 },
  emptyRing: { width: 78, height: 78, borderRadius: 39, borderWidth: 7, borderColor: c.tealSoft, alignItems: 'center', justifyContent: 'center' },
  emptyRingText: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 24 },

  // Concern cards
  concernList: { paddingHorizontal: 18, gap: 12 },
  concernCard: { width: CONCERN_CARD_W, borderRadius: RADIUS.lg, overflow: 'hidden', borderWidth: 1, borderColor: c.border },
  concernGradient: { padding: 18, gap: 12, minHeight: 130, justifyContent: 'space-between' },
  concernLabel: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 14, lineHeight: 20 },
  concernArrow: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.teal, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end' },
  concernArrowText: { color: c.onTeal, fontFamily: FONT.bold, fontSize: 14, marginTop: -1 },

  // Trust
  trustRow: { flexDirection: 'row', gap: 9, marginHorizontal: 24, marginTop: 30, alignItems: 'flex-start' },
  trustDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.teal, marginTop: 5 },
  trustText: { flex: 1, color: c.textMuted, fontFamily: FONT.regular, fontSize: 12, lineHeight: 18 },
});
