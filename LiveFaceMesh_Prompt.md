# Prompt: Live Face-Tracking 3D Mesh with Wave Scan Animation

> Copy-paste this into your next conversation or use it directly as a task spec.

---

## Replace the Static Mesh with a Real-Time Face-Tracking 3D Mesh + Wave Scan Effect

### Context

**File**: `app/scan.tsx` (480 lines) — React Native / Expo SDK 54, iOS only.

**Current state**: The scan screen displays a live front camera (`expo-camera` `CameraView`) with a **static SVG mesh overlay** positioned at a fixed region (`MESH_X`, `MESH_Y`, `MESH_W`, `MESH_H`). The mesh is built from 30 hardcoded landmark points (`LM` array, line 63) connected by 43 manually-defined triangles (`TRI` array, line 72), plus ~200 telemetry dots clipped to an ellipse (`DOTS`, line 90). A single horizontal scan line sweeps top-to-bottom during Phase 1. The mesh does **not move** — the user must align their face to it. It feels like a static overlay, not a live scanner.

**Goal**: Replace this with a **live face-tracking mesh** that locks onto the user's actual face in real-time (like a Snapchat/Instagram filter) and add a **wave-based scanning animation** that radiates outward across the face during analysis — making the scan feel alive, dynamic, and premium.

---

### What to Build

#### 1. Real-Time Face Detection and Mesh Tracking

Replace `expo-camera` with `react-native-vision-camera` v4 and add the `react-native-vision-camera-face-detector` plugin to get ML Kit face detection running in a frame processor.

**Face data to capture per frame** (at 30fps):
- **Bounding box**: x, y, width, height of the detected face
- **Landmarks** (key points): left eye, right eye, nose base, mouth left, mouth right, left ear, right ear, left cheek, right cheek
- **Contours** (point arrays outlining features): face oval (~36 points), left eye (~16 points), right eye (~16 points), left eyebrow (~5 points), right eyebrow (~5 points), nose bridge (~5 points), nose bottom (~5 points), upper lip top (~11 points), upper lip bottom (~9 points), lower lip top (~9 points), lower lip bottom (~11 points)

**What to do with the data**:
- Store detected face geometry in a `Reanimated useSharedValue` for 60fps-smooth reactivity
- Use the **face oval contour** as the outer boundary of the mesh (replaces the hardcoded ellipse)
- Use **eye, brow, nose, lip contours** as internal constraint boundaries for the triangulation
- The mesh should perfectly track the user's face as they move — tilt head left, mesh tilts left; move closer, mesh scales up; look away, mesh follows

**Triangulation**: Perform Delaunay triangulation over all the detected contour points to generate the wireframe mesh dynamically each frame. This produces ~100-150 triangles that perfectly conform to the face's actual geometry.

**Rendering**: Use `@shopify/react-native-skia` (Skia canvas) to draw the mesh directly in the frame processor — this is the only way to render overlays at camera framerate without dropping frames. Draw:
- **Wireframe triangles**: thin teal strokes (`#15B6A0`, 0.8pt, 40% opacity) connecting all triangulated points
- **Feature outlines**: slightly brighter teal strokes (60% opacity) tracing the eye, brow, nose, and lip contours specifically — so these features pop visually
- **Landmark nodes**: small teal-filled squares (4x4pt, rounded corners) at the 9 key landmark positions

#### 2. Wave-Based Scanning Animation

Replace the single horizontal scan line with a **radial wave pulse** effect that emanates from the center of the detected face outward. This creates the feeling of scanning the entire face with energy waves, not just swiping a line across it.

**Wave behavior**:
- **Origin point**: the nose-base landmark (center of the face)
- **Shape**: concentric elliptical rings that expand outward from the origin, conforming roughly to the face oval's aspect ratio
- **Count**: 3 waves active simultaneously, staggered — when one wave reaches the edge, a new one spawns at center
- **Speed**: each wave takes ~1.8 seconds to travel from center to face boundary
- **Visual**: each wave ring is a teal gradient stroke that:
  - Starts bright and opaque at center (teal, 80% opacity, 2pt stroke)
  - Fades and thins as it expands outward (teal, 10% opacity, 0.5pt stroke at edge)
  - Has a subtle teal glow/shadow behind it (shadowRadius: 4, teal color)
