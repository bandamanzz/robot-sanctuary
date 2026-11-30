import { handleCommonNeeds, ignoreTargetTemporarily, isTargetIgnored, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m03PulseCharger: SpeciesDefinition = {
  id: 'm03_pulse_charger',
  codePrefix: 'PLS',
  dexNumber: 13,
  name: '寄り添い給電機',
  subtitle: '中型・無線給電共生型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 24,
  frameHeight: 26,
  shadowRx: 8,
  shadowRy: 3,
  baseSpeed: 24,
  maxAgeDays: [26, 42],
  nightGlowColor: 'rgba(255, 196, 110, 0.72)',
  description:
    '白磁のような鐘型ボディに真紅のコアと金色の誘導リングを備えた共生機。電力の減った他種族を見つけるとそっと寄り添い、温かな電磁パルスで充電を分け与える。',
  undiscoveredHint: 'エネルギーの減った機体が多いとき、白い鐘のような優しい機体が助けに現れるという。',
  updateBehavior(bot, ctx) {
    if (ctx.timePhase === 'day') {
      bot.energy = Math.min(100, bot.energy + ctx.dt * 2.8);
    }
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const hungryTarget = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) =>
        !isTargetIgnored(bot, other.id) &&
        other.speciesId !== 'm03_pulse_charger' &&
        other.energy < 68,
      210
    );

    if (hungryTarget && bot.energy > 34) {
      bot.statusText = `${hungryTarget.uid} へ寄り添って給電中`;
      const near = moveToward(bot, hungryTarget.x, hungryTarget.y, this.baseSpeed * 1.08, this.habitat, ctx, 26);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, hungryTarget.id, 12);
      } else {
        if (near || Math.hypot(hungryTarget.x - bot.x, hungryTarget.y - bot.y) <= 34) {
          bot.animFrame = 2;
          hungryTarget.energy = Math.min(100, hungryTarget.energy + ctx.dt * 22);
          bot.energy = Math.max(25, bot.energy - ctx.dt * 4.5);
          hungryTarget.emote = 'heart';
          hungryTarget.emoteTimer = 0.6;

          bot.actionTimer -= ctx.dt;
          if (bot.actionTimer <= 0) {
            bot.actionTimer = 1.1;
            ctx.emitEffect({
              x: bot.x,
              y: bot.y - 4,
              kind: 'pulse_gold',
              maxAge: 0.85,
              radius: 28,
              color: 'rgba(255, 198, 74, 0.55)',
            });
            ctx.logDiary(`寄り添い給電機が疲れた機体（${hungryTarget.uid}）の隣に佇み、金色のリングから静かに電力を分け与えている。`, {
              dedupeKey: 'pulse_charge',
            });
          }
        } else {
          stepAnim(bot, ctx.dt, 5);
        }
        return;
      }
    }

    bot.statusText = '困っている機体がいないか見回り中';
    wander(bot, this.baseSpeed * 0.9, this.habitat, ctx, 115);
    stepAnim(bot, ctx.dt, 4.5);
  },
};
