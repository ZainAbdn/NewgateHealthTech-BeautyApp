// app/recommendations.tsx — AI Recommendations

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import GradientButton from '../src/components/GradientButton';
import { useTheme } from '../src/contexts/ThemeContext';
import { extractIngredients, newgateFor } from '../src/metrics';
import { getLatestScan } from '../src/services/history';
import { ScanRecord } from '../src/types/history';
import { ColorScheme, FONT, RADIUS } from '../src/theme';

export default function Recommendations() {
  const router = useRouter();
  const { c, shadow } = useTheme();
  const s = makeStyles(c);
  const { concern } = useLocalSearchParams<{ concern?: string }>();
  const [latest, setLatest] = useState<ScanRecord | null>(null);
  const [saved, setSaved] = useState(false);

  useFocusEffect(useCallback(() => { getLatestScan().then(setLatest); }, []));

  const recs = latest?.analysis.skincareRecommendations ?? [];
  const tips = latest?.analysis.lifestyleTips ?? [];
  const ingredients = useMemo(() => extractIngredients(recs), [recs]);

  const products = useMemo(() => {
    const seen = new Set<string>();
    const out: { product: string; desc: string; rec: string }[] = [];
    for (const r of recs) { const p = newgateFor(r); if (p && !seen.has(p.product)) { seen.add(p.product); out.push({ product: p.product, desc: p.desc, rec: r }); } }
    return out;
  }, [recs]);

  const savePlan = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try { await AsyncStorage.setItem('newgate.saved.plan', JSON.stringify({ concern, products, ingredients, tips, ts: Date.now() })); } catch {}
    setSaved(true);
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Pressable style={[s.iconBtn, shadow.soft]} onPress={() => { Haptics.selectionAsync().catch(() => {}); router.back(); }} hitSlop={10}>
          <Text style={s.chevron}>‹</Text>
        </Pressable>
        <Text style={s.headerTitle}>AI Recommendations</Text>
        <View style={s.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={s.subtitle}>{concern ? `Personalized for ${concern}` : 'Personalized for you'}</Text>

        {ingredients.length > 0 && (
          <>
            <Text style={s.sectionLabel}>TOP INGREDIENTS</Text>
            <View style={s.ingRow}>
              {ingredients.map(ing => (
                <View key={ing} style={s.ingItem}>
                  <View style={s.ingCircle}><Ionicons name="leaf" size={20} color={c.teal} /></View>
                  <Text style={s.ingName}>{ing}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        <Text style={s.sectionLabel}>RECOMMENDED PRODUCTS</Text>
        {products.length === 0 ? (
          <Text style={s.noneText}>Complete a scan to receive product recommendations.</Text>
        ) : products.map((p, i) => (
          <View key={i} style={[s.productCard, shadow.soft]}>
            <View style={s.productIcon}><Ionicons name="flask" size={20} color={c.teal} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.productName}>{p.product}</Text>
              <Text style={s.productRec}>{p.rec}</Text>
            </View>
          </View>
        ))}

        {tips.length > 0 && (
          <>
            <Text style={s.sectionLabel}>LIFESTYLE TIPS</Text>
            <View style={[s.card, shadow.soft]}>
              {tips.map((t, i) => (
                <View key={i} style={[s.tipRow, i < tips.length - 1 && s.tipBorder]}>
                  <Ionicons name="checkmark-circle" size={18} color={c.teal} style={{ marginTop: 1 }} />
                  <Text style={s.tipText}>{t}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        <GradientButton label={saved ? 'Plan Saved ✓' : 'Save My Plan'} onPress={savePlan} style={s.cta} />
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
  subtitle: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 14, marginTop: 10, marginHorizontal: 22 },

  sectionLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2.5, marginHorizontal: 24, marginTop: 26, marginBottom: 14 },

  ingRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 12 },
  ingItem: { alignItems: 'center', gap: 8, width: 80 },
  ingCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center' },
  ingName: { color: c.textSecondary, fontFamily: FONT.semibold, fontSize: 11, textAlign: 'center' },

  noneText: { color: c.textMuted, fontFamily: FONT.medium, fontSize: 13, textAlign: 'center', marginHorizontal: 24 },
  productCard: { marginHorizontal: 18, marginBottom: 10, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  productIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center' },
  productName: { color: c.textPrimary, fontFamily: FONT.bold, fontSize: 14.5 },
  productRec: { color: c.textSecondary, fontFamily: FONT.regular, fontSize: 12, marginTop: 3, lineHeight: 17 },

  card: { marginHorizontal: 18, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, paddingHorizontal: 18 },
  tipRow: { flexDirection: 'row', gap: 11, paddingVertical: 14, alignItems: 'flex-start' },
  tipBorder: { borderBottomWidth: 1, borderBottomColor: c.border },
  tipText: { flex: 1, color: c.textSecondary, fontFamily: FONT.regular, fontSize: 13, lineHeight: 20 },

  cta: { marginHorizontal: 18, marginTop: 24 },
});
