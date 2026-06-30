// src/services/history.ts — scan history persistence (AsyncStorage)
//
// Stores only the cosmetic IvyAnalysis + timestamp. No face imagery and no
// LocalDepthMetrics are ever persisted (privacy per CLAUDE.md).

import AsyncStorage from '@react-native-async-storage/async-storage';

import { IvyAnalysis } from '../types/biometrics';
import { ScanRecord } from '../types/history';

const KEY = 'newgate.scan.history';
const MAX_RECORDS = 50;

export async function getHistory(): Promise<ScanRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ScanRecord[];
    return Array.isArray(parsed) ? parsed.sort((a, b) => b.timestamp - a.timestamp) : [];
  } catch {
    return [];
  }
}

export async function saveScan(analysis: IvyAnalysis, timestamp = 0): Promise<ScanRecord> {
  const record: ScanRecord = {
    id: `sc_${timestamp || Math.floor(Math.random() * 1e9)}`,
    timestamp: timestamp || Date.now(),
    analysis,
  };
  try {
    const existing = await getHistory();
    const next = [record, ...existing].slice(0, MAX_RECORDS);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* non-fatal */
  }
  return record;
}

export async function getLatestScan(): Promise<ScanRecord | null> {
  const all = await getHistory();
  return all[0] ?? null;
}

export async function clearHistory(): Promise<void> {
  try { await AsyncStorage.removeItem(KEY); } catch { /* ignore */ }
}
