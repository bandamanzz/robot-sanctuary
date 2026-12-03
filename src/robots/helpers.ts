import type { FacilityKind, HabitatType, RobotInstance, SimulationContext, WorldObject } from '../types/simulation';
import { CORE_X, CORE_Y } from '../world/sanctuaryMap';

export function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export function stepAnim(bot: RobotInstance, dt: number, fps: number, frames: [number, number] = [0, 1]): void {
  bot.animTimer += dt * fps;
  const idx = Math.floor(bot.animTimer) % 2;
  bot.animFrame = idx === 0 ? frames[0] : frames[1];
}

export function isPontoonBridgeAt(x: number, y: number, ctx: SimulationContext): boolean {
  for (const b of ctx.robots) {
    if (b.speciesId === 'm10_bridge_pontoon' && b.memory.ferrying === true) {
      if (Math.hypot(b.x - x, b.y - y) <= 18) {
        return true;
      }
    }
  }
  return false;
}

export function canTraverse(x: number, y: number, habitat: HabitatType, ctx: SimulationContext): boolean {
  if (ctx.isWalkableFor(x, y, habitat)) return true;
  if (habitat === 'land' && isPontoonBridgeAt(x, y, ctx)) return true;
  return false;
}

export function updateFacingSmooth(bot: RobotInstance, ux: number, dt: number): void {
  const cd = typeof bot.memory.facingCd === 'number' ? bot.memory.facingCd : 0;
  const nextCd = Math.max(0, cd - dt);
  bot.memory.facingCd = nextCd;

  if (Math.abs(ux) > 0.28) {
    const desired: -1 | 1 = ux >= 0 ? 1 : -1;
    if (desired !== bot.facing && nextCd <= 0) {
      bot.facing = desired;
      const isHeavy = bot.speciesId.startsWith('g') || bot.speciesId.startsWith('l');
      bot.memory.facingCd = isHeavy ? 0.72 : 0.48;
    }
  }
}

export function isTargetIgnored(bot: RobotInstance, targetId: string): boolean {
  return bot.memory.ignoredId === targetId && (typeof bot.memory.ignoredTimer === 'number' ? bot.memory.ignoredTimer : 0) > 0;
}

export function ignoreTargetTemporarily(bot: RobotInstance, targetId: string, duration = 12): void {
  bot.memory.ignoredId = targetId;
  bot.memory.ignoredTimer = duration;
}

export function moveToward(
  bot: RobotInstance,
  tx: number,
  ty: number,
  speed: number,
  habitat: HabitatType,
  ctx: SimulationContext,
  arriveRadius = 6
): boolean {
  const totalDx = tx - bot.x;
  const totalDy = ty - bot.y;
  const totalDist = Math.hypot(totalDx, totalDy);
  if (totalDist <= arriveRadius) {
    bot.vx = 0;
    bot.vy = 0;
    bot.memory.unreachable = false;
    return true;
  }

  // Query cached BFS bridge-aware path waypoint when needed
  let wpX = tx;
  let wpY = ty;
  if (habitat !== 'hover') {
    const prevGoalX = typeof bot.memory.goalX === 'number' ? bot.memory.goalX : -999;
    const prevGoalY = typeof bot.memory.goalY === 'number' ? bot.memory.goalY : -999;
    let wpTimer = (typeof bot.memory.wpTimer === 'number' ? bot.memory.wpTimer : 0) - ctx.dt;
    const cachedWpX = typeof bot.memory.wpX === 'number' ? bot.memory.wpX : tx;
    const cachedWpY = typeof bot.memory.wpY === 'number' ? bot.memory.wpY : ty;
    const reachedWp = Math.hypot(cachedWpX - bot.x, cachedWpY - bot.y) < 9;

    if (wpTimer <= 0 || reachedWp || Math.hypot(tx - prevGoalX, ty - prevGoalY) > 16) {
      const pathStep = ctx.findPathStep(bot.x, bot.y, tx, ty, habitat);
      if (!pathStep.reachable) {
        bot.memory.unreachable = true;
        bot.targetX = null;
        bot.targetY = null;
        bot.vx = 0;
        bot.vy = 0;
        return false;
      }
      bot.memory.unreachable = false;
      bot.memory.goalX = tx;
      bot.memory.goalY = ty;
      bot.memory.wpX = pathStep.x;
      bot.memory.wpY = pathStep.y;
      bot.memory.wpTimer = 0.65 + (bot.id.charCodeAt(bot.id.length - 1) % 5) * 0.08;
      wpX = pathStep.x;
      wpY = pathStep.y;
    } else {
      wpX = cachedWpX;
      wpY = cachedWpY;
      bot.memory.wpTimer = wpTimer;
    }
  }

  const dx = wpX - bot.x;
  const dy = wpY - bot.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.5) {
    bot.memory.wpTimer = 0;
    return false;
  }

  const ux = dx / d;
  const uy = dy / d;
  const step = speed * ctx.dt;
  const nx = bot.x + ux * step;
  const ny = bot.y + uy * step;

  if (canTraverse(nx, ny, habitat, ctx)) {
    bot.x = nx;
    bot.y = ny;
    bot.vx = ux * speed;
    bot.vy = uy * speed;
    updateFacingSmooth(bot, ux, ctx.dt);
    return false;
  }

  // Forward-only tangent sliding with consistent per-bot handedness (NEVER >90 deg backward!)
  const sign = bot.id.charCodeAt(bot.id.length - 1) % 2 === 0 ? 1 : -1;
  const offsets = [0.45 * sign, -0.45 * sign, 0.95 * sign, -0.95 * sign, 1.42 * sign, -1.42 * sign];
  const baseAngle = Math.atan2(uy, ux);
  for (const offset of offsets) {
    const a = baseAngle + offset;
    const ax = bot.x + Math.cos(a) * step;
    const ay = bot.y + Math.sin(a) * step;
    if (canTraverse(ax, ay, habitat, ctx)) {
      bot.x = ax;
      bot.y = ay;
      bot.vx = Math.cos(a) * speed;
      bot.vy = Math.sin(a) * speed;
      updateFacingSmooth(bot, Math.cos(a), ctx.dt);
      return false;
    }
  }

  // Force path re-evaluation next frame & reset wander target if blocked
  bot.memory.wpTimer = 0;
  bot.targetX = null;
  bot.targetY = null;
  return false;
}

