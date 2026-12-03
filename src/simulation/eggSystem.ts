import { SPECIES_MAP } from '../robots/registry';
import type {
  EggKind,
  FacilityInstance,
  FloatingEffect,
  MechanicalEgg,
  RobotInstance,
} from '../types/simulation';

export interface EggTypeMeta {
  kind: EggKind;
  name: string;
  subtitle: string;
  spriteIndex: number; // 0..3 -> frame = spriteIndex * 3 + stage
  baseSec: number;
  glowColor: string;
  hatchColor: string;
}

export const EGG_META: Record<EggKind, EggTypeMeta> = {
  egg_tiny: {
    kind: 'egg_tiny',
    name: '星屑の種繭',
    subtitle: '極小機の原核シード',
    spriteIndex: 0,
    baseSec: 26,
    glowColor: 'rgba(255, 224, 130, 0.74)',
    hatchColor: 'rgba(255, 226, 132, 0.92)',
  },
  egg_medium: {
    kind: 'egg_medium',
    name: '真鍮の歯車繭',
    subtitle: '中型機の精密機械繭',
    spriteIndex: 1,
    baseSec: 36,
    glowColor: 'rgba(255, 198, 108, 0.74)',
    hatchColor: 'rgba(255, 200, 102, 0.94)',
  },
  egg_water: {
    kind: 'egg_water',
    name: '水泡の真珠卵',
    subtitle: '水棲機の硝子真珠殻',
    spriteIndex: 2,
    baseSec: 30,
    glowColor: 'rgba(130, 236, 252, 0.78)',
    hatchColor: 'rgba(136, 238, 255, 0.94)',
  },
  egg_large: {
    kind: 'egg_large',
    name: '古代の巨核',
    subtitle: '大型の主を宿す石金核',
    spriteIndex: 3,
    baseSec: 46,
    glowColor: 'rgba(255, 214, 118, 0.86)',
    hatchColor: 'rgba(255, 216, 118, 0.96)',
  },
};

export function getEggKindForSpecies(speciesId: string): EggKind {
  const sp = SPECIES_MAP.get(speciesId);
  if (!sp) return 'egg_tiny';
  if (sp.habitat === 'water') return 'egg_water';
  if (sp.tier === 'large') return 'egg_large';
  if (sp.tier === 'medium') return 'egg_medium';
  return 'egg_tiny';
}

export function getEggStage(progress: number): 0 | 1 | 2 {
  if (progress >= 0.72) return 2;
  if (progress >= 0.35) return 1;
  return 0;
}

export function getEggStageLabel(progress: number): string {
  const st = getEggStage(progress);
  if (st === 0) return '休眠の殻 — 微弱な鼓動が芽生えたばかり';
  if (st === 1) return '温熱の胎動 — 内側の炉心がほのかに灯っている';
  return '羽化寸前 — 殻に光の亀裂が走り、小さく揺れている！';
}

const ORIGIN_STORIES: Record<EggKind, string[]> = {
  egg_tiny: [
    '石畳の隙間に落ちた星屑の欠片が、古代コアの鼓動を受けて小さな種繭を結んだ。',
    '風の運んだ微細な金属粉と朝露が寄り添い、ほのかな熱を宿す種繭になった。',
    '誰かが落とした小さなネジが苔の上で陽を浴び、命の種へと姿を変えた。',
  ],
  egg_medium: [
    '散らばった古代歯車どうしが磁力で引き合い、真鍮の繭の中で新しい回路を紡いでいる。',
    '工房と遺跡の共鳴波に包まれ、精巧な真鍮の歯車繭が静かに組み上がった。',
    '豊かなエネルギーを蓄えた機械生命の残滓が、次の世代を託す繭を織り上げた。',
  ],
  egg_water: [
    '澄んだ水路の底で揺らめく泡が真珠の殻に包まれ、水面へふわりと浮かび上がった。',
    '水鏡に映る空の光を吸い込んだ雫が、透明な硝子卵となって静かに脈打っている。',
    '水門をくぐる清らかな流れの中で、小さな水棲の核が真珠殻をまとった。',
  ],
  egg_large: [
    '遺跡の深層からせり上がった古代の巨核が、箱庭の豊かな循環に応えて目を覚まそうとしている。',
    '数多のロボットたちの足音と光が共鳴し、荘厳な石金の殻に大きな命が宿った。',
    '古の設計図が大地から蘇り、箱庭の新たな主となる巨核が静かに熱を帯びている。',
  ],
};

