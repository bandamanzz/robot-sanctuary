import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const g08ChronoPendulum: SpeciesDefinition = {
  id: 'g08_chrono_pendulum',
  codePrefix: 'CHR',
  dexNumber: 32,
  name: '大振り子時計機',
  subtitle: '大型・律動調律聖堂の主',
  tier: 'large',
  habitat: 'land',
  frameWidth: 40,
  frameHeight: 48,
  shadowRx: 15,
  shadowRy: 5.2,
  baseSpeed: 12,
  maxAgeDays: [48, 72],
  nightGlowColor: 'rgba(255, 196, 150, 0.78)',
  description:
    '白磁の聖堂のようなフレームに薔薇色のステンドコアと黄金の大振り子を備えた時計塔機。規則正しく揺れる振り子の調律波によって、周囲のロボットの摩耗を抑え、石塔の崩落を防ぐ。',
  undiscoveredHint: '多くのロボットが調和して暮らす広場に、黄金の大振り子を揺らす白い時計塔の主が現れる。',
  updateBehavior(bot, ctx) {
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.4);
    bot.heat = Math.max(8, bot.heat - ctx.dt * 2);

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 8.5 + ctx.rng() * 5;
      bot.animFrame = 2;
      bot.emote = 'note';
      bot.emoteTimer = 1.6;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - 8,
        kind: 'pulse_gold',
        maxAge: 1.2,
        radius: 42,
        color: 'rgba(255, 214, 128, 0.55)',
      });
      // Slow aging wear on nearby robots and refresh nearby stone towers!
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 75) {
          other.ageDays = Math.max(0, other.ageDays - 0.8);
        }
      }
      for (const obj of ctx.objects) {
        if (obj.kind === 'stone_tower' && Math.hypot(obj.x - bot.x, obj.y - bot.y) < 90) {
          obj.ttl = Math.max(obj.ttl, 220);
        }
      }
    } else {
      stepAnim(bot, ctx.dt, 1.8, [0, 1]);
    }

    bot.statusText = '黄金の大振り子を揺らして箱庭の律動を調律中';
    wander(bot, this.baseSpeed, 'land', ctx, 130);
  },
};