export function pickRandomTarget(
  bot: RobotInstance,
  habitat: HabitatType,
  ctx: SimulationContext,
  radius = 120
): void {
  for (let attempt = 0; attempt < 12; attempt++) {
    const angle = ctx.rng() * Math.PI * 2;
    const r = 32 + ctx.rng() * radius;
    const cx = Math.max(24, Math.min(ctx.worldWidth - 24, bot.x + Math.cos(angle) * r));
    const cy = Math.max(24, Math.min(ctx.worldHeight - 24, bot.y + Math.sin(angle) * r));
    if (canTraverse(cx, cy, habitat, ctx)) {
      const check = habitat === 'hover' ? { reachable: true } : ctx.findPathStep(bot.x, bot.y, cx, cy, habitat);
      if (check.reachable) {
        bot.targetX = cx;
        bot.targetY = cy;
        return;
      }
    }
  }
}

export function wander(
  bot: RobotInstance,
  speed: number,
  habitat: HabitatType,
  ctx: SimulationContext,
  radius = 110
): void {
  if (bot.targetX === null || bot.targetY === null) {
    pickRandomTarget(bot, habitat, ctx, radius);
  }
  if (bot.targetX !== null && bot.targetY !== null) {
    const arrived = moveToward(bot, bot.targetX, bot.targetY, speed, habitat, ctx, 8);
    if (arrived || bot.memory.unreachable === true) {
      bot.targetX = null;
      bot.targetY = null;
    }
  }
}

export function visitSynergyFacility(
  bot: RobotInstance,
  kind: FacilityKind,
  speed: number,
  habitat: HabitatType,
  ctx: SimulationContext,
  travelStatus: string,
  activeStatus: string,
  visitDuration = 6.5,
  cooldownDuration = 22
): boolean {
  const facCd = typeof bot.memory.facVisitCd === 'number' ? bot.memory.facVisitCd : 0;
  if (facCd > 0) {
    bot.memory.facVisitCd = facCd - ctx.dt;
    return false;
  }

  const stay = typeof bot.memory.facStay === 'number' ? bot.memory.facStay : 0;
  const targetFac = ctx.findNearestFacility(
    bot.x,
    bot.y,
    (f) => f.kind === kind && !isTargetIgnored(bot, f.id),
    260
  );
  if (!targetFac) return false;

  if (stay > 0) {
    const nextStay = stay - ctx.dt;
    bot.memory.facStay = nextStay;
    bot.animFrame = 2;
    bot.statusText = activeStatus;
    if (nextStay <= 0) {
      bot.memory.facVisitCd = cooldownDuration + ctx.rng() * 10;
    }
    return true;
  }

  const near = moveToward(bot, targetFac.x, targetFac.y + 8, speed, habitat, ctx, 24);
  if (bot.memory.unreachable === true) {
    ignoreTargetTemporarily(bot, targetFac.id, 14);
    return false;
  }
  if (near) {
    bot.memory.facStay = visitDuration;
    bot.animFrame = 2;
    bot.statusText = activeStatus;
    return true;
  }

  bot.statusText = travelStatus;
  stepAnim(bot, ctx.dt, 5);
  return true;
}

