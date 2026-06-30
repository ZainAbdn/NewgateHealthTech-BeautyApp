// src/metrics.ts — API-consistent metric config (maps to IvyAnalysis.metrics)

import { IvyAnalysis } from './types/biometrics';

export type MetricKey = keyof IvyAnalysis['metrics'];

export const METRIC_LABELS: Record<MetricKey, string> = {
  hydration: 'Hydration',
  firmness: 'Firmness',
  evenness: 'Evenness',
  fineLines: 'Fine Lines',
  poreVisibility: 'Pores',
  pigmentation: 'Pigmentation',
  redness: 'Redness',
  oiliness: 'Oiliness',
  darkSpots: 'Dark Spots',
  darkCircles: 'Dark Circles',
  eyeBags: 'Eye Bags',
};

// Core metrics shown first (Home chips, Score top-6).
export const CORE_METRICS: MetricKey[] = ['hydration', 'firmness', 'evenness', 'fineLines', 'poreVisibility', 'pigmentation'];

// Full display order.
export const METRIC_ORDER: MetricKey[] = [
  'hydration', 'firmness', 'evenness', 'fineLines', 'poreVisibility',
  'pigmentation', 'redness', 'oiliness', 'darkSpots', 'darkCircles', 'eyeBags',
];

// Detailed-analysis tab grouping.
export interface MetricCategory {
  key: string;
  title: string;
  primary: MetricKey;
  secondary: MetricKey[];
  zone: 'cheeks' | 'tzone' | 'forehead' | 'periorbital' | 'full';
}

export const CATEGORIES: MetricCategory[] = [
  { key: 'hydration-tone', title: 'Hydration & Tone', primary: 'hydration', secondary: ['evenness', 'redness'], zone: 'cheeks' },
  { key: 'lines-firmness', title: 'Lines & Firmness', primary: 'fineLines', secondary: ['firmness'], zone: 'forehead' },
  { key: 'pores-oil', title: 'Pores & Oil', primary: 'poreVisibility', secondary: ['oiliness'], zone: 'tzone' },
  { key: 'pigmentation', title: 'Pigmentation', primary: 'pigmentation', secondary: ['darkSpots'], zone: 'full' },
  { key: 'eye-area', title: 'Eye Area', primary: 'darkCircles', secondary: ['eyeBags'], zone: 'periorbital' },
];

// Focus-screen concern cards.
export const CONCERNS: { label: string; metrics: MetricKey[] }[] = [
  { label: 'Fine Lines & Firmness', metrics: ['fineLines', 'firmness'] },
  { label: 'Dark Spots & Pigmentation', metrics: ['darkSpots', 'pigmentation'] },
  { label: 'Pores & Oiliness', metrics: ['poreVisibility', 'oiliness'] },
  { label: 'Hydration & Evenness', metrics: ['hydration', 'evenness'] },
  { label: 'Dark Circles & Eye Bags', metrics: ['darkCircles', 'eyeBags'] },
  { label: 'Redness & Sensitivity', metrics: ['redness'] },
];

// Newgate product mapping (keyword → product) reused across routine / recommendations.
export const NEWGATE_PRODUCTS: { keyword: string; product: string; desc: string; slot: 'AM' | 'PM' | 'Weekly' }[] = [
  { keyword: 'sunscreen', product: 'Newgate Mineral Shield SPF 50', desc: 'Broad-spectrum UV defense', slot: 'AM' },
  { keyword: 'spf', product: 'Newgate Mineral Shield SPF 50', desc: 'Broad-spectrum UV defense', slot: 'AM' },
  { keyword: 'vitamin c', product: 'Newgate Bright Complex', desc: 'Antioxidant brightening serum', slot: 'AM' },
  { keyword: 'cleanse', product: 'Newgate Gentle Cleanser', desc: 'Non-stripping daily cleanser', slot: 'AM' },
  { keyword: 'niacinamide', product: 'Newgate Balance Serum', desc: 'Regulates sebum & pores', slot: 'AM' },
  { keyword: 'retinol', product: 'Newgate Renewal Serum', desc: 'Cell turnover & fine lines', slot: 'PM' },
  { keyword: 'eye', product: 'Newgate Eye Concentrate', desc: 'Targets periorbital concerns', slot: 'PM' },
  { keyword: 'hydrat', product: 'Newgate Barrier Serum', desc: 'Hyaluronic acid barrier repair', slot: 'PM' },
  { keyword: 'serum', product: 'Newgate Barrier Serum', desc: 'Barrier-reinforcing serum', slot: 'PM' },
  { keyword: 'moistur', product: 'Newgate Moisture Reserve', desc: 'Overnight moisture lock', slot: 'PM' },
  { keyword: 'exfoliat', product: 'Newgate AHA Refinement', desc: 'Weekly resurfacing treatment', slot: 'Weekly' },
  { keyword: 'mask', product: 'Newgate Recovery Mask', desc: 'Weekly intensive treatment', slot: 'Weekly' },
  { keyword: 'tone', product: 'Newgate Bright Complex', desc: 'Evens skin tone', slot: 'AM' },
];

export function newgateFor(rec: string) {
  const l = rec.toLowerCase();
  for (const p of NEWGATE_PRODUCTS) if (l.includes(p.keyword)) return p;
  return null;
}

// Ingredient badges extracted from recommendation text.
export const INGREDIENTS: { keyword: string; name: string }[] = [
  { keyword: 'hyaluronic', name: 'Hyaluronic Acid' },
  { keyword: 'vitamin c', name: 'Vitamin C' },
  { keyword: 'niacinamide', name: 'Niacinamide' },
  { keyword: 'retinol', name: 'Retinol' },
  { keyword: 'spf', name: 'SPF 50' },
  { keyword: 'sunscreen', name: 'SPF 50' },
  { keyword: 'peptide', name: 'Peptides' },
  { keyword: 'ceramide', name: 'Ceramides' },
];

export function extractIngredients(recs: string[]): string[] {
  const found = new Set<string>();
  for (const r of recs) {
    const l = r.toLowerCase();
    for (const ing of INGREDIENTS) if (l.includes(ing.keyword)) found.add(ing.name);
  }
  return Array.from(found).slice(0, 4);
}
