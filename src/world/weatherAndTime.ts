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
  aurora_night: '極光オーロラ',
  pollen_wind: '胞子と花びらの風',
  solar_halo: '日輪の光環',
  ancient_resonance: '古代コアの大共鳴',
  crystal_bloom: '結晶脈の開花',
};

export interface WeatherEventMeta {
  tag: string;
  subtitle: string;
  accent: string;
}

export const WEATHER_EVENT_META: Record<WeatherEvent, WeatherEventMeta> = {
  clear: {
    tag: '平常気象',
    subtitle: '澄んだ空の下で機械生命体たちが穏やかに活動している',
    accent: '#98a7b6',
  },
  rain: {
    tag: '気象現象',
    subtitle: '石畳と水路に雨粒が跳ね、機体の熱が冷まされて苔が潤う',
    accent: '#6ec4e8',
  },
  fog: {
    tag: '気象現象',
    subtitle: '水路から濃い白霧が流れ込み、霧に紛れて希少な浮遊種が近づく',
    accent: '#b7cddc',
  },
  meteor_shower: {
    tag: '天体現象',
    subtitle: '夜空を貫く流星群が降り注ぎ、星屑の波紋が箱庭を照らす',
    accent: '#ffe07a',
  },
  magnetic_storm: {
    tag: '放電異常',
    subtitle: '稲光と磁気放電が遺跡に落ち、全機体のアンテナが火花を上げて共鳴する',
    accent: '#9be7ff',
  },
  high_water: {
    tag: '水門現象',
    subtitle: '地下導管から水門へ勢いよく水が噴き出し、乾いた水路が一気に満ちる',
    accent: '#4db8d8',
  },
  part_fall: {
    tag: '飛来現象',
    subtitle: '上空から古代の歯車や石材パーツが次々と石畳へ落下してくる',
    accent: '#f0b254',
  },
  aurora_night: {
    tag: '天体現象',
    subtitle: '翡翠色と薔薇色のオーロラが揺らめき、全機体のエネルギーが穏やかに満ちる',
    accent: '#76e8c8',
  },
  pollen_wind: {
    tag: '生態現象',
    subtitle: '温かな風に乗って光る胞子と花びらが舞い、新たな発光草が芽吹く',
    accent: '#ffb2c0',
  },
  solar_halo: {
    tag: '天体現象',
    subtitle: '幾筋もの陽光と光の輪が降り注ぎ、充電速度上昇とともに結晶が凝縮する',
    accent: '#ffd36b',
  },
  ancient_resonance: {
    tag: '遺跡共鳴',
    subtitle: '中央の古代コアから光の柱と大波動が放たれ、箱庭全体が強く脈動する',
    accent: '#7be8ff',
  },
  crystal_bloom: {
    tag: '地脈現象',
    subtitle: '石畳の地脈が震えて裂け目から光が噴き上がり、エネルギー結晶が開花する',
    accent: '#8cf4ff',
  },
};

export function getTimePhase(dayProgress: number): TimePhase {
  if (dayProgress < 0.16) return 'dawn';
  if (dayProgress < 0.62) return 'day';
  if (dayProgress < 0.76) return 'dusk';
  return 'night';
}

export function getAmbientTint(dayProgress: number): { color: string; darkness: number } {
  if (dayProgress < 0.16) {
    const t = dayProgress / 0.16;
    const alpha = 0.28 * (1 - t) + 0.06 * t;
    return { color: `rgba(28, 36, 54, ${alpha.toFixed(3)})`, darkness: 1 - t * 0.85 };
  }
  if (dayProgress < 0.62) {
    return { color: 'rgba(0, 0, 0, 0)', darkness: 0 };
  }
  if (dayProgress < 0.76) {
    const t = (dayProgress - 0.62) / 0.14;
    const alpha = 0.24 * t;
    return { color: `rgba(32, 26, 44, ${alpha.toFixed(3)})`, darkness: t * 0.65 };
  }
  const nightWave = Math.sin(((dayProgress - 0.76) / 0.24) * Math.PI);
  const alpha = 0.24 + 0.11 * nightWave;
  return { color: `rgba(9, 16, 28, ${alpha.toFixed(3)})`, darkness: 0.75 + 0.25 * nightWave };
}

export function rollNextWeather(
  currentPhase: TimePhase,
  rng: () => number
): { weather: WeatherEvent; durationSec: number; diaryNote: string } {
  const r = rng();

  // Night / Dawn celestial events
  if ((currentPhase === 'night' || currentPhase === 'dusk') && r < 0.18) {
    return {
      weather: 'meteor_shower',
      durationSec: 28 + rng() * 14,
      diaryNote: '夜空を幾筋もの流星が横切り、静かな水面に光の尾が映り込んでいる。',
    };
  }
  if ((currentPhase === 'night' || currentPhase === 'dawn') && r >= 0.18 && r < 0.34) {
    return {
      weather: 'aurora_night',
      durationSec: 30 + rng() * 14,
      diaryNote: '天頂に翡翠色と薔薇色の極光オーロラがゆらめき、箱庭を幻想的な帳が包んでいる。',
    };
  }

  // Daytime solar halo
  if (currentPhase === 'day' && r < 0.16) {
    return {
      weather: 'solar_halo',
      durationSec: 26 + rng() * 12,
      diaryNote: '空高くに眩い日輪の光環が現れ、石畳の広場に温かな金色の陽光が降り注いでいる。',
    };
  }

  // General rich environmental events
  const g = rng();
  if (g < 0.18) {
    return {
      weather: 'rain',
      durationSec: 28 + rng() * 16,
      diaryNote: '石畳を濡らす静かなにわか雨が降り始めた。機体たちの熱がすっと和らいでいく。',
    };
  }
  if (g < 0.32) {
    return {
      weather: 'pollen_wind',
      durationSec: 26 + rng() * 14,
      diaryNote: 'どこからか暖かな春風のような気流が吹き込み、淡く光る胞子と花びらが箱庭を舞い始めた。',
    };
  }
  if (g < 0.45) {
    return {
      weather: 'fog',
      durationSec: 26 + rng() * 14,
      diaryNote: '水路の奥から乳白色の深い霧が立ち込め、箱庭の輪郭が柔らかく霞んでいる。',
    };
  }
  if (g < 0.58) {
    return {
      weather: 'magnetic_storm',
      durationSec: 24 + rng() * 12,
      diaryNote: '微弱な磁気嵐が遺跡を通り抜け、すべての機体のアンテナが一斉に瞬き始めた。',
    };
  }
  if (g < 0.70) {
    return {
      weather: 'ancient_resonance',
      durationSec: 24 + rng() * 10,
      diaryNote: '中央の古代コアが深く澄んだ音色で共鳴を始め、同心円状のエネルギー波が回廊へ広がっていく。',
    };
  }
  if (g < 0.82) {
    return {
      weather: 'crystal_bloom',
      durationSec: 22 + rng() * 10,
      diaryNote: '遺跡の地脈が活性化し、石畳の隙間からいくつもの透き通ったエネルギー結晶が芽吹くように隆起した！',
    };
  }
  if (g < 0.92) {
    return {
      weather: 'high_water',
      durationSec: 26 + rng() * 12,
      diaryNote: '地下水脈が満ちて古代水門から水があふれ、乾いていた水路にも一時的な流れが生まれた。',
    };
  }
  return {
    weather: 'part_fall',
    durationSec: 18 + rng() * 8,
    diaryNote: '遺跡の上空から乾いた音を立てて、古びた歯車や石材パーツがいくつか舞い落ちてきた。',
  };
}
