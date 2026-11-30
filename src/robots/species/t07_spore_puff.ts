import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t07SporePuff: SpeciesDefinition = {
  id: 't07_spore_puff',
  codePrefix: 'PUF',
  dexNumber: 7,
  name: '綿毛ポッド機',
  subtitle: '極小・風乗種子散布型',
  tier: 'tiny',
  habitat: 'hover',
  frameWidth: 14,
  frameHeight: 16,
  shadowRx: 4,
  shadowRy: 1.6,
  baseSpeed: 16,
  maxAgeDays: [15, 25],
  nightGlowColor: 'rgba(255, 220, 185, 0.55)',
  description:
    '純白の綿毛パラシュートの下に桃色の種子カプセルをぶら下げた浮遊ポッド。微風に乗って箱庭をふわりと漂い、乾いた石畳へ舞い降りては微細な苔の胞子を根づかせる。',
  undiscoveredHint: '風に乗って白い綿毛のような小さな影が水路を越えて漂ってくることがある。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;

    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.2);
    bot.hopZ = 8 + Math.sin(bot.animTimer * 1.5) * 3.5;

    // Gentle drift on wind
    wander(bot, this.baseSpeed, 'hover', ctx, 150);
    stepAnim(bot, ctx.dt, 2.2, [1, 2]);
    bot.statusText = '微風に乗って箱庭の空をふわりと漂流中';

    // Periodically touch down to seed moss if moss ratio is modest
    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 26 + ctx.rng() * 16;
      if (ctx.mossRatio < 0.28 && ctx.getTileAtPixel(bot.x, bot.y) === 'stone') {
        bot.hopZ = 1;
        bot.animFrame = 2;
        ctx.setMossAtPixel(bot.x, bot.y);
      }
    }
  },
};
