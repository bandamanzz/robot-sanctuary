import { canTraverse, handleCommonNeeds, ignoreTargetTemporarily, isTargetIgnored, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t13MagnetTwins: SpeciesDefinition = {
  id: 't13_magnet_twins',
  codePrefix: 'MAG',
  dexNumber: 13,
  name: '双子磁石機',
  subtitle: '極小・双極ペア周回型',
  tier: 'tiny',
  habitat: 'land',
  frameWidth: 16,
  frameHeight: 14,
  shadowRx: 5,
  shadowRy: 2.0,
  baseSpeed: 29,
  maxAgeDays: [16, 27],
  nightGlowColor: 'rgba(255, 226, 128, 0.7)',
  description:
    '赤のN極と白金のS極に分かれたU字磁石型の極小機。同種の仲間を見つけると磁力で引き合ってペアになり、くるくると連星のようにダンスしながら微弱な誘導電力を生み出す。',
  undiscoveredHint: '赤と白の小さなU字磁石のような機体が2体ペアになってくるくる回っていることがある。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const partner = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) =>
        !isTargetIgnored(bot, other.id) &&
        other.speciesId === 't13_magnet_twins' &&
        other.carrierId === null,
      110
    );

    if (partner) {
      const d = Math.hypot(partner.x - bot.x, partner.y - bot.y);
      if (d > 26) {
        bot.statusText = `相棒の ${partner.uid} と磁力で引き寄せ合い中`;
        moveToward(bot, partner.x, partner.y, this.baseSpeed * 1.08, 'land', ctx, 18);
        if (bot.memory.unreachable === true) {
          ignoreTargetTemporarily(bot, partner.id, 12);
        } else {
          stepAnim(bot, ctx.dt, 7);
          return;
        }
      } else {
        // Binary pair dance around midpoint!
        const midX = (bot.x + partner.x) / 2;
        const midY = (bot.y + partner.y) / 2;
        const phase = (typeof bot.memory.pairAngle === 'number' ? bot.memory.pairAngle : 0) + ctx.dt * 2.6;
        bot.memory.pairAngle = phase;
        const offset = bot.id < partner.id ? 0 : Math.PI;
        const dx = midX + Math.cos(phase + offset) * 11;
        const dy = midY + Math.sin(phase + offset) * 9;
        if (canTraverse(dx, dy, 'land', ctx)) {
          moveToward(bot, dx, dy, this.baseSpeed, 'land', ctx, 2);
        }
        bot.animFrame = 2;
        bot.energy = Math.min(100, bot.energy + ctx.dt * 3.5);
        bot.statusText = `${partner.uid} と双極スピンダンスで発電中`;
        if (ctx.rng() < ctx.dt * 0.015) {
          ctx.logDiary('2体の双子磁石機がN極とS極を向け合い、石畳の上で連星のように息の合ったダンスを踊っている。', {
            dedupeKey: 'magnet_dance',
          });
        }
        return;
      }
    }

    bot.statusText = '磁力の合うペア相手を探して探索中';
    wander(bot, this.baseSpeed, 'land', ctx, 115);
    stepAnim(bot, ctx.dt, 6.5);
  },
};
