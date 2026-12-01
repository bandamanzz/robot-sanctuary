import { handleCommonNeeds, stepAnim, visitSynergyFacility, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m15SandHourglass: SpeciesDefinition = {
  id: 'm15_sand_hourglass',
  codePrefix: 'SND',
  dexNumber: 25,
  name: '砂時計瞑想機',
  subtitle: '中型・結晶時間保存型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 24,
  frameHeight: 28,
  shadowRx: 8.5,
  shadowRy: 3.1,
  baseSpeed: 17,
  maxAgeDays: [30, 48],
  nightGlowColor: 'rgba(255, 226, 130, 0.7)',
  description:
    '珊瑚色の柱と黄金の台座に挟まれた砂時計ボディを持つ静謐な計測機。内部の金砂が落ち切るたびに胴体をくるりと反転させ、周囲にある結晶や石塔の風化タイマーを巻き戻して長持ちさせる。',
  undiscoveredHint: '石塔や結晶の近くで、金色の砂をさらさらと落としながら静かに時を刻む砂時計型の機体がいる。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    if (
      visitSynergyFacility(
        bot,
        'star_observatory',
        this.baseSpeed,
        'land',
        ctx,
        '天体観測ドームへ星時同期に向かい中',
        '天体観測ドームの傍らで金砂の時刻を同調中',
        7.0,
        20
      )
    ) {
      return;
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 11 + ctx.rng() * 6;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - 6,
        kind: 'pulse_cyan',
        maxAge: 1.0,
        radius: 32,
        color: 'rgba(255, 224, 130, 0.55)',
      });
      // Extend TTL of nearby temporary crystals, parts, herbs, and stone towers!
      let preserved = 0;
      for (const obj of ctx.objects) {
        if (obj.ttl > 0 && Math.hypot(obj.x - bot.x, obj.y - bot.y) < 85) {
          obj.ttl = Math.min(300, obj.ttl + 45);
          preserved++;
        }
      }
      if (preserved >= 2) {
        ctx.logDiary('砂時計瞑想機が黄金の砂を反転させると、周囲の石塔や発光草の輝きがみずみずしく蘇った。', {
          dedupeKey: 'hourglass_flip',
        });
      }
      bot.statusText = '金砂が落ち切った砂時計を反転して時を調律中';
      return;
    }

    bot.statusText = 'さらさらと金砂を落としながら静かに巡回中';
    wander(bot, this.baseSpeed, 'land', ctx, 95);
    stepAnim(bot, ctx.dt, 3.6);
  },
};
