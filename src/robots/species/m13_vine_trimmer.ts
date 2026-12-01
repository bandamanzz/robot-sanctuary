import { handleCommonNeeds, moveToward, stepAnim, visitSynergyFacility, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m13VineTrimmer: SpeciesDefinition = {
  id: 'm13_vine_trimmer',
  codePrefix: 'TRM',
  dexNumber: 23,
  name: '庭師ハサミ機',
  subtitle: '中型・植生剪定調律型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 26,
  frameHeight: 24,
  shadowRx: 9,
  shadowRy: 3.2,
  baseSpeed: 21,
  maxAgeDays: [27, 43],
  nightGlowColor: 'rgba(255, 224, 128, 0.6)',
  description:
    '日よけ帽のような白い皿を頭に乗せ、純白の大きな剪定バサミを構えたコーラル色の庭師ロボット。増えすぎた苔の端をチョキチョキと美しく整え、刈り取った葉をバイオ電力へと還元する。',
  undiscoveredHint: '苔庭が豊かに広がってくると、大きな白いハサミを持った庭師機が手入れにやってくる。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    if (
      visitSynergyFacility(
        bot,
        'moss_nursery',
        this.baseSpeed,
        'land',
        ctx,
        '発光草の苗床を手入れしに移動中',
        '発光草の苗床のガラス覆いと新芽を剪定中',
        6.5,
        22
      )
    ) {
      return;
    }

    const mossSpot = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'moss', 18);
    if (mossSpot && bot.actionTimer <= 0) {
      bot.statusText = '苔庭の縁を整えるため移動中';
      const near = moveToward(bot, mossSpot.x, mossSpot.y, this.baseSpeed, 'land', ctx, 10);
      if (near) {
        bot.animFrame = 2;
        bot.actionTimer = 14 + ctx.rng() * 10;
        bot.energy = Math.min(100, bot.energy + 18);
        // Only actually remove moss tile when mossRatio exceeds balanced threshold (> 0.21)
        if (ctx.mossRatio > 0.21) {
          ctx.trimMossAtPixel(mossSpot.x, mossSpot.y);
          ctx.logDiary('庭師ハサミ機が白い剪定バサミを軽やかに鳴らし、石畳へ張り出した苔の縁をきれいに整えた。', {
            dedupeKey: 'trimmer_snip',
          });
        }
      } else {
        stepAnim(bot, ctx.dt, 5.5);
      }
      return;
    }

    bot.actionTimer = Math.max(0, bot.actionTimer - ctx.dt);
    bot.statusText = '箱庭の緑のバランスを見回り中';
    wander(bot, this.baseSpeed, 'land', ctx, 100);
    stepAnim(bot, ctx.dt, 5);
  },
};
