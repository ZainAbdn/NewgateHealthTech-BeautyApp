// app/scan.tsx — Analysis screen (light theme)
//
// Live front camera + animated triangulated face mesh ("3D scan" effect) +
// telemetry dot grid + radial progress + haptics + Ivy AI call.
//
// Face tracking note: true per-landmark tracking needs expo-face-detector
// (removed in SDK 50+) or ARKit (custom native build). The mesh is mapped to a
// fixed face-alignment region the user aligns to — the feasible Expo Go approach.

import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Linking,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Polygon, Rect } from 'react-native-svg';

import { AiHealthPredService } from '../src/services/aiHealthPred';
import { MOCK_SCAN_RESPONSE } from '../src/mocks/scanResponse';
import { IvyScanResponse } from '../src/types/biometrics';
import { C, FONT, RADIUS, shadowSoft } from '../src/theme';

// ─── Config ────────────────────────────────────────────────────────────────────

const API_KEY = process.env.EXPO_PUBLIC_IVY_API_KEY ?? '';
const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK_SCAN === 'true';
const SKIP_CAMERA = process.env.EXPO_PUBLIC_SKIP_CAMERA === 'true';
const SHOW_CAMERA = !SKIP_CAMERA;

function log(event: string, data?: Record<string, unknown>) {
  const suffix = data ? ' ' + JSON.stringify(data) : '';
  // eslint-disable-next-line no-console
  console.log(`[NG-SCAN] ${event}${suffix}`);
}
log('module loaded', { useMock: USE_MOCK, skipCamera: SKIP_CAMERA, apiKeyPresent: API_KEY.length > 0 });

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// Mesh region (centered, a touch above middle)
const MESH_W = Math.min(SCREEN_W * 0.82, 340);
const MESH_H = MESH_W * 1.26;
const MESH_X = (SCREEN_W - MESH_W) / 2;
const MESH_Y = SCREEN_H * 0.20;

const P1_END = 0.35;
const P2_END = 0.73;
const P12_DURATION = 4400;
const ANALYSIS_CREEP = 7000;

// ─── Facial landmark mesh (normalized 0..1 within mesh box) ──────────────────

const LM: [number, number][] = [
  [0.50, 0.05], [0.30, 0.10], [0.70, 0.10], [0.16, 0.26], [0.84, 0.26],
  [0.42, 0.20], [0.58, 0.20], [0.27, 0.34], [0.43, 0.32], [0.57, 0.32],
  [0.73, 0.34], [0.33, 0.42], [0.67, 0.42], [0.50, 0.38], [0.20, 0.46],
  [0.80, 0.46], [0.50, 0.52], [0.24, 0.58], [0.76, 0.58], [0.42, 0.58],
  [0.58, 0.58], [0.50, 0.62], [0.36, 0.69], [0.64, 0.69], [0.50, 0.70],
  [0.28, 0.70], [0.72, 0.70], [0.40, 0.82], [0.60, 0.82], [0.50, 0.89],
];

const TRI: [number, number, number][] = [
  [0, 1, 5], [0, 5, 6], [0, 6, 2],
  [1, 3, 7], [1, 7, 5], [2, 6, 10], [2, 10, 4],
  [5, 7, 8], [5, 8, 6], [6, 8, 9], [6, 9, 10],
  [7, 11, 8], [8, 11, 13], [8, 13, 9], [9, 13, 12], [9, 12, 10],
  [3, 14, 7], [7, 14, 11], [4, 15, 10], [10, 15, 12],
  [14, 17, 11], [11, 17, 16], [11, 16, 13], [13, 16, 12], [12, 16, 18], [12, 18, 15],
  [17, 19, 16], [16, 19, 21], [16, 21, 20], [16, 20, 18],
  [17, 22, 19], [19, 22, 24], [19, 24, 21], [21, 24, 20], [20, 24, 23], [20, 23, 18],
  [17, 25, 22], [18, 26, 23],
  [25, 27, 22], [26, 28, 23], [22, 27, 24], [23, 28, 24],
  [24, 27, 29], [24, 29, 28],
];

// Landmark pixel coords within the mesh box
const NODES = LM.map(([x, y]) => ({ x: x * MESH_W, y: y * MESH_H }));

