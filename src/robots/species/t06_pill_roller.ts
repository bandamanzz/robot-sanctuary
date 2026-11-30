import { handleCommonNeeds, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t06PillRoller: SpeciesDefinition = {
  id: 't06_pill_roller',
  codePrefix: 'PIL',
  dexNumber: 6,
  name: '丸まりダンゴ機',
  subtitle: '極小・球体変形走行型',
  tier: 'tiny',
  habitat: 'land',
  frameWidth: 14,
  frameHeight: 14,
  shadowRx: 5,
  shadowRy: 2.1,
  baseSpeed: 20,
  maxAgeDays: [18, 30],
  nightGlowColor: 'rgba(255, 160, 200, 0.58)',
  description:
    'マゼンタピンクの節状装甲を持つダンゴムシ型の極小機。普段は苔の縁をのんびり歩き、移動距離が長いときや磁気嵐のさなかには真ん丸な縞模様の球体に変形してコロコロと転がる。',
  undiscoveredHint: '苔地のまわりで、ピンク色の小さな装甲機が丸い玉になって転がることがある。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;

    // Curl into protective sphere during magnetic storms!
    if (ctx.weather === 'magnetic_storm') {
      bot.animFrame = 3;
      bot.statusText = '磁気嵐をやり過ごすため真ん丸に防御中';
      bot.energy = Math.min(100, bot.energy + ctx.dt * 1.2);
      return;
    }

    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const rollingTime = typeof bot.memory.rollTimer === 'number' ? bot.memory.rollTimer : 0;
    if (rollingTime > 0) {
      bot.memory.rollTimer = rollingTime - ctx.dt;
      bot.animFrame = 2;
      bot.statusText = '球体に丸まってコロコロ高速移動中';
      wander(bot, this.baseSpeed * 2.35, 'land', ctx, 140);
      return;
    }

    if (ctx.rng() < ctx.dt * 0.08) {
      bot.memory.rollTimer = 2.8 + ctx.rng() * 2.0;
      return;
    }

    const mossTile = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'moss', 12);
    if (mossTile && Math.hypot(mossTile.x - bot.x, mossTile.y - bot.y) > 28) {
      bot.statusText = '湿った苔の縁へ向かって歩行中';
      moveToward(bot, mossTile.x, mossTile.y, this.baseSpeed, 'land', ctx, 16);
      stepAnim(bot, ctx.dt, 6);
      return;
    }

    bot.statusText = '苔のまわりをのんびり散歩中';
    wander(bot, this.baseSpeed, 'land', ctx, 75);
    stepAnim(bot, ctx.dt, 5.5);
  },
};
