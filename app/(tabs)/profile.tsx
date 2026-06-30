// app/(tabs)/profile.tsx — Profile + theme toggle

import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { useTheme } from '../../src/contexts/ThemeContext';
import { clearHistory } from '../../src/services/history';
import { ColorScheme, FONT, RADIUS } from '../../src/theme';

export default function Profile() {
  const router = useRouter();
  const { c, isDark, toggle, shadow } = useTheme();
  const s = makeStyles(c);

  const onToggle = () => { Haptics.selectionAsync().catch(() => {}); toggle(); };

  const onClear = () => {
    Alert.alert('Clear Scan History', 'This permanently deletes all saved scans on this device. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: async () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}); await clearHistory(); } },
    ]);
  };

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Brand header */}
        <View style={s.header}>
          <View style={s.logoMark}><Text style={s.logoText}>ng</Text></View>
          <Text style={s.title}>Profile</Text>
        </View>

        {/* Appearance */}
        <Text style={s.sectionLabel}>APPEARANCE</Text>
        <View style={[s.card, shadow.soft]}>
          <View style={s.row}>
            <View style={s.rowLeft}>
              <View style={s.rowIcon}><Ionicons name={isDark ? 'moon' : 'sunny'} size={18} color={c.teal} /></View>
              <Text style={s.rowLabel}>Dark Mode</Text>
            </View>
            <Switch value={isDark} onValueChange={onToggle} trackColor={{ true: c.teal, false: c.border }} thumbColor="#FFFFFF" />
          </View>
        </View>

        {/* Quick actions */}
        <Text style={s.sectionLabel}>QUICK ACTIONS</Text>
        <Pressable style={[s.card, s.actionRow, shadow.soft]} onPress={() => { Haptics.selectionAsync().catch(() => {}); router.push('/scan'); }}>
          <View style={s.rowLeft}>
            <View style={s.rowIcon}><Ionicons name="scan" size={18} color={c.teal} /></View>
            <Text style={s.rowLabel}>New Scan</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
        </Pressable>

        {/* Info */}
        <Text style={s.sectionLabel}>ABOUT</Text>
        <View style={[s.card, shadow.soft]}>
          <View style={[s.row, s.rowBorder]}>
            <Text style={s.rowLabel}>Version</Text>
            <Text style={s.rowValue}>1.0.0</Text>
          </View>
          <View style={s.infoRow}>
            <Ionicons name="lock-closed" size={15} color={c.teal} style={{ marginTop: 2 }} />
            <Text style={s.infoText}>Your depth data is processed on-device and never leaves your phone.</Text>
          </View>
        </View>

        {/* Danger zone */}
        <Text style={s.sectionLabel}>DATA</Text>
        <Pressable style={[s.card, s.actionRow, shadow.soft]} onPress={onClear}>
          <View style={s.rowLeft}>
            <View style={[s.rowIcon, { backgroundColor: '#FBEAE6' }]}><Ionicons name="trash" size={17} color={c.concern} /></View>
            <Text style={[s.rowLabel, { color: c.concern }]}>Clear Scan History</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ColorScheme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  scroll: { paddingBottom: 40, paddingTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingVertical: 12 },
  logoMark: { width: 42, height: 42, borderRadius: 21, backgroundColor: c.teal, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: c.onTeal, fontFamily: FONT.extra, fontSize: 19, marginTop: -1 },
  title: { color: c.textPrimary, fontFamily: FONT.extra, fontSize: 24, letterSpacing: -0.5 },

  sectionLabel: { color: c.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2.5, marginHorizontal: 24, marginTop: 26, marginBottom: 12 },
  card: { marginHorizontal: 18, backgroundColor: c.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: c.border },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { color: c.textPrimary, fontFamily: FONT.semibold, fontSize: 15 },
  rowValue: { color: c.textMuted, fontFamily: FONT.medium, fontSize: 14 },
  infoRow: { flexDirection: 'row', gap: 10, paddingVertical: 16, alignItems: 'flex-start' },
  infoText: { flex: 1, color: c.textSecondary, fontFamily: FONT.regular, fontSize: 12.5, lineHeight: 18 },
});
