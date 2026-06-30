// src/types/history.ts — scan history record (no imagery stored, per privacy)

import { IvyAnalysis } from './biometrics';

export interface ScanRecord {
  id: string;
  timestamp: number;   // epoch ms
  analysis: IvyAnalysis;
}
