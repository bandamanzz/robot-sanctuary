import { SPECIES_MAP } from '../robots/registry';
import { moveToward, stepAnim } from '../robots/helpers';
import type {
  FacilityInstance,
  FloatingEffect,
  HabitatType,
  MechanicalEgg,
  RobotInstance,
  SimulationContext,
  WorldObjectKind,
} from '../types/simulation';
import { getEggKindForSpecies } from './eggSystem';

export interface PredatorProfile {
  speciesId: string;
  isApex: boolean;
  energyThreshold: number;
  huntRange: number;
  speedMult: number;
  captureDist: number;
  preySpecies: string[];
  dropKind: WorldObjectKind;
  huntStatus: string;
  captureVerb: string;
  roleBadge: string;
}

export const PREDATOR_PROFILES: Record<string, PredatorProfile> = {
  m09_stone_carver: {
    speciesId: 'm09_stone_carver',
    isApex: false,
    energyThreshold: 80,
    huntRange: 175,
    speedMult: 1.32,
    captureDist: 16,
    preySpecies: ['t01_march_ant', 't04_crumb_sweeper', 't05_spring_flea', 't06_pill_roller', 't08_spark_mite', 't11_prism_snail'],
    dropKind: 'ancient_part_stone',
    huntStatus: '石材コアを回収すべく小型機を追跡中！',
    captureVerb: '捕獲して硬質な古代石材へ分解した',
    roleBadge: '捕食機（小型機を狩る）',
  },
  m12_crystal_miner: {
    speciesId: 'm12_crystal_miner',
    isApex: false,
    energyThreshold: 80,
    huntRange: 180,
    speedMult: 1.32,
    captureDist: 16,
    preySpecies: ['t01_march_ant', 't03_lumen_firefly', 't08_spark_mite', 't11_prism_snail', 't13_magnet_twins'],
    dropKind: 'ancient_part_gear',
    huntStatus: '希少金属を求めて小型機を掘削追跡中！',
    captureVerb: '捕獲して精緻な歯車パーツを取り出した',
    roleBadge: '捕食機（金属小型機を狩る）',
  },
  m13_vine_trimmer: {
    speciesId: 'm13_vine_trimmer',
    isApex: false,
    energyThreshold: 80,
    huntRange: 180,
    speedMult: 1.34,
    captureDist: 16,
    preySpecies: ['t05_spring_flea', 't06_pill_roller', 't07_spore_puff', 't10_echo_cricket', 't12_leaf_glider'],
    dropKind: 'ancient_part_gear',
    huntStatus: 'ハサミを鳴らして小型機を追跡中！',
    captureVerb: '素早く捕らえて部品を回収した',
    roleBadge: '捕食機（跳躍・苔系小型機を狩る）',
  },
  m17_alchemy_pot: {
    speciesId: 'm17_alchemy_pot',
    isApex: false,
    energyThreshold: 84,
    huntRange: 190,
    speedMult: 1.34,
    captureDist: 17,
    preySpecies: ['t01_march_ant', 't04_crumb_sweeper', 't07_spore_puff', 't08_spark_mite', 't10_echo_cricket', 't11_prism_snail'],
    dropKind: 'energy_crystal',
    huntStatus: '炉心の精錬素材を求めて小型機を追跡中！',
    captureVerb: '捕獲して精錬炉で取り込み、輝くエネルギー結晶を精製した',
    roleBadge: '精錬捕食機（小型機を結晶化）',
  },
  g05_reef_whale: {
    speciesId: 'g05_reef_whale',
    isApex: true,
    energyThreshold: 100,
    huntRange: 230,
    speedMult: 1.55,
    captureDist: 23,
    preySpecies: ['t02_strider_skater', 't09_dew_tadpole', 'm04_canal_wheel', 'm07_water_pitcher'],
    dropKind: 'energy_crystal',
    huntStatus: '水底から浮上し水辺の機体を捕食追跡中！',
    captureVerb: '大きな顎で飲み込み、澄んだエネルギー結晶を吐き出した',
    roleBadge: '水棲頂点捕食者',
  },
  g06_forge_foundry: {
    speciesId: 'g06_forge_foundry',
    isApex: true,
    energyThreshold: 100,
    huntRange: 210,
    speedMult: 1.5,
    captureDist: 23,
    preySpecies: ['t01_march_ant', 't04_crumb_sweeper', 't08_spark_mite', 'm01_moss_roller', 'm02_cairn_builder', 'm05_mend_wrench'],
    dropKind: 'ancient_part_gear',
    huntStatus: '鍛造炉の燃料を求めて機体を捕獲追跡中！',
    captureVerb: '炉心へ回収して新たな古代歯車を鍛え上げた',
    roleBadge: '陸上頂点捕食者',
  },
  g10_reef_manta: {
    speciesId: 'g10_reef_manta',
    isApex: true,
    energyThreshold: 100,
    huntRange: 240,
    speedMult: 1.42,
    captureDist: 22,
    preySpecies: ['t02_strider_skater', 't03_lumen_firefly', 't09_dew_tadpole', 't12_leaf_glider', 'm04_canal_wheel'],
    dropKind: 'energy_crystal',
    huntStatus: '大翼を翻して小機体を急降下追跡中！',
    captureVerb: '滑空捕獲してエネルギーを取り込み、結晶を落とした',
    roleBadge: '空水頂点捕食者',
  },
};

