import type { SavedSanctuaryState } from '../types/simulation';

const STORAGE_KEY = 'antigravity_ruin_robot_sanctuary_v1';

export function saveSanctuaryState(state: SavedSanctuaryState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSanctuaryState(): SavedSanctuaryState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSanctuaryState;
    if (!parsed || (parsed.version !== 1 && parsed.version !== 2) || !Array.isArray(parsed.robots)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearSanctuaryState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
