import { handleCommonNeeds, ignoreTargetTemporarily, isTargetIgnored, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m07WaterPitcher: SpeciesDefinition = {
  id: 'm07_water_pitcher',
  codePrefix: 'POT',
  dexNumber: 17,
  name: '水汲み散水機',
  subtitle: '中型・巡回散水冷却型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 24,
  frameHeight: 26,
  shadowRx: 8.5,
  shadowRy: 3.2,
  baseSpeed: 20,
  maxAgeDays: [25, 40],
  nightGlowColor: 'rgba(255, 198, 170, 0.55)',
  description:
    '珊瑚色の陶器ポットのような胴体に白い注ぎ口を持つ水やりロボット。水路の縁で冷たい水を汲み上げては、熱を持った作業機や乾いた苔のもとへよちよちと歩いて優しい水滴を振りまく。',
  undiscoveredHint: '水辺と苔地のあいだを、ジョウロのような姿のピンク色の機体が往復している。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const waterLevel = typeof bot.memory.waterTank === 'number' ? bot.memory.waterTank : 0;

    if (waterLevel <= 5) {
      const fountain = ctx.findNearestFacility(
        bot.x,
        bot.y,
        (f) => f.kind === 'cooling_fountain' && !isTargetIgnored(bot, f.id),
        240
      );
      if (fountain) {
        bot.statusText = '冷却ミスト噴水へ水を汲みに行き中';
        const near = moveToward(bot, fountain.x, fountain.y + 8, this.baseSpeed, 'land', ctx, 28);
        if (bot.memory.unreachable === true) {
          ignoreTargetTemporarily(bot, fountain.id, 14);
        } else {
          stepAnim(bot, ctx.dt, 5);
          if (near) {
            bot.memory.waterTank = 100;
          }
          return;
        }
      }

      const canal = ctx.findNearestTile(
        bot.x,
        bot.y,
        (t) => t === 'canal_water' || t === 'basin_water',
        26
      );
      if (canal) {
        bot.statusText = '水路のほとりでお腹のタンクに水を補給中';
        const near = moveToward(bot, canal.x, canal.y, this.baseSpeed, 'land', ctx, 26);
        stepAnim(bot, ctx.dt, 5);
        if (near || Math.hypot(canal.x - bot.x, canal.y - bot.y) <= 28) {
          bot.memory.waterTank = 100;
          ctx.emitEffect({
            x: canal.x,
            y: canal.y,
            kind: 'ripple',
            maxAge: 0.7,
            radius: 12,
            color: 'rgba(150, 220, 240, 0.55)',
          });
        }
        return;
      }
    }

    const warmBot = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) =>
        !isTargetIgnored(bot, other.id) &&
        other.heat > 38 &&
        other.speciesId !== 'm07_water_pitcher',
      180
    );
    if (warmBot) {
      bot.statusText = `${warmBot.uid} へ冷たい水をかけて冷却中`;
      const near = moveToward(bot, warmBot.x, warmBot.y, this.baseSpeed * 1.05, 'land', ctx, 24);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, warmBot.id, 12);
      } else {
        if (near || Math.hypot(warmBot.x - bot.x, warmBot.y - bot.y) <= 30) {
          bot.animFrame = 2;
          warmBot.heat = Math.max(6, warmBot.heat - ctx.dt * 28);
          bot.memory.waterTank = waterLevel - ctx.dt * 18;
        } else {
          stepAnim(bot, ctx.dt, 5.5);
        }
        return;
      }
    }

    const moss = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'moss', 16);
    if (moss) {
      bot.statusText = '苔庭にみずみずしい水滴を散水中';
      const near = moveToward(bot, moss.x, moss.y, this.baseSpeed, 'land', ctx, 16);
      if (!bot.memory.unreachable) {
        if (near) {
          bot.animFrame = 2;
          bot.memory.waterTank = waterLevel - ctx.dt * 14;
        } else {
          stepAnim(bot, ctx.dt, 5);
        }
        return;
      }
    }

    bot.statusText = '水差しを揺らしてよちよち巡回中';
    wander(bot, this.baseSpeed, 'land', ctx, 95);
    stepAnim(bot, ctx.dt, 5);
  },
};