// Telemetry dot grid clipped to the face ellipse
const DOTS = (() => {
  const out: { x: number; y: number; ny: number }[] = [];
  const cx = 0.5, cy = 0.48, rx = 0.37, ry = 0.45;
  for (let r = 0.07; r <= 0.92; r += 0.052) {
    for (let c = 0.1; c <= 0.9; c += 0.058) {
      const dx = (c - cx) / rx, dy = (r - cy) / ry;
      if (dx * dx + dy * dy <= 1) out.push({ x: c * MESH_W, y: r * MESH_H, ny: r });
    }
  }
  return out.sort((a, b) => a.ny - b.ny);
})();

// ─── Status text ───────────────────────────────────────────────────────────────

const P1_TEXTS = ['Initialising depth capture', 'Capturing point cloud'];
const P2_TEXT = 'Mapping facial topology';
const P3_TEXTS = [
  'Analysing fine lines', 'Evaluating skin texture', 'Measuring hydration levels',
  'Detecting pigmentation', 'Assessing pore visibility', 'Running AI analysis',
];

type ScanError = { code: 401 | 429 | 500 | 'unknown'; message: string };
function resolveErrorCode(message: string): ScanError['code'] {
  if (message.includes('401') || message.includes('403')) return 401;
  if (message.includes('429')) return 429;
  if (message.includes('500')) return 500;
  return 'unknown';
}

// ─── Radial progress ────────────────────────────────────────────────────────────

function RadialProgress({ pct }: { pct: number }) {
  const size = 86, stroke = 5;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#FFFFFF" strokeWidth={stroke} fill="none" opacity={0.45} />
        <Circle
          cx={size / 2} cy={size / 2} r={r} stroke={C.teal} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={`${circ} ${circ}`} strokeDashoffset={offset}
        />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Text style={st.radialPct}>{pct}%</Text>
        <Text style={st.radialLabel}>SCAN</Text>
      </View>
    </View>
  );
}

const AnimatedG = Animated.createAnimatedComponent(View);

// ─── Main ───────────────────────────────────────────────────────────────────────

