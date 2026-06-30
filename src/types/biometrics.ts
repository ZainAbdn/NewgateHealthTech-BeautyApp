// src/types/biometrics.ts

export interface IvyMetric {
  score: number;      // 0-100
  label: string;      // e.g., "minimal", "fair", "good"
  note: string;       // Clinical note
}

export interface IvyAnalysis {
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

export interface IvyScanResponse {
  success: boolean;
  data?: {
    scanId: string;
    processingMs: number;
    analysis: IvyAnalysis;
  };
}

// Local TrueDepth Metrics (Processed on-device, never transmitted)
export interface LocalDepthMetrics {
  trueDepthFineLineMm: number;
  nasolabialFoldMm: number;
  underEyeVolumeLossCcm: number;
}
