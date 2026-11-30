import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const g09SunChariot: SpeciesDefinition = {
  id: 'g09_sun_chariot',
  codePrefix: 'HEL',
  dexNumber: 39,
  name: '太陽戦車機',
  subtitle: '大型・人工日輪巡航の主',
  tier: 'large',
  habitat: 'land',
  frameWidth: 46,
  frameHeight: 40,
  shadowRx: 18,
  shadowRy: 6,
  baseSpeed: 19,
  maxAgeDays: [44, 68],
  nightGlowColor: 'rgba(255, 224, 96, 0.94)',
  description:
    '純白と黄金の二輪戦車の上に、8本の光条を放つ人工太陽ディスクを掲げた大型機。広場を軽快に駆け抜けながら昼間のような温かな日差しを周囲へ振りまき、夜間でも日向プリズム機の花弁を開花させる。',
  undiscoveredHint: '光とエネルギーに満ちた箱庭の広場を、輝く太陽の円盤を掲げて走る黄金の戦車が現れるという。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 36;

    // Radiate warm artificial sunlight energizing all nearby bots!
    for (const other of ctx.robots) {
      if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 68) {
        other.energy = Math.min(100, other.energy + ctx.dt * 6.5);
        if (other.speciesId === 'm06_prism_basker') {
          other.animFrame = 2;
          other.statusText = '太陽戦車機の日輪を浴びて集光開花中';
        }
      }
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 7 + ctx.rng() * 5;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x - bot.facing * 3,
        y: bot.y - 12,
        kind: 'pulse_gold',
        maxAge: 1.0,
        radius: 44,
        color: 'rgba(255, 214, 84, 0.65)',
      });
    } else {
      stepAnim(bot, ctx.dt, 4.2);
    }

    bot.statusText = '眩い人工日輪を掲げて石畳の回廊を巡航中';
    wander(bot, this.baseSpeed, 'land', ctx, 175);
  },
};
