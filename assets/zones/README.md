# Zone Photography

The zone-based Skin Report (`app/score.tsx`) shows a close-up photo per facial
zone. Until you add photos here, each zone renders a premium teal-gradient
placeholder tile with the zone's icon.

## To add real photos

Drop 6 **square (1:1)** images into this folder with these exact names:

| File | Subject (tightly cropped close-up) |
|------|------------------------------------|
| `zone_overall.png`  | Full face, front-facing, soft studio light |
| `zone_forehead.png` | Forehead + temples + between brows |
| `zone_eyes.png`     | Eye / periorbital area, slight angle |
| `zone_cheeks.png`   | Cheek surface texture |
| `zone_nose.png`     | Nose bridge + nostril / pores |
| `zone_jawline.png`  | Jawline + chin edge |

**Style**: real model (not 3D/cartoon), healthy clean skin, no makeup
distractions, soft diffused lighting, neutral slightly-desaturated tones to suit
the `#F3F5F6` light theme.

Then open `src/zoneImages.ts` and uncomment the matching `require(...)` line for
each photo you added. Save — Metro reloads and the photos appear automatically.

> Recommended export size: 320×320px (displays at 80×80pt @ ~3–4x).