- **During Phase 1 (0-35%)**: Waves pulse slowly (one every 2s) — "initialising"
- **During Phase 2 (35-73%)**: Waves pulse faster (one every 1.2s) — "mapping topology"
- **During Phase 3 (73-100%)**: Waves pulse rapidly (one every 0.7s) — "running AI analysis" — and the mesh wireframe briefly brightens with each wave pass, creating a shimmer/highlight effect where the wave front intersects the triangulated mesh edges

**Wave interaction with mesh**: As a wave ring passes over a triangle in the mesh, that triangle briefly brightens (opacity spikes to 80% for ~200ms, then fades back to 40%). This creates a ripple-highlight effect across the mesh — each wave "activates" the triangles it touches as it expands.

#### 3. Feature-Specific Highlighting During Analysis

During Phase 3 (AI analysis in progress), as the status text cycles through analysis stages, **highlight the relevant facial zone** on the mesh:

| Status Text | Highlighted Zone | How |
|-------------|-----------------|-----|
| "Analysing fine lines" | Forehead contour + eye area | Those triangles glow brighter teal for 2s |
| "Evaluating skin texture" | Full face mesh pulse | All triangles pulse once |
| "Measuring hydration levels" | Cheeks (left + right) | Cheek-area triangles glow |
| "Detecting pigmentation" | Jawline + temples | Outer-edge triangles glow |
| "Assessing pore visibility" | Nose contour area | Nose-bridge triangles glow |
| "Running AI analysis" | Full face rapid shimmer | Fast full-face wave burst |

This ties the status text directly to the visual — the user can **see** which part of their face is being analyzed as the text updates.

#### 4. "Face Not Detected" State

When no face is detected in the camera frame:
- Show a **static elliptical guide** outline (teal, dashed stroke, 40% opacity) centered on screen — the same shape/size as the current mesh region
- Display text: "Position your face in the frame" in the status pill
- The scan animation pauses — does not progress
- When a face is detected, the guide smoothly morphs into the live mesh (300ms spring animation)

---

### Animation Timeline (Preserved from Current)

Keep the existing 3-phase progress system and all durations — only the visual representation changes:

| Phase | Progress | Duration | Current Animation | New Animation |
|-------|----------|----------|-------------------|---------------|
| **Phase 1** | 0-35% | ~1.5s | Single scan line sweeps top-to-bottom, dots illuminate sequentially | Slow radial waves pulse from nose outward, mesh triangles activate row-by-row as waves pass |
| **Phase 2** | 35-73% | ~2.9s | Mesh pulses opacity, horizontal wobble sway | Faster waves, mesh fully visible and tracking face, subtle face-following wobble via head tracking |
| **Phase 3** | 73-100% | API call (~7s creep) | Status text cycles every 2s | Rapid waves + zone-specific highlighting synchronized with status text |

### What to Keep (Do NOT Change)

- **All bottom UI**: status pill, "hold steady" text, radial progress component, progress percentage
- **All top UI**: header bar with back chevron, "Analysis" title
- **Corner brackets**: keep the 4 teal corner bracket markers, but make them track the face bounding box (not fixed position)
- **Permission flow**: camera permission request, denied state, settings redirect
- **Error handling**: all error codes (401, 429, 500), error cards, retry flow
- **API integration**: `runAnalysis()` function, `AiHealthPredService.executeFacialScan()`, mock mode, frame capture
- **Haptics**: phase-change haptics, success/error notification haptics
- **Phase timing**: `P1_END=0.35`, `P2_END=0.73`, `P12_DURATION=4400`, `ANALYSIS_CREEP=7000`
- **Status texts**: all P1, P2, P3 status text arrays
- **Environment flags**: `EXPO_PUBLIC_SKIP_CAMERA`, `EXPO_PUBLIC_USE_MOCK_SCAN`
- **Logging**: `[NG-SCAN]` console logging throughout

