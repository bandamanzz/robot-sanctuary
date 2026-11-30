import type { TimePhase, WeatherEvent } from '../types/simulation';

export const DAY_DURATION_SEC = 84; // 1 in-game day = 84s at 1x speed (~16.8s at 5x)

export const TIME_PHASE_LABELS: Record<TimePhase, string> = {
  dawn: '朝明け',
  day: '昼下がり',
  dusk: '夕暮れ',
  night: '静夜',
};

export const WEATHER_LABELS: Record<WeatherEvent, string> = {
  clear: '穏やかな晴天',
  rain: 'にわか雨',
  fog: '深い霧',
  meteor_shower: '流星群',
  magnetic_storm: '磁気嵐',
  high_water: '古代水門の増水',
  part_fall: '謎のパーツ落下',
};

export function getTimePhase(dayProgress: number): TimePhase {
  // 0.00 - 0.16: dawn (朝明け)
  // 0.16 - 0.62: day (昼)
  // 0.62 - 0.76: dusk (夕方)
  // 0.76 - 1.00: night (夜)
  if (dayProgress < 0.16) return 'dawn';
  if (dayProgress < 0.62) return 'day';
  if (dayProgress < 0.76) return 'dusk';
  return 'night';
}

export function getAmbientTint(dayProgress: number): { color: string; darkness: number } {
  // Smooth continuous interpolation so transitions never snap abruptly
  if (dayProgress < 0.16) {
    // Dawn: cool pre-dawn blue fading into warm morning rose-amber
    const t = dayProgress / 0.16;
    const alpha = 0.28 * (1 - t) + 0.06 * t;
    return { color: `rgba(28, 36, 54, ${alpha.toFixed(3)})`, darkness: 1 - t * 0.85 };
  }
  if (dayProgress < 0.62) {
    // Clear calm daylight (zero tint so slate & warm robots show purest contrast)
    return { color: 'rgba(0, 0, 0, 0)', darkness: 0 };
  }
  if (dayProgress < 0.76) {
    // Dusk: gentle twilight slate-amber
    const t = (dayProgress - 0.62) / 0.14;
    const alpha = 0.24 * t;
    return { color: `rgba(32, 26, 44, ${alpha.toFixed(3)})`, darkness: t * 0.65 };
  }
  // Night: serene deep slate-indigo (kept moderate so terrain stays legible while robot cores glow)
  const nightWave = Math.sin(((dayProgress - 0.76) / 0.24) * Math.PI);
  const alpha = 0.24 + 0.11 * nightWave;
  return { color: `rgba(9, 16, 28, ${alpha.toFixed(3)})`, darkness: 0.75 + 0.25 * nightWave };
}

export function rollNextWeather(
  currentPhase: TimePhase,
  rng: () => number
): { weather: WeatherEvent; durationSec: number; diaryNote: string } {
  const r = rng();
  if (currentPhase === 'night' && r < 0.28) {
    return {
      weather: 'meteor_shower',
      durationSec: 28 + rng() * 14,
      diaryNote: '夜空を幾筋もの流星が横切り、静かな水面に光の尾が映り込んでいる。',
    };
  }
  if (r < 0.44) {
    return {
      weather: 'rain',
      durationSec: 28 + rng() * 18,
      diaryNote: '石畳を濡らす静かなにわか雨が降り始めた。機体たちの熱がすっと和らいでいく。',
    };
  }
  if (r < 0.62) {
    return {
      weather: 'fog',
      durationSec: 26 + rng() * 16,
      diaryNote: '水路の奥から乳白色の深い霧が立ち込め、箱庭の輪郭が柔らかく霞んでいる。',
    };
  }
  if (r < 0.78) {
    return {
      weather: 'magnetic_storm',
      durationSec: 22 + rng() * 12,
      diaryNote: '微弱な磁気嵐が遺跡を通り抜け、すべての機体のアンテナが一斉に瞬き始めた。',
    };
  }
  if (r < 0.90) {
    return {
      weather: 'high_water',
      durationSec: 26 + rng() * 14,
      diaryNote: '地下水脈が満ちて古代水門から水があふれ、乾いていた水路にも一時的な流れが生まれた。',
    };
  }
  return {
    weather: 'part_fall',
    durationSec: 16 + rng() * 8,
    diaryNote: '遺跡の上空から乾いた音を立てて、古びた歯車や石材パーツがいくつか舞い落ちてきた。',
  };
}
