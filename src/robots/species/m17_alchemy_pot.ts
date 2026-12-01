import { handleCommonNeeds, ignoreTargetTemporarily, isTargetIgnored, moveToward, stepAnim, visitSynergyFacility, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m17AlchemyPot: SpeciesDefinition = {
  id: 'm17_alchemy_pot',
  codePrefix: 'ALC',
  dexNumber: 27,
  name: '錬金ツボ機',
  subtitle: '中型・植生結晶調合型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 26,
  frameHeight: 26,
  shadowRx: 9.5,
  shadowRy: 3.4,
  baseSpeed: 18,
  maxAgeDays: [27, 44],
  nightGlowColor: 'rgba(255, 178, 214, 0.72)',
  description:
    '琥珀オレンジ色の丸壺ボディから桃色の泡をぷくぷくと湧き立たせる錬金術ロボット。古くなった発光草や余った苔玉をお腹の釜でコトコト煮込み、純度の高いエネルギー結晶へと再精製する。',
  undiscoveredHint: '発光草や苔玉のそばで、ピンク色の泡をぷくぷくさせながら結晶を調合する丸壺型の機体がいる。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const ingredient = ctx.findNearestObject(
      bot.x,
      bot.y,
      (o) =>
        !isTargetIgnored(bot, o.id) &&
        ((o.kind === 'glow_herb' && o.ttl < 65) || o.kind === 'ancient_part_stone'),
      195
    );

    if (ingredient && bot.actionTimer <= 0 && ctx.objects.filter((o) => o.kind === 'energy_crystal').length < 9) {
      bot.statusText = '調合素材の草花や鉱石片を集めに移動中';
      const near = moveToward(bot, ingredient.x, ingredient.y, this.baseSpeed, 'land', ctx, 16);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, ingredient.id, 14);
      } else {
        if (near) {
          bot.animFrame = 2;
          ctx.removeObject(ingredient.id);
          bot.actionTimer = 24 + ctx.rng() * 12;
          ctx.spawnObject({
            kind: 'energy_crystal',
            x: bot.x,
            y: bot.y,
            energy: 110,
            stage: 2,
            ttl: 200,
          });
          ctx.emitEffect({
            x: bot.x,
            y: bot.y - 6,
            kind: 'pulse_gold',
            maxAge: 0.9,
            radius: 24,
            color: 'rgba(255, 170, 210, 0.75)',
          });
          ctx.logDiary('錬金ツボ機が桃色の泡をぷくぷくと揺らし、集めた素材から透き通るエネルギー結晶を錬成した。', {
            dedupeKey: 'alchemy_brew',
          });
        } else {
          stepAnim(bot, ctx.dt, 5);
        }
        return;
      }
    }

    bot.actionTimer = Math.max(0, bot.actionTimer - ctx.dt);
    if (
      visitSynergyFacility(
        bot,
        'moss_nursery',
        this.baseSpeed,
        'land',
        ctx,
        '発光草の苗床へ胞子素材を受け取りに移動中',
        '発光草の苗床のそばで結晶の元をコトコト調合中',
        7.5,
        20
      )
    ) {
      return;
    }
    bot.statusText = '釜の泡をコトコト鳴らしながら素材探し中';
    wander(bot, this.baseSpeed, 'land', ctx, 95);
    stepAnim(bot, ctx.dt, 4.5);
  },
};
