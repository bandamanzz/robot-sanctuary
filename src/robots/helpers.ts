import type { HabitatType, RobotInstance, SimulationContext, WorldObject } from '../types/simulation';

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

export function moveToward(
  bot: RobotInstance,
  tx: number,
  ty: number,
  speed: number,
  habitat: HabitatType,
  ctx: SimulationContext,
  arriveRadius = 6
): boolean {
  const dx = tx - bot.x;
  const dy = ty - bot.y;
  const d = Math.hypot(dx, dy);
  if (d <= arriveRadius) {
    bot.vx = 0;
    bot.vy = 0;
    return true;
  }

  const ux = dx / d;
  const uy = dy / d;
  if (Math.abs(ux) > 0.15) {
    bot.facing = ux >= 0 ? 1 : -1;
  }

  const step = speed * ctx.dt;
  const nx = bot.x + ux * step;
  const ny = bot.y + uy * step;

  if (canTraverse(nx, ny, habitat, ctx)) {
    bot.x = nx;
    bot.y = ny;
    bot.vx = ux * speed;
    bot.vy = uy * speed;
    return false;
  }

  // Try sliding along X or Y or perpendicular detour around canals/pillars
  const angles = [0.65, -0.65, 1.25, -1.25, 1.9, -1.9];
  const baseAngle = Math.atan2(uy, ux);
  for (const offset of angles) {
    const a = baseAngle + offset;
    const ax = bot.x + Math.cos(a) * step;
    const ay = bot.y + Math.sin(a) * step;
    if (canTraverse(ax, ay, habitat, ctx)) {
      bot.x = ax;
      bot.y = ay;
      if (Math.abs(Math.cos(a)) > 0.2) {
        bot.facing = Math.cos(a) >= 0 ? 1 : -1;
      }
      return false;
    }
  }

  // Pick new wander target if blocked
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
  for (let attempt = 0; attempt < 10; attempt++) {
    const angle = ctx.rng() * Math.PI * 2;
    const r = 28 + ctx.rng() * radius;
    const cx = Math.max(20, Math.min(ctx.worldWidth - 20, bot.x + Math.cos(angle) * r));
    const cy = Math.max(20, Math.min(ctx.worldHeight - 20, bot.y + Math.sin(angle) * r));
    if (canTraverse(cx, cy, habitat, ctx)) {
      bot.targetX = cx;
      bot.targetY = cy;
      return;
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
    if (arrived) {
      bot.targetX = null;
      bot.targetY = null;
    }
  }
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

  // Occasional cute spontaneous nap at night or low-mid energy
  if (ctx.timePhase === 'night' && bot.energy < 65 && ctx.rng() < ctx.dt * 0.035) {
    bot.sleepTimer = 5 + ctx.rng() * 5;
    return true;
  }

  // 2. Seeking energy crystal or sunny recharge when energy is low (< 28%)
  if (bot.energy < 28) {
    const crystal: WorldObject | null = ctx.findNearestObject(
      bot.x,
      bot.y,
      (o) =>
        o.kind === 'player_crystal' ||
        o.kind === 'energy_crystal' ||
        o.kind === 'relic_astral' ||
        o.kind === 'relic_harmonic' ||
        o.kind === 'relic_primordial',
      260
    );
    if (crystal) {
      bot.statusText = '結晶の光で充電中';
      const near = moveToward(bot, crystal.x, crystal.y, speed * 0.95, habitat, ctx, 18);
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
    // Or head toward Central Ancient Core
    const nearCore = moveToward(bot, 480, 304, speed * 0.9, habitat, ctx, 32);
    bot.statusText = '古代コアのそばで充電中';
    stepAnim(bot, ctx.dt, 4);
    if (nearCore) {
      bot.energy = Math.min(100, bot.energy + ctx.dt * 14);
    }
    return true;
  }

  // 3. Seeking water edge cooling when overheated (> 74%)
  if (bot.heat > 74 && habitat !== 'water') {
    const waterPos = ctx.findNearestTile(
      bot.x,
      bot.y,
      (t) => t === 'canal_water' || t === 'basin_water',
      16
    );
    if (waterPos) {
      bot.statusText = '水辺の風で冷却中';
      const nearWater = moveToward(bot, waterPos.x, waterPos.y, speed, habitat, ctx, 24);
      stepAnim(bot, ctx.dt, 4);
      if (nearWater) {
        bot.heat = Math.max(10, bot.heat - ctx.dt * 22);
      }
      return true;
    }
  }

  // 4. Curious peek at freshly placed player crystals/parts
  const playerObj = ctx.findNearestObject(
    bot.x,
    bot.y,
    (o) => Boolean(o.playerPlaced) && o.ttl > 0,
    95
  );
  if (playerObj && bot.memory.peekedObjId !== playerObj.id && ctx.rng() < 0.35) {
    bot.statusText = '置かれた物を興味深そうに観察中';
    const near = moveToward(bot, playerObj.x, playerObj.y, speed * 1.05, habitat, ctx, 20);
    stepAnim(bot, ctx.dt, 6);
    if (near) {
      bot.emote = 'curious';
      bot.emoteTimer = 1.2;
      bot.memory.peekedObjId = playerObj.id;
    }
    return true;
  }

  // 5. Rain shelter reflex for small/medium land bots during rain (unless rain-loving)
  if (ctx.weather === 'rain' && habitat === 'land' && bot.memory.likesRain !== true) {
    // Check nearby large shelter bot (Ark Carrier, Canopy Banyan, Rain Parasol)
    const shelterBot = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) =>
        other.speciesId === 'g01_ark_carrier' ||
        other.speciesId === 'g07_canopy_banyan' ||
        other.speciesId === 'p01_rain_parasol',
      115
    );
    if (shelterBot) {
      bot.statusText = '大きな傘や機体の下で雨宿り中';
      const arrived = moveToward(bot, shelterBot.x, shelterBot.y + 8, speed * 1.05, habitat, ctx, 18);
      if (arrived) {
        bot.animFrame = 3;
        bot.emote = 'rain_hide';
        bot.emoteTimer = 0.5;
      } else {
        stepAnim(bot, ctx.dt, 6);
      }
      return true;
    }
    // Or shelter on/beside a stone bridge archway
    const bridgePos = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'bridge_h' || t === 'bridge_v', 8);
    if (bridgePos && ctx.rng() < 0.5) {
      bot.statusText = '石橋のたもとで雨宿り中';
      const arrived = moveToward(bot, bridgePos.x, bridgePos.y, speed, habitat, ctx, 12);
      if (arrived) {
        bot.animFrame = 3;
      } else {
        stepAnim(bot, ctx.dt, 5);
      }
      return true;
    }
  }

  return false;
}