export function getEcologicalRoleLabel(speciesId: string): string {
  const pred = PREDATOR_PROFILES[speciesId];
  if (pred) return pred.roleBadge;
  if (speciesId === 't06_pill_roller') return '装甲防御種（丸まって捕食者を弾く）';
  if (speciesId === 'g11_labyrinth_sphinx' || speciesId === 'l03_primordial_warden') {
    return '聖域守護者（周囲の小型機を捕食から守る）';
  }
  const sp = SPECIES_MAP.get(speciesId);
  if (!sp) return '自律機械生命';
  if (sp.tier === 'tiny') return '被食種（危険を察知すると高速逃走）';
  if (sp.tier === 'legendary') return '真の希少種（食物連鎖を超越）';
  if (sp.tier === 'phenomenon') return '気象現象種';
  return '中立・共生種';
}

export function isInSanctuarySafeZone(
  x: number,
  y: number,
  robots: RobotInstance[],
  facilities: FacilityInstance[]
): boolean {
  for (const fac of facilities) {
    if (fac.kind === 'tinker_workshop' && Math.hypot(fac.x - x, fac.y - y) < 62) {
      return true;
    }
  }
  for (const r of robots) {
    if (
      (r.speciesId === 'l03_primordial_warden' || r.speciesId === 'g11_labyrinth_sphinx') &&
      Math.hypot(r.x - x, r.y - y) < 82
    ) {
      return true;
    }
  }
  return false;
}

export interface PredationCallbacks {
  ctx: SimulationContext;
  robots: RobotInstance[];
  facilities: FacilityInstance[];
  trackedRobotId: string | null;
  speciesCounts: Map<string, number>;
  onCapture: (
    predator: RobotInstance,
    prey: RobotInstance,
    profile: PredatorProfile
  ) => void;
  spawnEgg: (speciesId: string, x: number, y: number, originText: string) => MechanicalEgg | null;
}

/**
 * Handles predator-prey interception BEFORE species updateBehavior runs.
 * Returns true if the robot's turn was consumed by active hunting or fleeing.
 */
