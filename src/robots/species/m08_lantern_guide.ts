import { handleCommonNeeds, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m08LanternGuide: SpeciesDefinition = {
  id: 'm08_lantern_guide',
  codePrefix: 'LNT',
  dexNumber: 18,
  name: '提灯案内機',
  subtitle: '中型・夜間橋梁誘導型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 24,
  frameHeight: 28,
  shadowRx: 7.5,
  shadowRy: 2.8,
  baseSpeed: 19,
  maxAgeDays: [28, 45],
  nightGlowColor: 'rgba(255, 176, 84, 0.9)',
  description:
    '細長い純白のフレームから弓なりの首を伸ばし、温かい橙色の提灯をぶら下げた案内機。夕暮れから夜にかけて石橋や交差点をゆっくりと巡回し、夜光ホタル機や迷いやすい小型機の道標となる。',
  undiscoveredHint: '夕暮れどき、石橋のたもとを温かい提灯の明かりを揺らして歩く細身の機体がいる。',
  updateBehavior(bot, ctx) {
    if (ctx.timePhase === 'day' && ctx.weather !== 'fog') {
      if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;
      bot.statusText = '昼下がりの回廊を静かに散歩中';
      wander(bot, this.baseSpeed * 0.75, 'land', ctx, 80);
      stepAnim(bot, ctx.dt, 3.8);
      return;
    }

    // Active guiding mode at Dusk, Night, Dawn, or Fog!
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.5);
    const bridge = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'bridge_h' || t === 'bridge_v', 18);
    if (bridge && bot.actionTimer <= 0) {
      bot.statusText = '夜の石橋を提灯の灯りで照らして案内中';
      const arrived = moveToward(bot, bridge.x, bridge.y, this.baseSpeed, 'land', ctx, 12);
      stepAnim(bot, ctx.dt, 4.5, [1, 2]);
      if (arrived) {
        bot.actionTimer = 10 + ctx.rng() * 8;
        if (ctx.rng() < 0.35) {
          ctx.logDiary('提灯案内機の揺れる橙色の灯りに導かれ、暗い石橋を小さなロボットたちが安心して渡っていく。', {
            dedupeKey: 'lantern_bridge',
          });
        }
      }
      return;
    }

    bot.actionTimer = Math.max(0, bot.actionTimer - ctx.dt);
    bot.statusText = '揺れる提灯で夜道を優しく照らし中';
    wander(bot, this.baseSpeed * 0.9, 'land', ctx, 125);
    stepAnim(bot, ctx.dt, 4.2, [0, 1]);
  },
};
