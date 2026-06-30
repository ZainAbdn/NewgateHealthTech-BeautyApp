# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Project Status

This repo is **pre-scaffolded**. No `package.json` or Expo project exists yet. Before any `npx` or `expo` commands will work, bootstrap the project:

```bash
npx create-expo-app@latest . --template blank-typescript
expo install react-native-svg
```

Then move the root-level type and service stubs into their intended locations:

```
biometrics.ts   →  src/types/biometrics.ts
aiHealthPred.ts →  src/services/aiHealthPred.ts
```

Once scaffolded, the standard commands are:

```bash
npx expo start          # Launch Metro bundler (run on iPhone via Expo Go or iOS Simulator)
npx expo start --ios    # Open directly in iOS Simulator
npx tsc --noEmit        # Type-check without emitting
```

---

## Core Architecture: Hybrid Data Pipeline

The single most important architectural constraint is the **split between on-device and network data**:

| Pipeline | Sensor | Data | Leaves device? |
|---|---|---|---|
| Structural | TrueDepth / ARKit | `LocalDepthMetrics` (mm depth, volume loss) | **Never** |
| Cosmetic | AVFoundation RGB | Base64 JPEG data URI → `IvyAnalysis` | Yes, to Ivy AI endpoint |

`LocalDepthMetrics` is processed ephemerally on-device and must never appear in any network payload. The `AiHealthPredService` transmits only the RGB image.

**Ivy AI endpoint:** `POST https://facial-scan.aihealthpred.com/v1/scan/analyze`
- Auth: `Authorization: Bearer <token>`
- Body: `{ "image": "data:image/jpeg;base64,..." }`
- Hard limit: payload must not exceed **4 MB** (enforced before fetch in `AiHealthPredService.executeFacialScan`)
- Key error codes to surface in UI: **429** (quota exceeded), **500** (server error)

---

## Data Contracts

All types live in `src/types/biometrics.ts`:

- **`IvyMetric`** — `{ score: number (0-100), label: string, note: string }` — `note` is a clinical string meant to be rendered verbatim in the UI
- **`IvyAnalysis`** — top-level cosmetic result: `overallHealthScore`, `cosmeticSkinType`, `metrics` (11 optional `IvyMetric` fields), `skinStrengths[]`, `skincareRecommendations[]`, `lifestyleTips[]`, `disclaimer`
- **`IvyScanResponse`** — API envelope: `{ success, data?: { scanId, processingMs, analysis } }`
- **`LocalDepthMetrics`** — on-device only: `trueDepthFineLineMm`, `nasolabialFoldMm`, `underEyeVolumeLossCcm`

---

## UI Architecture

The primary screen is `src/screens/AnalysisDashboard.tsx`. It manages three states via a discriminated union `ScreenState`:

- `loading` → centered spinner
- `error` → `ErrorView` with code-specific copy (429 / 500 / unknown) + retry
- `success` → full `ScrollView` dashboard

**Rendering order in the success state:**
`HeroScoreCard` → `MetricsGrid` → `ClinicalTable` → `DepthSection` → `StrengthsList` → `RecommendationsList` → `TipsList` → disclaimer

`ScoreRing` uses `react-native-svg` (`Svg` + `Circle` with `strokeDashoffset`) — this is the only external dependency beyond Expo core.

Newgate product suggestions in `RecommendationsList` are resolved client-side by keyword-matching each recommendation string against a local lookup table in `AnalysisDashboard.tsx`.

---

## Design System

**iOS exclusive — no Android.** Platform: Expo SDK 56, React Native, Swift inline modules via Expo Inline Modules API.

All colors are defined in the `C` token object at the top of each screen file. The canonical palette:

| Token | Hex | Usage |
|---|---|---|
| `bg` | `#0C1210` | Screen background |
| `surface` | `#131C19` | Cards, rows |
| `surfaceAlt` | `#0F1714` | Alternating table rows, header rows |
| `border` | `#1D2D29` | All borders and dividers |
| `teal` | `#4EDDC4` | Accent: scores, tags, dots, CTA buttons |
| `tealDim` | `#1F4F46` | Product tag borders, inactive track |
| `textPrimary` | `#EDF2F0` | Primary labels, metric names |
| `textSecondary` | `#6A7F79` | Clinical notes, list body text |
| `textMuted` | `#3B524D` | Eyebrows, section labels, disclaimers |

**Typography rules:** Section labels are 8–9px, `fontWeight: '600'`, `letterSpacing: 3+`, always uppercase. Body copy is 12–13px with `lineHeight: 20`. Hero numerals are 72–76px, `weight: '700'`, `letterSpacing: -4`. Avoid weights below `'400'` or above `'700'`.

**Never use:** rainbow-colored progress bars, gamified score animations, or any accent color other than `teal`.

**Design reference:** `AppDesign-ClaudeDesign/` contains an interactive HTML prototype (`Newgate Skin.dc.html`) and screenshots of all flow states in `screenshots/`. Review these before making any visual changes.
