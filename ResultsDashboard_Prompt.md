# Prompt: Premium Scrollable Results Dashboard — Facial Zone Analysis

> Copy-paste this into your next conversation or use it directly as a task spec.

---

## Rebuild the Skin Report Screen as a Zone-Based Scrollable Dashboard

### Context
This is a React Native / Expo app (`app/report.tsx` or `app/score.tsx`). The API returns an `IvyScanResponse` containing `IvyAnalysis` with 11 skin metrics (see `src/types/biometrics.ts`). The current report screen renders all metrics as a flat list of gauge cards. **Replace it** with a premium, scrollable zone-based analysis where metrics are grouped by **facial region**, each section featuring a high-quality close-up model photograph of that area.

### Design Vision
A single vertically-scrolling screen divided into **6 facial zone sections**. Each section is a full-width card containing:

1. **Zone Header Row** — Left: a high-quality, clinical-grade close-up photograph (rounded square, ~80x80pt) of the facial area on a real model (not a 3D render — think editorial skincare photography, soft studio lighting, clean skin). Right: zone title in bold + a small aggregate score badge.

2. **Metric Rows** — Below the header, each metric within that zone gets its own row:
   - Left column: a **premium symbolic icon** (SF Symbols style — thin line weight, geometric, clinical). Examples: droplet for hydration, target for pores, wave lines for fine lines, hexagon for firmness.
   - Center: metric label (e.g., "Dark Circles") + severity tag pill (e.g., "Fair" in amber, "Good" in teal).
   - Right: score numeral (e.g., "61") + "/100" in muted text.
   - Below: the clinical note from `IvyMetric.note` rendered verbatim in secondary text — this is the clinical insight that makes it feel professional.
   - A thin horizontal progress bar under each row colored by score band: teal (>=75 good), amber (60-74 fair), coral (<60 concern).

3. **Zone Recommendation** — At the bottom of each zone card, if any `skincareRecommendations[]` item matches the zone's concern keywords, show a "Recommended" chip linking to the matched Newgate product (reuse the `NEWGATE_PRODUCTS` keyword-matching logic from the existing `report.tsx`).

### Facial Zone to API Metric Mapping

Map each zone to the **exact** `IvyAnalysis.metrics` keys from the API:

| Zone | Image Description | API Metrics | Icon Ideas |
|------|------------------|-------------|------------|
| **Overall** | Full face, front-facing, soft lighting | `overallHealthScore`, `cosmeticSkinType` | Radial score ring (large, hero) |
| **Forehead and T-Zone** | Close-up of forehead, temples, between brows | `fineLines`, `oiliness` | Wave for lines, half-circle for oil |
| **Eye Area** | Close-up of eye/periorbital region, slight angle | `darkCircles`, `eyeBags` | Moon crescent for circles, arc for bags |
| **Cheeks and Tone** | Cheek close-up showing skin surface texture | `hydration`, `redness`, `evenness` | Droplet for hydration, target for redness, grid for evenness |
| **Nose and Pores** | Nose bridge and nostril area close-up | `poreVisibility`, `oiliness` (secondary) | Hexagon grid for pores |
| **Jawline and Surface** | Jaw, chin, and cheek edge | `firmness`, `pigmentation`, `darkSpots` | Triangle for firmness, sun for pigment, dots for spots |

> **Important**: Only render a zone section if **at least one** of its mapped metrics is present in the API response (`metrics[key]` is not `undefined`). The API returns metrics optionally — never show empty sections.

### The "Overall" Hero Section (Top of Scroll)

The first section is special — a large hero card:
- **Full-width blurred model face** as a subtle background image (20% opacity, gaussian blur), with the zone content overlaid.
- **Large score ring** (like the existing `ScoreRing` component) centered — teal arc, overall score in large bold numeral (60-72pt), "/100" subscript, `cosmeticSkinType` label below (e.g., "Combination — Dehydrated T-Zone").
- A one-line status summary based on score band:
  - >=80: "Your skin is in excellent condition"
  - >=70: "Your skin is in good condition"
  - >=60: "Your skin is in fair condition — room for improvement"
  - <60: "Several areas need attention"

### Image Requirements

Generate **6 high-quality close-up photographs** using the `generate_image` tool. Each should be:
- **Subject**: A real-looking model (not 3D render, not cartoon) with healthy, clean skin. Diverse representation welcome. Neutral expression. No makeup distractions.
- **Framing**: Tightly cropped to the specific facial zone (e.g., just the eye and brow area, just the nose bridge, just the jaw). Shot like a clinical skincare editorial — think Aesop, Drunk Elephant, or La Mer product photography.
- **Lighting**: Soft, diffused studio lighting. No harsh shadows. Clean, clinical feel.
- **Color palette**: Slightly desaturated / muted tones that complement the Newgate light theme (`#F3F5F6` background). Not overly warm or cool — neutral skin tones.
- **Shape**: Square (1:1 ratio), displayed at 80x80pt with `borderRadius: 16`.

