import { handleCommonNeeds, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m12CrystalMiner: SpeciesDefinition = {
  id: 'm12_crystal_miner',
  codePrefix: 'MNR',
  dexNumber: 22,
  name: '結晶採掘モグラ機',
  subtitle: '中型・乾燥岩盤掘削型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 26,
  frameHeight: 22,
  shadowRx: 10,
  shadowRy: 3.3,
  baseSpeed: 20,
  maxAgeDays: [28, 44],
  nightGlowColor: 'rgba(180, 245, 255, 0.72)',
  description:
    '山吹色の重装甲フードにマゼンタ色の螺旋ドリル鼻を備えたモグラ型探査機。水門が閉じて露出した水路底や石畳の亀裂を好み、地中から小さなエネルギー結晶の欠片を掘り当ててくる。',
  undiscoveredHint: '水門を閉じて乾いた水路底が広がると、ドリル鼻のモグラ機が結晶を掘り起こしに現れる。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const dryBed = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'dry_canal', 18);
    if (dryBed && bot.actionTimer <= 0) {
      bot.statusText = '乾いた水路底の鉱脈へ向かって移動中';
      const arrived = moveToward(bot, dryBed.x, dryBed.y, this.baseSpeed, 'land', ctx, 10);
      if (arrived) {
        bot.animFrame = 2;
        bot.actionTimer = 30 + ctx.rng() * 16;
        if (ctx.objects.filter((o) => o.kind === 'energy_crystal').length < 8) {
          ctx.spawnObject({
            kind: 'energy_crystal',
            x: bot.x + bot.facing * 10,
            y: bot.y,
            energy: 95,
            stage: 2,
            ttl: 190,
          });
          ctx.emitEffect({
            x: bot.x + bot.facing * 10,
            y: bot.y,
            kind: 'spark',
            maxAge: 0.7,
            radius: 14,
            color: 'rgba(255, 224, 110, 0.85)',
          });
          ctx.logDiary('結晶採掘モグラ機が乾いた水路底をコツコツと掘り進め、透き通ったエネルギー結晶を掘り当てたようだ。', {
            dedupeKey: 'miner_dig',
          });
        }
      } else {
        stepAnim(bot, ctx.dt, 5.5);
      }
      return;
    }

    bot.actionTimer = Math.max(0, bot.actionTimer - ctx.dt);
    bot.statusText = 'ヘッドライトを灯して地質の響きを探査中';
    wander(bot, this.baseSpeed, 'land', ctx, 105);
    stepAnim(bot, ctx.dt, 5);
  },
};