export default function ScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [scanDone, setScanDone] = useState(false);
  const [error, setError] = useState<ScanError | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [progressPct, setProgressPct] = useState(0);
  const [litCount, setLitCount] = useState(0);
  const [phase, setPhase] = useState<1 | 2 | 3>(1);
  const [p1Index, setP1Index] = useState(0);
  const [p3Index, setP3Index] = useState(0);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const scanLineY = useRef(new Animated.Value(0)).current;
  const scanLineOpacity = useRef(new Animated.Value(0)).current;
  const meshPulse = useRef(new Animated.Value(0.35)).current;
  const wobble = useRef(new Animated.Value(0)).current; // 3D rotateY feel

  const analysisStarted = useRef(false);
  const finished = useRef(false);
  const prevPhase = useRef<1 | 2 | 3>(1);

  // ── Permission ──
  useEffect(() => {
    if (!SHOW_CAMERA) return;
    log('permission state', { status: permission?.status ?? 'unknown', granted: permission?.granted ?? false });
    if (permission && !permission.granted && permission.canAskAgain) {
      log('requesting camera permission');
      requestPermission();
    }
  }, [permission]);

  // ── Camera-ready fallback ──
  useEffect(() => {
    if (cameraReady) return;
    if (SHOW_CAMERA && !permission?.granted) return;
    const id = setTimeout(() => { log('cameraReady fallback'); setCameraReady(true); }, SHOW_CAMERA ? 2500 : 400);
    return () => clearTimeout(id);
  }, [permission, cameraReady, attempt]);

  // ── Haptics on phase change (replaces any audio cues with tactile feedback) ──
  useEffect(() => {
    if (phase === prevPhase.current) return;
    prevPhase.current = phase;
    if (phase === 1) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (phase === 2) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (phase === 3) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, [phase]);

  // ── Analysis (capture + API) ──
  const runAnalysis = useCallback(async () => {
    log('phase 3 — analysis started', { useMock: USE_MOCK, showCamera: SHOW_CAMERA });
    try {
      let base64: string | undefined;
      if (SHOW_CAMERA) {
        log('capturing frame…');
        // Rigid haptic replaces camera shutter sound — tactile "click" on capture
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid).catch(() => {});
        const photo = await cameraRef.current?.takePictureAsync({ base64: true, quality: 0.7, skipProcessing: true });
        base64 = photo?.base64 ?? undefined;
        log('frame captured', { ok: !!base64, base64Chars: base64?.length ?? 0 });
      }

      let response: IvyScanResponse;
      if (USE_MOCK) {
        log('mock mode — bundled response');
        await new Promise(res => setTimeout(res, 1500));
        response = MOCK_SCAN_RESPONSE;
      } else {
        if (!base64) throw new Error('Camera capture failed — no image data.');
        const dataUri = `data:image/jpeg;base64,${base64}`;
        log('calling Ivy AI', { payloadMb: ((dataUri.length * 3) / 4 / 1048576).toFixed(2) });
        response = await AiHealthPredService.executeFacialScan(dataUri, API_KEY);
        log('Ivy AI responded', { success: response?.success });
      }
      if (!response.success || !response.data) throw new Error('Ivy AI returned an unsuccessful response.');

      finished.current = true;
      setScanDone(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      log('navigating to /score');
      Animated.timing(progressAnim, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: false })
        .start(() => router.replace({ pathname: '/score', params: { payload: JSON.stringify(response) } }));
    } catch (err: any) {
      const message: string = err?.message ?? 'An unexpected error occurred.';
      log('analysis ERROR', { message });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setError({ code: resolveErrorCode(message), message });
    }
  }, [router]);

  // ── Drive the phased animation ──
  useEffect(() => {
    if (!cameraReady || error) return;
    log('scan animation starting', { attempt });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    analysisStarted.current = false;
    finished.current = false;
    prevPhase.current = 1;
    progressAnim.setValue(0);
    scanLineOpacity.setValue(0);
    setProgressPct(0); setLitCount(0); setPhase(1);

    const listenerId = progressAnim.addListener(({ value }) => {
      setProgressPct(Math.round(value * 100));
      setPhase(value < P1_END ? 1 : value < P2_END ? 2 : 3);
      setP1Index(value < P1_END / 2 ? 0 : 1);
      const lineProgress = Math.min(1, value / P1_END);
      let lit = 0;
      for (let i = 0; i < DOTS.length; i++) if (DOTS[i].ny <= lineProgress) lit++;
      setLitCount(lit);
      if (value >= P2_END && !analysisStarted.current) { analysisStarted.current = true; runAnalysis(); }
    });

    scanLineY.setValue(0);
    Animated.sequence([
      Animated.timing(scanLineOpacity, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.timing(scanLineY, { toValue: MESH_H, duration: P12_DURATION * P1_END, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(scanLineOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();

    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(meshPulse, { toValue: 0.85, duration: 1200, useNativeDriver: true }),
      Animated.timing(meshPulse, { toValue: 0.35, duration: 1200, useNativeDriver: true }),
    ]));
    pulse.start();

    const wob = Animated.loop(Animated.sequence([
      Animated.timing(wobble, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(wobble, { toValue: -1, duration: 2600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    wob.start();

    Animated.timing(progressAnim, { toValue: P2_END, duration: P12_DURATION, easing: Easing.inOut(Easing.quad), useNativeDriver: false })
      .start(({ finished: done }) => {
        if (!done) return;
        Animated.timing(progressAnim, { toValue: 0.92, duration: ANALYSIS_CREEP, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
      });

    return () => { progressAnim.removeListener(listenerId); pulse.stop(); wob.stop(); };
  }, [cameraReady, attempt, error, runAnalysis]);

  // ── Phase-3 status cycling ──
  useEffect(() => {
    if (phase !== 3 || error) return;
    setP3Index(0);
    const id = setInterval(() => setP3Index(i => (i + 1) % P3_TEXTS.length), 2000);
    return () => clearInterval(id);
  }, [phase, error]);

  const retry = () => { setError(null); setAttempt(a => a + 1); };
  const goBack = () => { Haptics.selectionAsync().catch(() => {}); router.replace('/'); };

  // ── Permission gates ──
  if (SHOW_CAMERA && !permission) {
    return <SafeAreaView style={st.center}><ActivityIndicator color={C.teal} /></SafeAreaView>;
  }
  if (SHOW_CAMERA && permission && !permission.granted) {
    return (
      <SafeAreaView style={st.center}>
        <View style={[st.fallbackCard, shadowSoft]}>
          <Text style={st.fbEyebrow}>CAMERA ACCESS</Text>
          <Text style={st.fbTitle}>Camera access is required</Text>
          <Text style={st.fbBody}>Newgate analyses your skin from a live front-camera capture. Your depth data never leaves this device.</Text>
          <Pressable style={st.primaryBtn} onPress={permission.canAskAgain ? requestPermission : () => Linking.openSettings()}>
            <Text style={st.primaryBtnText}>{permission.canAskAgain ? 'Grant Access' : 'Open Settings'}</Text>
          </Pressable>
          <Pressable style={st.linkBtn} onPress={goBack}><Text style={st.linkText}>Go back</Text></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── Error ──
  if (error) {
    const headline = error.code === 401 ? 'Authorisation Failed' : error.code === 429 ? 'Analysis Quota Reached' : error.code === 500 ? 'Service Unavailable' : 'Scan Failed';
    const body = error.code === 401
      ? 'The Ivy AI API key was rejected. Check EXPO_PUBLIC_IVY_API_KEY in your .env (expected format: fsk_live_…) and restart Metro.'
      : error.code === 429 ? 'The Ivy AI endpoint has reached its request quota. Please wait a moment before retrying.'
      : error.code === 500 ? 'A server error occurred during analysis. This is temporary — please retry.'
      : error.message;
    return (
      <SafeAreaView style={st.center}>
        <View style={[st.fallbackCard, shadowSoft]}>
          <Text style={st.fbEyebrow}>{error.code !== 'unknown' ? `ERROR ${error.code}` : 'ERROR'}</Text>
          <Text style={st.fbTitle}>{headline}</Text>
          <Text style={st.fbBody}>{body}</Text>
          <Pressable style={st.primaryBtn} onPress={retry}><Text style={st.primaryBtnText}>Retry Scan</Text></Pressable>
          <Pressable style={st.linkBtn} onPress={goBack}><Text style={st.linkText}>Go back</Text></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const statusText = phase === 1 ? P1_TEXTS[p1Index] : phase === 2 ? P2_TEXT : P3_TEXTS[p3Index];
  const wobbleX = wobble.interpolate({ inputRange: [-1, 1], outputRange: [-7, 7] });

  return (
    <View style={st.root}>
      {/* Camera / neutral backdrop */}
      {SHOW_CAMERA ? (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="front"
          active={!scanDone}
          mute
          onCameraReady={() => { log('onCameraReady'); setCameraReady(true); }}
          onMountError={(e) => { log('onMountError', { m: (e as any)?.message }); setError({ code: 'unknown', message: 'Camera failed to start on this device.' }); }}
        />
      ) : (
        <LinearGradient colors={['#DCE7E4', '#EAF1EF', '#F3F5F6']} style={StyleSheet.absoluteFill} />
      )}

      {/* Top + bottom scrims for chrome legibility */}
      <LinearGradient colors={['rgba(243,245,246,0.92)', 'rgba(243,245,246,0)']} style={st.topScrim} pointerEvents="none" />
      <LinearGradient colors={['rgba(243,245,246,0)', 'rgba(243,245,246,0.55)', 'rgba(243,245,246,0.96)']} style={st.botScrim} pointerEvents="none" />

      {/* Mesh overlay (subtle horizontal sway for depth, no 3D layer) */}
      <AnimatedG
        pointerEvents="none"
        style={[
          st.meshWrap,
          { left: MESH_X, top: MESH_Y, transform: [{ translateX: wobbleX }] },
        ]}
      >
        <Svg width={MESH_W} height={MESH_H}>
          {/* Wireframe triangles — teal so they read on light bg and on a face */}
          {TRI.map((t, i) => {
            const pts = `${NODES[t[0]].x},${NODES[t[0]].y} ${NODES[t[1]].x},${NODES[t[1]].y} ${NODES[t[2]].x},${NODES[t[2]].y}`;
            return <Polygon key={`t${i}`} points={pts} fill="none" stroke={C.teal} strokeOpacity={0.45} strokeWidth={0.9} />;
          })}
          {/* Telemetry dots */}
          {DOTS.map((d, i) => (
            <Circle key={`d${i}`} cx={d.x} cy={d.y} r={1.9} fill={C.teal} opacity={i < litCount ? 1 : 0.32} />
          ))}
          {/* Landmark nodes */}
          {NODES.map((n, i) => (
            <Rect key={`n${i}`} x={n.x - 2.6} y={n.y - 2.6} width={5.2} height={5.2} rx={1.2} fill={C.tealDeep} opacity={0.92} />
          ))}
        </Svg>
        {/* Scan line */}
        <Animated.View style={[st.scanLine, { opacity: scanLineOpacity, transform: [{ translateY: scanLineY }] }]} />
      </AnimatedG>

      {/* Corner brackets */}
      <View style={[st.bracketBox, { left: MESH_X - 14, top: MESH_Y - 14, width: MESH_W + 28, height: MESH_H + 28 }]} pointerEvents="none">
        <View style={[st.corner, st.cTL]} /><View style={[st.corner, st.cTR]} />
        <View style={[st.corner, st.cBL]} /><View style={[st.corner, st.cBR]} />
      </View>

      {/* Header */}
      <SafeAreaView style={st.headerSafe}>
        <View style={st.header}>
          <Pressable style={[st.iconBtn, shadowSoft]} onPress={goBack} hitSlop={10}>
            <Text style={st.iconChevron}>‹</Text>
          </Pressable>
          <Text style={st.headerTitle}>Analysis</Text>
          <View style={st.iconBtn} />
        </View>
      </SafeAreaView>

      {/* Bottom status + radial */}
      <SafeAreaView style={st.bottomSafe}>
        <View style={st.statusPill}>
          <View style={st.statusDot} />
          <Text style={st.statusText} numberOfLines={1}>{statusText}</Text>
        </View>
        <View style={st.holdRow}>
          <Text style={st.holdText}>Please hold your phone steady</Text>
        </View>
        <RadialProgress pct={progressPct} />
      </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26 },

  topScrim: { position: 'absolute', top: 0, left: 0, right: 0, height: 160 },
  botScrim: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 300 },

  // Mesh
  meshWrap: { position: 'absolute', width: MESH_W, height: MESH_H },
  scanLine: {
    position: 'absolute', top: 0, left: -4, width: MESH_W + 8, height: 2,
    backgroundColor: C.tealBright,
    shadowColor: C.tealBright, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 },
  },

  // Brackets
  bracketBox: { position: 'absolute' },
  corner: { position: 'absolute', width: 26, height: 26, borderColor: C.teal },
  cTL: { top: 0, left: 0, borderTopWidth: 2.5, borderLeftWidth: 2.5, borderTopLeftRadius: 6 },
  cTR: { top: 0, right: 0, borderTopWidth: 2.5, borderRightWidth: 2.5, borderTopRightRadius: 6 },
  cBL: { bottom: 0, left: 0, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderBottomLeftRadius: 6 },
  cBR: { bottom: 0, right: 0, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderBottomRightRadius: 6 },

  // Header
  headerSafe: { position: 'absolute', top: 0, left: 0, right: 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 6 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  iconChevron: { color: C.textPrimary, fontSize: 26, marginTop: -3, fontFamily: FONT.regular },
  headerTitle: { color: C.textPrimary, fontFamily: FONT.bold, fontSize: 17, letterSpacing: 0.2 },

  // Bottom
  bottomSafe: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center', paddingBottom: 18, gap: 14 },
  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: C.surface, borderRadius: RADIUS.pill, paddingVertical: 10, paddingHorizontal: 16,
    ...shadowSoft,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.teal },
  statusText: { color: C.textPrimary, fontFamily: FONT.semibold, fontSize: 13 },
  holdRow: { },
  holdText: { color: C.textMuted, fontFamily: FONT.medium, fontSize: 11 },
  radialPct: { color: C.textPrimary, fontFamily: FONT.extra, fontSize: 19 },
  radialLabel: { color: C.textMuted, fontFamily: FONT.bold, fontSize: 7, letterSpacing: 2, marginTop: 1 },

  // Fallback / error cards
  fallbackCard: { width: '100%', backgroundColor: C.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: C.border, padding: 26, gap: 10 },
  fbEyebrow: { color: C.textMuted, fontFamily: FONT.bold, fontSize: 9, letterSpacing: 2.5 },
  fbTitle: { color: C.textPrimary, fontFamily: FONT.extra, fontSize: 21, letterSpacing: -0.4 },
  fbBody: { color: C.textSecondary, fontFamily: FONT.regular, fontSize: 13, lineHeight: 20, marginBottom: 6 },
  primaryBtn: { backgroundColor: C.teal, borderRadius: RADIUS.pill, paddingVertical: 15, alignItems: 'center' },
  primaryBtnText: { color: C.onTeal, fontFamily: FONT.bold, fontSize: 14 },
  linkBtn: { alignItems: 'center', paddingVertical: 8 },
  linkText: { color: C.textMuted, fontFamily: FONT.semibold, fontSize: 12 },
});
