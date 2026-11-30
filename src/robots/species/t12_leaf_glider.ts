import { canTraverse, handleCommonNeeds, moveToward, stepAnim, updateFacingSmooth, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t12LeafGlider: SpeciesDefinition = {
  id: 't12_leaf_glider',
  codePrefix: 'GLD',
  dexNumber: 12,
  name: '滑空モモンガ機',
  subtitle: '極小・高所滑空移動型',
  tier: 'tiny',
  habitat: 'land',
  frameWidth: 16,
  frameHeight: 14,
  shadowRx: 5,
  shadowRy: 1.9,
  baseSpeed: 26,
  maxAgeDays: [16, 26],
  nightGlowColor: 'rgba(255, 214, 130, 0.62)',
  description:
    '杏オレンジ色の胴体にクリーム色の滑空膜を畳んだモモンガ型の極小機。石塔や遺跡の石柱、大樹機のそばからふわりと空へ飛び出し、皮膜を大きく広げて水路の上を気持ちよさそうに滑空する。',
  undiscoveredHint: '石柱や石塔の近くから、小さな膜を広げて水路を飛び越えるオレンジ色の機体がいる。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;

    // Active gliding flight phase
    const glideProg = typeof bot.memory.glideProg === 'number' ? bot.memory.glideProg : -1;
    if (glideProg >= 0 && glideProg < 1 && bot.targetX !== null && bot.targetY !== null) {
      const next = Math.min(1, glideProg + ctx.dt * 0.95);
      bot.memory.glideProg = next;
      const sx = typeof bot.memory.glideStartX === 'number' ? bot.memory.glideStartX : bot.x;
      const sy = typeof bot.memory.glideStartY === 'number' ? bot.memory.glideStartY : bot.y;
      bot.x = sx + (bot.targetX - sx) * next;
      bot.y = sy + (bot.targetY - sy) * next;
      bot.hopZ = (1 - next) * 16 + Math.sin(next * Math.PI) * 4;
      bot.animFrame = next < 0.5 ? 1 : 2;
      updateFacingSmooth(bot, bot.targetX - sx, ctx.dt);
      bot.statusText = '滑空膜を大きく広げて風に乗りグライド中';

      if (next >= 1) {
        bot.hopZ = 0;
        bot.animFrame = 0;
        bot.memory.glideProg = -1;
        bot.targetX = null;
        bot.targetY = null;
        bot.actionTimer = 8 + ctx.rng() * 6;
      }
      return;
    }

    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      // Find a pillar or stone tower as launch perch, then glide!
      const perch = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'pillar', 14);
      if (perch && Math.hypot(perch.x - bot.x, perch.y - bot.y) > 26) {
        bot.statusText = '滑空の足場にする石柱へ向かって駆け上がり中';
        moveToward(bot, perch.x, perch.y, this.baseSpeed * 1.1, 'land', ctx, 24);
        stepAnim(bot, ctx.dt, 7);
        return;
      }

      // Launch into a 75..130px glide across canals/plazas!
      for (let i = 0; i < 12; i++) {
        const ang = ctx.rng() * Math.PI * 2;
        const dist = 75 + ctx.rng() * 60;
        const gx = Math.max(24, Math.min(ctx.worldWidth - 24, bot.x + Math.cos(ang) * dist));
        const gy = Math.max(24, Math.min(ctx.worldHeight - 24, bot.y + Math.sin(ang) * dist));
        if (canTraverse(gx, gy, 'land', ctx)) {
          bot.memory.glideStartX = bot.x;
          bot.memory.glideStartY = bot.y;
          bot.targetX = gx;
          bot.targetY = gy;
          bot.memory.glideProg = 0.01;
          return;
        }
      }
      bot.actionTimer = 6;
    }

    bot.statusText = 'ふさふさの尾を揺らして石畳を軽快に散策中';
    wander(bot, this.baseSpeed, 'land', ctx, 85);
    stepAnim(bot, ctx.dt, 6.5, [0, 3]);
  },
};
