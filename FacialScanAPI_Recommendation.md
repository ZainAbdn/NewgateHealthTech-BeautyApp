# Facial Scan API — Implementation Recommendation

## Overview

Rebuild `app/scan.tsx` into a **production-grade skin analysis screen** that opens a live camera, overlays a face-tracking grid, runs a phased scan animation, and calls the **Ivy AI facial analysis API** to deliver clinical-grade skin metrics.

---

## Problem

The current `app/scan.tsx` renders a **static animated dot grid** with no actual camera feed. The animations (scan line, dot reveal, progress bar) work correctly, but the screen shows a blank dark viewport instead of the user's face. The camera is not initialised.

---

## API Contract

| Field | Value |
|-------|-------|
| **Endpoint** | `POST https://facial-scan.aihealthpred.com/v1/scan/analyze` |
| **Auth** | `Authorization: Bearer <EXPO_PUBLIC_IVY_API_KEY>` |
| **Content-Type** | `application/json` |
| **Body** | `{ "image": "data:image/jpeg;base64,..." }` |
| **Hard Limit** | Payload must not exceed **4 MB** (enforced before fetch in `AiHealthPredService`) |
| **Response** | `IvyScanResponse` — `{ success, data?: { scanId, processingMs, analysis } }` |
| **Key Error Codes** | `429` (quota exceeded), `500` (server error) |

### Environment Variables

```env
# Ivy AI bearer token
EXPO_PUBLIC_IVY_API_KEY=<your-key>

# Data source: false = live Ivy AI API, true = bundled mock JSON
EXPO_PUBLIC_USE_MOCK_SCAN=false

# Camera hardware bypass (true ONLY for iOS Simulator)
EXPO_PUBLIC_SKIP_CAMERA=false
```

---

## Recommended Scan Flow

### Phase 1 — Depth Capture (0–35%)

- Open the **front-facing camera** using `expo-camera` and display a live preview filling the scan viewport.
- Overlay the **teal dot grid** on top of the camera feed, mapped to the user's facial geometry.
- The **teal scan line** sweeps top-to-bottom. Dots illuminate sequentially as the line passes.
- **Status texts**: *"Initialising depth capture"* → *"Capturing point cloud"*

### Phase 2 — Topology Mapping (35–73%)

- A subtle **pulsing mesh/wireframe overlay** animates across the face region.
- **Status text**: *"Mapping facial topology"*

### Phase 3 — AI Analysis (73–100%)

- **Capture a frame** from the camera and convert to base64 JPEG.
- Call `AiHealthPredService.executeFacialScan()` from `src/services/aiHealthPred.ts`.
- While the API call is in-flight, cycle animated status texts every ~2 seconds:
  - *"Analysing fine lines"*
  - *"Evaluating skin texture"*
  - *"Measuring hydration levels"*
  - *"Detecting pigmentation"*
  - *"Assessing pore visibility"*
  - *"Running AI analysis"*
- The progress bar animates smoothly during this phase.

### On Completion

- **Success** → navigate to `/report` and pass the `IvyScanResponse` data.
- **Error** → show an inline error state with retry. Surface specific copy for `429` (quota exceeded) and `500` (server error).

---

## Data Types (from `src/types/biometrics.ts`)

```typescript
interface IvyMetric {
  score: number;     // 0-100
  label: string;     // e.g., "minimal", "fair", "good"
  note: string;      // Clinical note — render verbatim in UI
}

interface IvyAnalysis {
  overallHealthScore: number;
  cosmeticSkinType: string;
  metrics: {
    pigmentation?: IvyMetric;
    redness?: IvyMetric;
    hydration?: IvyMetric;
    fineLines?: IvyMetric;
    firmness?: IvyMetric;
    oiliness?: IvyMetric;
    poreVisibility?: IvyMetric;
    darkCircles?: IvyMetric;
    darkSpots?: IvyMetric;
    eyeBags?: IvyMetric;
    evenness?: IvyMetric;
  };
  skinStrengths: string[];
  skincareRecommendations: string[];
  lifestyleTips: string[];
  disclaimer: string;
}

interface IvyScanResponse {
  success: boolean;
  data?: {
    scanId: string;
    processingMs: number;
    analysis: IvyAnalysis;
  };
}
```

---

## Technical Requirements

| Requirement | Detail |
|-------------|--------|
| **Camera permission** | Request on mount; show a graceful fallback if denied |
| **API key source** | `process.env.EXPO_PUBLIC_IVY_API_KEY` |
| **Image capture** | `camera.takePictureAsync({ base64: true, quality: 0.7 })` — keep under 4 MB |
| **Privacy** | Raw depth data (`LocalDepthMetrics`) must **never** leave the device. Only the RGB JPEG is sent to the API |
| **Dependencies** | `expo-camera` (install if not present). Avoid unnecessary packages |
| **Type safety** | Use `IvyScanResponse`, `IvyAnalysis` from `src/types/biometrics.ts` |

---

## Design Constraints (from `CLAUDE.md`)

| Token | Hex | Usage |
|-------|-----|-------|
| `bg` | `#0C1210` | Screen background |
| `surface` | `#131C19` | Cards, rows |
| `border` | `#1D2D29` | All borders and dividers |
| `teal` | `#4EDDC4` | Accent: scores, grid dots, CTA buttons |
| `tealDim` | `#1F4F46` | Inactive tracks, tag borders |
| `textPrimary` | `#EDF2F0` | Primary labels |
| `textSecondary` | `#6A7F79` | Clinical notes, body text |
| `textMuted` | `#3B524D` | Section labels, disclaimers |

### Visual Rules
- **Corner brackets**: Keep the four teal corner brackets framing the scan viewport.
- **Progress bar**: Thin 1.5px teal track at the bottom.
- **Camera overlay**: Apply a slight dark vignette so the teal grid/dots remain visually prominent.
- **Aesthetic**: Elite minimalist — subtle, buttery-smooth animations. No rainbow colors, no gamified score effects, no accent color other than teal.
- **Typography**: Section labels 8–9px uppercase `letterSpacing: 3+`. Body 12–13px. Progress numeral 22px bold.

---

## Files to Modify / Create

| Action | File | Notes |
|--------|------|-------|
| **REWRITE** | `app/scan.tsx` | Full rebuild: camera + overlay + API integration |
| **MOVE** | `aiHealthPred.ts` → `src/services/aiHealthPred.ts` | If not already moved |
| **MOVE** | `biometrics.ts` → `src/types/biometrics.ts` | If not already moved |
| **VERIFY** | `app/report.tsx` | Ensure it can receive and render `IvyScanResponse` data |

---

## References

- **Design prototype**: `AppDesign-ClaudeDesign/Newgate Skin.dc.html` and `AppDesign-ClaudeDesign/screenshots/`
- **Service class**: `aiHealthPred.ts` — `AiHealthPredService.executeFacialScan(base64Uri, apiKey)`
- **App plan**: `Elite_Minimalist_Skincare_App_Plan.md`
