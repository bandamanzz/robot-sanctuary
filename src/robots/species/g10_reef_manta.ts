import { moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const g10ReefManta: SpeciesDefinition = {
  id: 'g10_reef_manta',
  codePrefix: 'MNT',
  dexNumber: 40,
  name: '浮遊マンタ機',
  subtitle: '大型・天蓋遊泳気流の主',
  tier: 'large',
  habitat: 'hover',
  frameWidth: 48,
  frameHeight: 38,
  shadowRx: 17,
  shadowRy: 5.5,
  baseSpeed: 17,
  maxAgeDays: [45, 70],
  nightGlowColor: 'rgba(255, 198, 220, 0.8)',
  description:
    '純白と薔薇色の大きな菱形翼をゆったりと羽ばたかせ、金色の尾リボンをなびかせて空を泳ぐマンタ型の大型浮遊機。通過した地上には心地よい涼風が吹き抜け、小さな飛行ロボットたちが翼端の気流に寄り添って一緒に泳ぐ。',
  undiscoveredHint: '水陸の境を越えて遺跡の上空を優雅に泳ぐ、白いエイのような巨大な影が目撃されている。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 10;
    bot.hopZ = 12 + Math.sin(bot.animTimer * 1.4) * 3;

    // Gentle cooling breeze below & formation escort for tiny hover bots!
    for (const other of ctx.robots) {
      if (other.id === bot.id) continue;
      const d = Math.hypot(other.x - bot.x, other.y - bot.y);
      if (d < 70) {
        other.heat = Math.max(6, other.heat - ctx.dt * 12);
      }
      if (
        d < 95 &&
        (other.speciesId === 't07_spore_puff' || other.speciesId === 't03_lumen_firefly') &&
        ctx.rng() < 0.3
      ) {
        moveToward(other, bot.x - bot.facing * 22, bot.y + 8, 26, 'hover', ctx, 10);
      }
    }

    bot.statusText = '黄金の尾をなびかせ箱庭の上空を優雅に遊泳中';
    wander(bot, this.baseSpeed, 'hover', ctx, 210);
    stepAnim(bot, ctx.dt, 2.2, [1, 2]);
  },
};
