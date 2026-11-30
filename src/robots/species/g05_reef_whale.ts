import { moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const g05ReefWhale: SpeciesDefinition = {
  id: 'g05_reef_whale',
  codePrefix: 'WHL',
  dexNumber: 29,
  name: '水路クジラ機',
  subtitle: '大型・水盆巡航噴水の主',
  tier: 'large',
  habitat: 'water',
  frameWidth: 48,
  frameHeight: 36,
  shadowRx: 18,
  shadowRy: 6,
  baseSpeed: 15,
  maxAgeDays: [44, 68],
  nightGlowColor: 'rgba(255, 218, 138, 0.78)',
  description:
    '白磁と珊瑚橙の装甲に丸窓の灯りを並べたクジラ型の大型水棲機。水門が開いて満たされた広い水盆を悠々と泳ぎ、背中の噴気孔から涼やかな冷却ミストを吹き上げて周囲の熱を鎮める。',
  undiscoveredHint: '水門を開いて広い池を満たしておくと、白いクジラのような巨大な水棲機が悠々と泳ぎ始めるという。',
  updateBehavior(bot, ctx) {
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.6);
    bot.heat = 8;

    if (!ctx.isWalkableFor(bot.x, bot.y, 'water')) {
      const basin = ctx.findNearestTile(
        bot.x,
        bot.y,
        (t) => t === 'basin_water' || t === 'canal_water',
        55
      );
      if (basin) {
        bot.statusText = '満ちている水盆へ向かって移動中';
        moveToward(bot, basin.x, basin.y, this.baseSpeed * 1.15, 'amphibious', ctx, 8);
      }
      return;
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 7.5 + ctx.rng() * 5;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x + bot.facing * 8,
        y: bot.y - 12,
        kind: 'pulse_cyan',
        maxAge: 1.1,
        radius: 34,
        color: 'rgba(160, 234, 250, 0.6)',
      });
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 85) {
          other.heat = Math.max(6, other.heat - 20);
        }
      }
      ctx.logDiary('水路クジラ機が広い水盆で潮を吹くように涼やかなミストを噴き上げ、水辺の機体たちを心地よく冷やした。', {
        dedupeKey: 'whale_spout',
      });
    } else {
      stepAnim(bot, ctx.dt, 2.4);
    }

    bot.statusText = '満たされた水盆を悠々と遊泳巡航中';
    wander(bot, this.baseSpeed, 'water', ctx, 140);
  },
};