export function handleCommonNeeds(
  bot: RobotInstance,
  speed: number,
  habitat: HabitatType,
  ctx: SimulationContext
): boolean {
  // 1. Sleeping / Resting cycle
  if (bot.sleepTimer > 0) {
    bot.sleepTimer -= ctx.dt;
    bot.animFrame = 3;
    bot.hopZ = 0;
    bot.emote = 'zzz';
    bot.emoteTimer = 0.4;
    bot.statusText = 'うとうと居眠り中';
    bot.energy = Math.min(100, bot.energy + ctx.dt * 2.6);
    bot.heat = Math.max(0, bot.heat - ctx.dt * 3.5);
    return true;
  }

  if (ctx.timePhase === 'night' && bot.energy < 65 && ctx.rng() < ctx.dt * 0.035) {
    bot.sleepTimer = 5 + ctx.rng() * 5;
    return true;
  }

  // 2. Seeking Solar Charging Pylon, Energy Crystal, or Ancient Core when energy is low (< 28%)
  if (bot.energy < 28) {
    const pylon = ctx.findNearestFacility(
      bot.x,
      bot.y,
      (f) => f.kind === 'solar_pylon' && !isTargetIgnored(bot, f.id),
      260
    );
    if (pylon) {
      bot.statusText = '集光充電塔のそばで無線充電中';
      const near = moveToward(bot, pylon.x, pylon.y + 8, speed * 0.98, habitat, ctx, 28);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, pylon.id, 14);
      } else {
        stepAnim(bot, ctx.dt, 4.5);
        if (near) {
          bot.animFrame = 2;
          bot.energy = Math.min(100, bot.energy + ctx.dt * 20);
          bot.emote = 'spark';
          bot.emoteTimer = 0.3;
        }
        return true;
      }
    }

    const crystal: WorldObject | null = ctx.findNearestObject(
      bot.x,
      bot.y,
      (o) =>
        !isTargetIgnored(bot, o.id) &&
        (o.kind === 'player_crystal' ||
          o.kind === 'energy_crystal' ||
          o.kind.startsWith('relic_')),
      260
    );
    if (crystal) {
      bot.statusText = '結晶の光で充電中';
      const near = moveToward(bot, crystal.x, crystal.y, speed * 0.95, habitat, ctx, 20);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, crystal.id, 14);
      } else {
        stepAnim(bot, ctx.dt, 4);
        if (near) {
          bot.animFrame = 2;
          bot.energy = Math.min(100, bot.energy + ctx.dt * 18);
          if (crystal.kind === 'energy_crystal' || crystal.kind === 'player_crystal') {
            crystal.energy -= ctx.dt * 3.5;
          }
          bot.emote = 'spark';
          bot.emoteTimer = 0.3;
        }
        return true;
      }
    }
    const nearCore = moveToward(bot, CORE_X, CORE_Y, speed * 0.9, habitat, ctx, 32);
    bot.statusText = '古代コアのそばで充電中';
    stepAnim(bot, ctx.dt, 4);
    if (nearCore) {
      bot.energy = Math.min(100, bot.energy + ctx.dt * 14);
    }
    return true;
  }

  // 3. Seeking Cooling Mist Fountain or water edge when overheated (> 74%)
  if (bot.heat > 74 && habitat !== 'water') {
    const fountain = ctx.findNearestFacility(
      bot.x,
      bot.y,
      (f) => f.kind === 'cooling_fountain' && !isTargetIgnored(bot, f.id),
      240
    );
    if (fountain) {
      bot.statusText = '冷却ミスト噴水で霧を浴びて冷却中';
      const near = moveToward(bot, fountain.x, fountain.y + 8, speed, habitat, ctx, 30);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, fountain.id, 14);
      } else {
        stepAnim(bot, ctx.dt, 4.5);
        if (near) {
          bot.heat = Math.max(8, bot.heat - ctx.dt * 30);
        }
        return true;
      }
    }

    const waterPos = ctx.findNearestTile(
      bot.x,
      bot.y,
      (t) => t === 'canal_water' || t === 'basin_water',
      20
    );
    if (waterPos) {
      bot.statusText = '水辺の風で冷却中';
      const nearWater = moveToward(bot, waterPos.x, waterPos.y, speed, habitat, ctx, 26);
      stepAnim(bot, ctx.dt, 4);
      if (nearWater || Math.hypot(waterPos.x - bot.x, waterPos.y - bot.y) <= 28) {
        bot.heat = Math.max(10, bot.heat - ctx.dt * 24);
      }
      return true;
    }
  }

  // 3b. Seeking Tinker Workshop for preventative tune-up when aged (> 66% lifespan)
  if (bot.ageDays > bot.maxAgeDays * 0.66 && habitat === 'land') {
    const shop = ctx.findNearestFacility(
      bot.x,
      bot.y,
      (f) => f.kind === 'tinker_workshop' && !isTargetIgnored(bot, f.id),
      220
    );
    if (shop) {
      bot.statusText = '古代パーツ工房へ点検整備を受けに移動中';
      const near = moveToward(bot, shop.x, shop.y + 8, speed * 0.92, habitat, ctx, 28);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, shop.id, 16);
      } else {
        stepAnim(bot, ctx.dt, 4.5);
        if (near) {
          bot.animFrame = 2;
          bot.statusText = '古代パーツ工房で緩んだ部品を調整中';
        }
        return true;
      }
    }
  }

  // 4. Latched Curious Peek at freshly placed player crystals/parts (decided ONCE per object!)
  const playerObj = ctx.findNearestObject(
    bot.x,
    bot.y,
    (o) => Boolean(o.playerPlaced) && o.ttl > 0 && !isTargetIgnored(bot, o.id),
    95
  );
  if (playerObj && bot.memory.peekedObjId !== playerObj.id) {
    if (bot.memory.peekCandidateId !== playerObj.id) {
      bot.memory.peekCandidateId = playerObj.id;
      bot.memory.wantsPeek = ctx.rng() < 0.42;
      bot.memory.peekGiveUp = 7.0;
    }
    if (bot.memory.wantsPeek === true) {
      const rem = (typeof bot.memory.peekGiveUp === 'number' ? bot.memory.peekGiveUp : 7) - ctx.dt;
      bot.memory.peekGiveUp = rem;
      bot.statusText = '置かれた物を興味深そうに観察中';
      const near = moveToward(bot, playerObj.x, playerObj.y, speed * 1.05, habitat, ctx, 22);
      stepAnim(bot, ctx.dt, 6);
      if (near || rem <= 0 || bot.memory.unreachable === true) {
        if (near) {
          bot.emote = 'curious';
          bot.emoteTimer = 1.2;
        }
        bot.memory.peekedObjId = playerObj.id;
        bot.memory.wantsPeek = false;
      }
      return true;
    }
  }

  // 5. Latched Rain Shelter Reflex (decided ONCE per rain spell, zero per-frame RNG thrashing!)
  if (ctx.weather === 'rain' && habitat === 'land' && bot.memory.likesRain !== true) {
    const shelterBot = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) =>
        !isTargetIgnored(bot, other.id) &&
        (other.speciesId === 'g01_ark_carrier' ||
          other.speciesId === 'g07_canopy_banyan' ||
          other.speciesId === 'p01_rain_parasol'),
      115
    );
    if (shelterBot) {
      bot.statusText = '大きな傘や機体の下で雨宿り中';
      const arrived = moveToward(bot, shelterBot.x, shelterBot.y + 8, speed * 1.05, habitat, ctx, 20);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, shelterBot.id, 10);
      } else {
        if (arrived) {
          bot.animFrame = 3;
          bot.emote = 'rain_hide';
          bot.emoteTimer = 0.5;
        } else {
          stepAnim(bot, ctx.dt, 6);
        }
        return true;
      }
    }

    if (bot.memory.rainSpellDay !== ctx.day) {
      bot.memory.rainSpellDay = ctx.day;
      bot.memory.useBridgeShelter = ctx.rng() < 0.45;
    }
    if (bot.memory.useBridgeShelter === true) {
      const bridgePos = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'bridge_h' || t === 'bridge_v', 10);
      if (bridgePos) {
        bot.statusText = '石橋のたもとで雨宿り中';
        const arrived = moveToward(bot, bridgePos.x, bridgePos.y, speed, habitat, ctx, 14);
        if (arrived) {
          bot.animFrame = 3;
        } else {
          stepAnim(bot, ctx.dt, 5);
        }
        return true;
      }
    }
  }

  return false;
}
