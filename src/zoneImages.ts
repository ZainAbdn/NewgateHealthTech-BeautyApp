// src/zoneImages.ts — drop-in zone photography map
//
// HOW TO ADD REAL PHOTOS (no code change to score.tsx needed):
//   1. Add 6 square (1:1) close-up photos to assets/zones/ with these exact names:
//        zone_overall.png  zone_forehead.png  zone_eyes.png
//        zone_cheeks.png   zone_nose.png      zone_jawline.png
//   2. Uncomment the matching require() line below.
//   3. Save — Metro reloads and the photos replace the placeholder tiles.
//
// Until a photo is present, the dashboard renders a premium teal-gradient
// placeholder tile with the zone's icon. (require() paths must resolve at bundle
// time, so missing files stay commented to avoid Metro errors.)

import { ImageSourcePropType } from 'react-native';

export type ZoneId = 'overall' | 'forehead' | 'eyes' | 'cheeks' | 'nose' | 'jawline';

export const ZONE_IMAGES: Record<ZoneId, ImageSourcePropType | null> = {
  overall:  null, // require('../assets/zones/zone_overall.png'),
  forehead: null, // require('../assets/zones/zone_forehead.png'),
  eyes:     null, // require('../assets/zones/zone_eyes.png'),
  cheeks:   null, // require('../assets/zones/zone_cheeks.png'),
  nose:     null, // require('../assets/zones/zone_nose.png'),
  jawline:  null, // require('../assets/zones/zone_jawline.png'),
};
