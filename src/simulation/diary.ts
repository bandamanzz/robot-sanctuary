import type { DiaryEntry, TimePhase } from '../types/simulation';
import { TIME_PHASE_LABELS } from '../world/weatherAndTime';

const MAX_DIARY_ENTRIES = 160;

export class ObservationDiary {
  public entries: DiaryEntry[] = [];
  private cooldowns = new Map<string, number>();
  private seq = 1;

  public tickCooldowns(dt: number): void {
    for (const [k, rem] of this.cooldowns.entries()) {
      const next = rem - dt;
      if (next <= 0) {
        this.cooldowns.delete(k);
      } else {
        this.cooldowns.set(k, next);
      }
    }
  }

  public record(
    day: number,
    phase: TimePhase,
    text: string,
    options?: { isLegendary?: boolean; speciesId?: string; dedupeKey?: string; cooldownSec?: number }
  ): DiaryEntry | null {
    const isLegendary = Boolean(options?.isLegendary);
    if (!isLegendary && options?.dedupeKey) {
      if (this.cooldowns.has(options.dedupeKey)) {
        return null;
      }
      this.cooldowns.set(options.dedupeKey, options.cooldownSec ?? 22);
    }

    const entry: DiaryEntry = {
      id: `d_${Date.now()}_${this.seq++}`,
      day,
      phaseLabel: TIME_PHASE_LABELS[phase],
      text,
      isLegendary,
      speciesId: options?.speciesId,
    };

    this.entries.unshift(entry);
    if (this.entries.length > MAX_DIARY_ENTRIES) {
      this.entries.length = MAX_DIARY_ENTRIES;
    }
    return entry;
  }

  public restore(saved: DiaryEntry[]): void {
    this.entries = Array.isArray(saved) ? saved.slice(0, MAX_DIARY_ENTRIES) : [];
  }
}
