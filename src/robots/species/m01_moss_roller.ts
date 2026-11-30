import { handleCommonNeeds, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m01MossRoller: SpeciesDefinition = {
  id: 'm01_moss_roller',
  codePrefix: 'MOS',
  dexNumber: 11,
  name: '苔玉コロガシ機',
  subtitle: '中型・植生循環型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 26,
  frameHeight: 24,
  shadowRx: 9,
  shadowRy: 3.5,
  baseSpeed: 22,
  maxAgeDays: [24, 38],
  nightGlowColor: 'rgba(255, 218, 128, 0.6)',
  description:
    '朱橙色の丸い甲殻と白い押し角を持つ甲虫型ロボット。苔地から小さな苔玉を丸めて石畳の上を転がし、新しい緑の寝床を少しずつ広げていく。',
  undiscoveredHint: '苔むした一角の近くで、丸い緑の玉をせっせと転がす赤い甲殻機が見られるという。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    // Check if currently rolling a moss_ball object
    const heldBallId = typeof bot.memory.ballId === 'string' ? bot.memory.ballId : null;
    const heldBall = heldBallId ? ctx.objects.find((o) => o.id === heldBallId && o.kind === 'moss_ball') : null;

    if (heldBall) {
      bot.statusText = '丸めた苔玉を石畳の上で転がし中';
      bot.animFrame = 2;
      wander(bot, this.baseSpeed * 0.78, this.habitat, ctx, 90);
      heldBall.x = bot.x + bot.facing * 12;
      heldBall.y = bot.y + 2;
      heldBall.stage += ctx.dt * 0.25;

      if (heldBall.stage >= 3.2) {
        const planted = ctx.setMossAtPixel(heldBall.x, heldBall.y);
        ctx.removeObject(heldBall.id);
        bot.memory.ballId = '';
        if (planted && ctx.mossRatio < 0.34) {
          ctx.logDiary('苔玉コロガシ機が転がしてきた苔玉がほぐれ、石畳の隙間に柔らかな苔が根づいたようだ。', {
            dedupeKey: 'moss_planted',
          });
        }
      }
      return;
    }

    // Look for moss tile to craft a new moss ball (if moss isn't already overcrowded)
    if (ctx.mossRatio < 0.32 && bot.actionTimer <= 0) {
      const mossTile = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'moss', 16);
      if (mossTile) {
        bot.statusText = '苔玉の材料を集めに移動中';
        const arrived = moveToward(bot, mossTile.x, mossTile.y, this.baseSpeed, this.habitat, ctx, 10);
        stepAnim(bot, ctx.dt, 5.5);
        if (arrived) {
          const ball = ctx.spawnObject({
            kind: 'moss_ball',
            x: bot.x + bot.facing * 10,
            y: bot.y + 2,
            energy: 20,
            stage: 1,
            ttl: 65,
          });
          if (ball) {
            bot.memory.ballId = ball.id;
            bot.actionTimer = 14;
          }
        }
        return;
      }
    }

    bot.actionTimer = Math.max(0, bot.actionTimer - ctx.dt);
    bot.statusText = '日当たりのよい石畳を散策中';
    wander(bot, this.baseSpeed, this.habitat, ctx, 110);
    stepAnim(bot, ctx.dt, 5);
  },
};