export function processPredationForRobot(bot: RobotInstance, cb: PredationCallbacks): boolean {
  const { ctx, robots, facilities, trackedRobotId, speciesCounts, onCapture, spawnEgg } = cb;
  const sp = SPECIES_MAP.get(bot.speciesId);
  if (!sp || bot.carrierId !== null || bot.sleepTimer > 0) return false;

  // Decrement hunt cooldown
  const cd = typeof bot.memory.huntCooldown === 'number' ? bot.memory.huntCooldown : 0;
  if (cd > 0) {
    bot.memory.huntCooldown = Math.max(0, cd - ctx.dt);
  }

  // 1. Check if this bot is actively fleeing a predator!
  const fleeFromId = typeof bot.memory.fleeFromId === 'string' ? bot.memory.fleeFromId : null;
  if (fleeFromId) {
    const threat = robots.find((r) => r.id === fleeFromId);
    const fleeTimer = typeof bot.memory.fleeTimer === 'number' ? bot.memory.fleeTimer : 0;
    if (!threat || fleeTimer <= 0 || Math.hypot(threat.x - bot.x, threat.y - bot.y) > 135) {
      delete bot.memory.fleeFromId;
      delete bot.memory.fleeTimer;
    } else {
      bot.memory.fleeTimer = fleeTimer - ctx.dt;
      const dx = bot.x - threat.x;
      const dy = bot.y - threat.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      // Flee toward safe direction (or nearest workshop if close)
      const escapeX = Math.max(24, Math.min(ctx.worldWidth - 24, bot.x + (dx / len) * 68));
      const escapeY = Math.max(24, Math.min(ctx.worldHeight - 24, bot.y + (dy / len) * 68));
      bot.statusText = '捕食者を察知して必死に逃走中！';
      bot.emote = 'curious';
      bot.emoteTimer = 0.45;
      moveToward(bot, escapeX, escapeY, sp.baseSpeed * 1.42, sp.habitat, ctx, 4);
      stepAnim(bot, ctx.dt, 9.5);
      return true;
    }
  }

  // 2. Check if this bot is a predator
  const profile = PREDATOR_PROFILES[bot.speciesId];
  if (!profile) return false;

  // Initialize staggered initial cooldown so hunts don't all start on frame 1
  if (typeof bot.memory.huntCooldown !== 'number') {
    bot.memory.huntCooldown = 8 + ctx.rng() * 16;
    return false;
  }

  const currentTargetId = typeof bot.memory.huntTargetId === 'string' ? bot.memory.huntTargetId : null;
  let prey: RobotInstance | null = currentTargetId ? robots.find((r) => r.id === currentTargetId) ?? null : null;

  // Validate existing prey
  if (prey) {
    const huntTimer = (typeof bot.memory.huntTimer === 'number' ? bot.memory.huntTimer : 0) - ctx.dt;
    bot.memory.huntTimer = huntTimer;
    const distToPrey = Math.hypot(prey.x - bot.x, prey.y - bot.y);
    const preyCount = speciesCounts.get(prey.speciesId) ?? 0;
    const inSafe = isInSanctuarySafeZone(prey.x, prey.y, robots, facilities);
    if (
      huntTimer <= 0 ||
      prey.id === trackedRobotId ||
      prey.carrierId !== null ||
      preyCount <= 2 ||
      inSafe ||
      distToPrey > profile.huntRange * 1.45
    ) {
      delete bot.memory.huntTargetId;
      delete bot.memory.huntTimer;
      bot.memory.huntCooldown = 16 + ctx.rng() * 10;
      if (inSafe) {
        bot.statusText = '聖域の守護に阻まれて追跡を断念';
      }
      prey = null;
    }
  }

  // Acquire a new prey target if off cooldown and motivated
  if (!prey && (bot.memory.huntCooldown as number) <= 0) {
    const hungryEnough = profile.isApex || bot.energy < profile.energyThreshold;
    if (hungryEnough && ctx.rng() < ctx.dt * 0.55) {
      let bestPrey: RobotInstance | null = null;
      let bestDist = profile.huntRange;
      for (const cand of robots) {
        if (cand.id === bot.id || cand.id === trackedRobotId || cand.carrierId !== null) continue;
        if (!profile.preySpecies.includes(cand.speciesId)) continue;
        if ((speciesCounts.get(cand.speciesId) ?? 0) <= 2) continue;
        const d = Math.hypot(cand.x - bot.x, cand.y - bot.y);
        if (d >= bestDist) continue;
        if (isInSanctuarySafeZone(cand.x, cand.y, robots, facilities)) continue;
        // Habitat compatibility check: water predators can only hunt targets near/in water
        if (sp.habitat === 'water') {
          const tile = ctx.getTileAtPixel(cand.x, cand.y);
          if (tile !== 'canal_water' && tile !== 'basin_water' && tile !== 'sluice_open') {
            continue;
          }
        }
        bestDist = d;
        bestPrey = cand;
      }

      if (bestPrey) {
        prey = bestPrey;
        bot.memory.huntTargetId = prey.id;
        bot.memory.huntTimer = 11.5;
        bot.emote = 'spark';
        bot.emoteTimer = 0.8;
      } else {
        // Brief retry backoff so we don't scan continuously
        bot.memory.huntCooldown = 6;
      }
    }
  }

  if (!prey) return false;

  // Alert prey if predator closes within 74px
  const dNow = Math.hypot(prey.x - bot.x, prey.y - bot.y);
  if (dNow < 76) {
    prey.memory.fleeFromId = bot.id;
    prey.memory.fleeTimer = 2.6;
  }

  // Special armored defense: t06_pill_roller curls up to deflect predators!
  if (prey.speciesId === 't06_pill_roller' && dNow < profile.captureDist + 10) {
    prey.animFrame = 2;
    prey.statusText = '硬い球体へ丸まって捕食者を弾き返した！';
    prey.emote = 'spark';
    prey.emoteTimer = 1.2;
    delete prey.memory.fleeFromId;
    delete bot.memory.huntTargetId;
    bot.memory.huntCooldown = 26;
    bot.statusText = '丸まりダンゴ機の硬い装甲に弾かれた';
    ctx.emitEffect({
      x: prey.x,
      y: prey.y - 4,
      kind: 'spark',
      maxAge: 0.65,
      radius: 16,
      color: 'rgba(255, 224, 130, 0.9)',
    });
    ctx.logDiary(
      `${sp.name}（${bot.uid}）が丸まりダンゴ機を狙ったが、硬い球体装甲に弾き返されてしまった。`,
      { dedupeKey: 'pill_roller_deflect' }
    );
    return true;
  }

  // Chase movement!
  bot.statusText = profile.huntStatus;
  const chaseSpeed = sp.baseSpeed * profile.speedMult;
  const arrived = moveToward(bot, prey.x, prey.y, chaseSpeed, sp.habitat as HabitatType, ctx, profile.captureDist * 0.7);
  if (bot.memory.unreachable === true) {
    delete bot.memory.huntTargetId;
    bot.memory.huntCooldown = 14;
    return false;
  }
  stepAnim(bot, ctx.dt, profile.isApex ? 4.8 : 7.2);

  if (arrived || Math.hypot(prey.x - bot.x, prey.y - bot.y) <= profile.captureDist) {
    // Successful capture!
    delete bot.memory.huntTargetId;
    delete bot.memory.huntTimer;
    bot.memory.huntCooldown = 36 + ctx.rng() * 22;
    bot.energy = 100;
    bot.ageDays = Math.max(0, bot.ageDays - 2.0);
    bot.animFrame = 2;
    bot.emote = 'spark';
    bot.emoteTimer = 1.1;

    onCapture(bot, prey, profile);

    // Ecological reproduction link: satiated predator frequently lays a Mechanical Egg!
    if (ctx.rng() < 0.68) {
      const preySp = SPECIES_MAP.get(prey.speciesId);
      const eggSpeciesId = ctx.rng() < 0.55 ? bot.speciesId : prey.speciesId;
      const eggKind = getEggKindForSpecies(eggSpeciesId);
      const origin =
        eggSpeciesId === bot.speciesId
          ? `${sp.name}（${bot.uid}）が捕食で得た豊かなエネルギーを結晶化し、次の世代の${eggKind === 'egg_large' ? '巨核' : '機械繭'}を産み落とした。`
          : `${preySp?.name ?? '小型機'}の残したコア断片が周囲のエネルギーと結びつき、新たな命の繭へと生まれ変わった。`;
      spawnEgg(eggSpeciesId, bot.x + (ctx.rng() - 0.5) * 20, bot.y + (ctx.rng() - 0.5) * 20, origin);
    }
    return true;
  }

  return true;
}

export function createPredationEffect(x: number, y: number): Omit<FloatingEffect, 'age'> {
  return {
    x,
    y,
    kind: 'predation_burst',
    maxAge: 0.95,
    radius: 30,
    color: 'rgba(255, 118, 86, 0.92)',
  };
}