export function pickNaturalOriginStory(kind: EggKind, rng: () => number): string {
  const pool = ORIGIN_STORIES[kind];
  return pool[Math.floor(rng() * pool.length)] ?? pool[0];
}

export interface EggUpdateCallbacks {
  dt: number;
  day: number;
  robots: RobotInstance[];
  facilities: FacilityInstance[];
  emitEffect: (fx: Omit<FloatingEffect, 'age'>) => void;
  onHatch: (egg: MechanicalEgg) => void;
  rng: () => number;
}

export function updateMechanicalEggs(eggs: MechanicalEgg[], cb: EggUpdateCallbacks): void {
  const { dt, robots, facilities, emitEffect, onHatch, rng } = cb;

  for (let i = eggs.length - 1; i >= 0; i--) {
    const egg = eggs[i];
    const meta = EGG_META[egg.kind];
    let speedMult = 1.0;

    // Warmed by nearby nurturing facilities (Solar Pylon, Tinker Workshop, Moss Nursery)
    for (const fac of facilities) {
      if (
        (fac.kind === 'solar_pylon' || fac.kind === 'tinker_workshop' || fac.kind === 'moss_nursery') &&
        Math.hypot(fac.x - egg.x, fac.y - egg.y) < 105
      ) {
        speedMult += 0.45;
        break;
      }
    }

    // Gently warmed by nearby calm robots inspecting or cuddling beside the egg
    let warmedByBot = false;
    for (const bot of robots) {
      if (bot.carrierId !== null || bot.sleepTimer > 0) continue;
      if (typeof bot.memory.huntTargetId === 'string' || typeof bot.memory.fleeFromId === 'string') continue;
      const d = Math.hypot(bot.x - egg.x, bot.y - egg.y);
      if (d < 44) {
        warmedByBot = true;
        const cdKey = `eggNurture_${egg.id}`;
        const prev = typeof bot.memory[cdKey] === 'number' ? (bot.memory[cdKey] as number) : 0;
        if (prev <= 0) {
          bot.memory[cdKey] = 18;
          egg.nurturedCount += 1;
          egg.progress = Math.min(0.99, egg.progress + 0.045);
          bot.emote = 'heart';
          bot.emoteTimer = 1.1;
          emitEffect({
            x: egg.x,
            y: egg.y - 6,
            kind: 'pulse_gold',
            maxAge: 0.7,
            radius: 16,
            color: meta.glowColor,
          });
        } else {
          bot.memory[cdKey] = prev - dt;
        }
        break;
      }
    }
    if (warmedByBot) {
      speedMult += 0.35;
    }

    const prevStage = getEggStage(egg.progress);
    egg.progress += (dt * speedMult) / Math.max(12, egg.incubationSec);
    const nextStage = getEggStage(egg.progress);

    // Stage transition subtle glow cue
    if (nextStage > prevStage) {
      emitEffect({
        x: egg.x,
        y: egg.y - 5,
        kind: egg.kind === 'egg_water' ? 'pulse_cyan' : 'pulse_gold',
        maxAge: 0.9,
        radius: nextStage === 2 ? 24 : 18,
        color: meta.glowColor,
      });
    }

    // Wobble phase & pre-hatch spark crackles
    if (nextStage === 2) {
      egg.wobblePhase += dt * 11.5;
      if (rng() < dt * 1.4) {
        emitEffect({
          x: egg.x + (rng() - 0.5) * 12,
          y: egg.y - 6 + (rng() - 0.5) * 8,
          kind: 'spark',
          maxAge: 0.45,
          radius: 7,
          color: meta.hatchColor,
        });
      }
    } else if (nextStage === 1) {
      egg.wobblePhase += dt * 3.0;
    }

    if (egg.progress >= 1.0) {
      eggs.splice(i, 1);
      onHatch(egg);
    }
  }
}