### Simulator / Skip-Camera Fallback

When `EXPO_PUBLIC_SKIP_CAMERA=true` (iOS Simulator, no camera hardware):
- Fall back to the **current static mesh** approach — hardcoded `LM`/`TRI`/`DOTS` arrays rendered via `react-native-svg` (keep this code path)
- The wave animation still plays on top of the static mesh (just not face-tracked)
- The gradient background (`LinearGradient`) replaces the camera view

---

### Required Dependencies

```bash
# Remove current camera
npm uninstall expo-camera

# Install Vision Camera + face detection + Skia
npx expo install react-native-vision-camera@^4.7 \
  react-native-vision-camera-face-detector \
  @shopify/react-native-skia \
  react-native-worklets-core
```

**Babel config** — add to `babel.config.js` plugins array:
```js
'react-native-worklets-core/plugin'
```

**Build requirement**: This requires a **Development Build** (`npx expo prebuild --platform ios` + `npx expo run:ios`). Vision Camera and Skia frame processors cannot run in Expo Go.

Update `app.json` to add Vision Camera's camera permission plugin.

---

### Coordinate System

ML Kit returns contour coordinates in **camera frame space** (e.g., 1920x1080 for a front camera). You must transform these to **screen preview space**:

1. Get the camera frame dimensions from the frame processor
2. Get the preview dimensions (screen width x height)
3. Compute scale factors: `scaleX = previewWidth / frameWidth`, `scaleY = previewHeight / frameHeight`
4. **Mirror X-axis** for front-facing camera: `screenX = previewWidth - (frameX * scaleX)`
5. Apply Y scaling: `screenY = frameY * scaleY`

This mapping must happen every frame inside the worklet — no JS-thread round-trip.

---

### Performance Constraints

- Face detection must run via `runAsync` in the frame processor to avoid blocking the render thread
- Skia draw calls should be minimal: ~150 path segments (triangles) + 3 elliptical wave rings + ~130 contour dots
- Target: 30fps detection, 60fps rendering
- Use `useSharedValue` (Reanimated) for all face data passed between the worklet and Skia canvas

---

### Files to Reference

| File | What to Use |
|------|-------------|
| `app/scan.tsx` | Current implementation — keep all non-mesh code (permissions, errors, API, haptics, status texts, phases) |
| `src/theme.ts` | `C.teal` (#15B6A0), `C.tealBright` (#3FE0C6), `C.tealDeep` (#0E7E70), `FONT.*`, `RADIUS.*`, `shadowSoft` |
| `src/services/aiHealthPred.ts` | `AiHealthPredService.executeFacialScan()` — API call (keep identical) |
| `src/types/biometrics.ts` | `IvyScanResponse` — response type |
| `src/mocks/scanResponse.ts` | `MOCK_SCAN_RESPONSE` — mock mode fallback |
| `.env` | `EXPO_PUBLIC_IVY_API_KEY`, `EXPO_PUBLIC_USE_MOCK_SCAN`, `EXPO_PUBLIC_SKIP_CAMERA` |
| `babel.config.js` | Needs `react-native-worklets-core/plugin` added |
| `package.json` | Currently has `expo-camera`, `react-native-reanimated`, `react-native-svg`, `react-native-worklets` |

---

### Files to Modify

| Action | File | Change |
|--------|------|--------|
| **REWRITE** | `app/scan.tsx` | Full mesh/camera rebuild — VisionCamera + face detection + Skia + wave animation |
| **MODIFY** | `babel.config.js` | Add `react-native-worklets-core/plugin` |
| **MODIFY** | `package.json` | Swap `expo-camera` for `react-native-vision-camera` + new deps |
| **MODIFY** | `app.json` | Update camera permission plugin from expo-camera to vision-camera |
| **NO CHANGE** | All other files | API service, types, theme, mocks, other screens — untouched |