Image list:
1. `zone_overall.png` — Full face, front-facing, soft lighting
2. `zone_forehead.png` — Forehead and temple close-up
3. `zone_eyes.png` — Eye/periorbital area, slight angle
4. `zone_cheeks.png` — Cheek surface texture close-up
5. `zone_nose.png` — Nose bridge and pores close-up
6. `zone_jawline.png` — Jawline and chin edge

### Icon System

Use **custom SVG icons** drawn with `react-native-svg` (already installed) — not emoji, not icon fonts. Each icon should be:
- **Style**: Thin stroke (1.5-2pt), geometric, clinical/scientific feel. Think Apple SF Symbols or Phosphor Icons aesthetic.
- **Size**: 24x24pt
- **Color**: Teal (`C.teal` = `#15B6A0`) for good scores, amber (`C.caution` = `#E0A53D`) for fair, coral (`C.concern` = `#E37A66`) for concern.

Icon set to draw:

| Icon | SVG Concept |
|------|-------------|
| Hydration | Teardrop/droplet shape |
| Fine Lines | Three parallel wavy lines |
| Firmness | Upward-pointing triangle/diamond |
| Pores | Hexagonal grid (3 hexagons) |
| Oiliness | Half-filled circle |
| Redness | Concentric circles (target) |
| Evenness | 2x2 grid squares |
| Pigmentation | Sun/radial burst |
| Dark Spots | Cluster of 3 small filled circles |
| Dark Circles | Crescent moon |
| Eye Bags | Horizontal arc under a line |

### Scroll Structure (Top to Bottom)

```
+-------------------------------------------+
|  <  Skin Report          SCAN . ABC123    |  <- Header
+-------------------------------------------+
|                                           |
|       +----------------------+            |
|       |   +---- 74 ----+    |            |  <- Overall hero section
|       |   |   /100      |    |            |     (score ring + type + status)
|       |   +-------------+    |            |
|       |  Combination Skin    |            |
|       +----------------------+            |
|                                           |
+-------------------------------------------+
|  +------+                                 |
|  | img  |  Forehead & T-Zone    78/100    |  <- Zone card header
|  +------+                                 |
|  ~ Fine Lines         Good       76       |  <- Metric row + bar
|  @ Oiliness           Moderate   58       |
|  -----------------------------------------|
|  Rx Newgate Renewal Serum                 |  <- Product recommendation
+-------------------------------------------+
|  +------+                                 |
|  | img  |  Eye Area            72/100     |
|  +------+                                 |
|  ( Dark Circles       Fair       61       |
|  _ Eye Bags           Good       83       |
|  -----------------------------------------|
|  Rx Newgate Eye Concentrate               |
+-------------------------------------------+
|  +------+                                 |
|  | img  |  Cheeks & Tone       74/100     |
|  +------+                                 |
|  d Hydration          Fair       72       |
|  o Redness            Good       81       |
|  # Evenness           Fair       68       |
|  -----------------------------------------|
|  Rx Newgate Barrier Serum                 |
+-------------------------------------------+
|  ... Nose & Pores ...                     |
|  ... Jawline & Surface ...                |
+-------------------------------------------+
|  * Skin Strengths (3 bullets)             |
|  * Lifestyle Tips (3 bullets)             |
|  Disclaimer text                          |
|                                           |
|  +-------------------------------+        |
|  |      New Analysis ->          |        |  <- CTA
|  +-------------------------------+        |
+-------------------------------------------+
```

### Technical Requirements

- **File**: Create as `app/score.tsx` (or rewrite `app/report.tsx` in place)
- **Data**: Receives `IvyScanResponse` via `useLocalSearchParams` (existing pattern from `report.tsx`)
- **Fallback**: Falls back to `MOCK_SCAN_RESPONSE` if no payload param
- **Theme**: Use tokens from `src/theme.ts` — `C.bg`, `C.surface`, `C.teal`, `C.textPrimary`, etc.
- **Fonts**: Use `FONT.regular`, `FONT.semibold`, `FONT.bold`, `FONT.extra` from theme
- **Shadows**: Use `shadowCard` and `shadowSoft` from theme
- **Images**: Store generated zone images in `assets/zones/` and import them statically
- **Navigation**: Back chevron -> `router.replace('/')`, "New Analysis" -> `router.replace('/scan')`
- **Haptics**: `expo-haptics` for button press (keep existing pattern)
- **SVG**: Use `react-native-svg` for score ring and metric icons (already installed)
- **Scroll**: `ScrollView` with `showsVerticalScrollIndicator={false}`
- **Animations**: Subtle fade-in on mount (existing `Animated.timing` pattern)

### Files to Reference

| File | What to Use |
|------|-------------|
| `src/types/biometrics.ts` | `IvyScanResponse`, `IvyAnalysis`, `IvyMetric` types |
| `src/theme.ts` | `C`, `FONT`, `RADIUS`, `shadowCard`, `shadowSoft` tokens |
| `src/mocks/scanResponse.ts` | `MOCK_SCAN_RESPONSE` for development fallback |
| `app/report.tsx` | Existing `NEWGATE_PRODUCTS` keyword matching logic + `band()` score color function |
| `src/services/aiHealthPred.ts` | API contract reference |
