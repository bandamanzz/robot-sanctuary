import { moveToward, pickRandomTarget } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t02StriderSkater: SpeciesDefinition = {
  id: 't02_strider_skater',
  codePrefix: 'SKM',
  dexNumber: 2,
  name: '水面アメンボ機',
  subtitle: '極小・水上滑走型',
  tier: 'tiny',
  habitat: 'water',
  frameWidth: 16,
  frameHeight: 14,
  shadowRx: 6,
  shadowRy: 2.2,
  baseSpeed: 38,
  maxAgeDays: [16, 28],
  nightGlowColor: 'rgba(160, 250, 255, 0.6)',
  description:
    '鮮やかなレモン色の胴体から4本の橙色フロート脚を広げた水棲極小機。水門が開いて水面積が広がるほど活発に波紋を描いて滑走する。',
  undiscoveredHint: '静かな水路や池の水面を、黄色い小さな影がスイスイと滑ることがあるらしい。',
  updateBehavior(bot, ctx) {
    // Ensure bot stays on water if a sluice gate just closed under it
    if (!ctx.isWalkableFor(bot.x, bot.y, 'water')) {
      const nearestWater = ctx.findNearestTile(
        bot.x,
        bot.y,
        (t) => t === 'canal_water' || t === 'basin_water',
        52
      );
      if (nearestWater) {
        bot.statusText = '水のある水路へ退避移動中';
        moveToward(bot, nearestWater.x, nearestWater.y, this.baseSpeed * 1.1, 'amphibious', ctx, 6);
        return;
      }
    }

    bot.heat = Math.max(5, bot.heat - ctx.dt * 8); // naturally water-cooled

    // Burst-and-coast skating rhythm
    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 1.4 + ctx.rng() * 1.4;
      pickRandomTarget(bot, 'water', ctx, 95);
      ctx.emitEffect({
        x: bot.x,
        y: bot.y + 3,
        kind: 'ripple',
        maxAge: 0.9,
        radius: 10,
        color: 'rgba(140, 210, 230, 0.45)',
      });
    }

    const glideFactor = Math.max(0.22, bot.actionTimer / 2.2);
    if (bot.targetX !== null && bot.targetY !== null) {
      bot.statusText = ctx.weather === 'rain' ? '雨粒の波紋と遊ぶように滑走中' : '水面を軽やかに滑走中';
      moveToward(bot, bot.targetX, bot.targetY, this.baseSpeed * glideFactor, 'water', ctx, 6);
    }

    bot.animFrame = glideFactor > 0.62 ? 1 : 0;
    if (bot.energy < 35) {
      bot.energy = Math.min(100, bot.energy + ctx.dt * 7.5);
      bot.animFrame = 2;
      bot.statusText = '水流の微弱振動から充電中';
    }
  },
};
