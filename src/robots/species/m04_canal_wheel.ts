import { moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m04CanalWheel: SpeciesDefinition = {
  id: 'm04_canal_wheel',
  codePrefix: 'WHL',
  dexNumber: 14,
  name: '水路水車機',
  subtitle: '中型・水流回転発電型',
  tier: 'medium',
  habitat: 'amphibious',
  frameWidth: 26,
  frameHeight: 24,
  shadowRx: 10,
  shadowRy: 3.6,
  baseSpeed: 18,
  maxAgeDays: [28, 44],
  nightGlowColor: 'rgba(255, 224, 110, 0.65)',
  description:
    '橙色の水陸両用フレームの中央に、大きなレモン色の水車羽根を抱えた発電機。水門が開いて流れる水路の中へ自ら歩いて入り、脚を固定して水車を回しながらエネルギー結晶を生み出す。',
  undiscoveredHint: '水門を開いて水路に流れを作ると、黄色い水車を背負った機体が水の中へ入って回り始めるらしい。',
  updateBehavior(bot, ctx) {
    const tile = ctx.getTileAtPixel(bot.x, bot.y);
    const inWater = tile === 'canal_water' || tile === 'basin_water' || tile === 'sluice_open';

    const shiftTimer = typeof bot.memory.shiftTimer === 'number' ? bot.memory.shiftTimer : 0;
    if (shiftTimer > 0) {
      bot.memory.shiftTimer = shiftTimer - ctx.dt;
      bot.statusText = 'より流れの良い水路ポイントへ移動中';
      wander(bot, this.baseSpeed * 0.85, 'amphibious', ctx, 65);
      stepAnim(bot, ctx.dt, 4.5);
      return;
    }

    if (inWater) {
      bot.heat = Math.max(6, bot.heat - ctx.dt * 9);
      bot.energy = Math.min(100, bot.energy + ctx.dt * 6);
      stepAnim(bot, ctx.dt, tile === 'canal_water' ? 8 : 5);
      bot.statusText = '水路の流れを受けて水車をカラカラ回し発電中';

      bot.actionTimer -= ctx.dt;
      if (bot.actionTimer <= 0) {
        bot.actionTimer = 34 + ctx.rng() * 16;
        bot.animFrame = 2;
        ctx.emitEffect({
          x: bot.x,
          y: bot.y + 2,
          kind: 'ripple',
          maxAge: 1.0,
          radius: 18,
          color: 'rgba(140, 215, 235, 0.55)',
        });
        const crystalCount = ctx.objects.filter((o) => o.kind === 'energy_crystal').length;
        if (crystalCount < 8) {
          const bank = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'stone' || t === 'plaza', 6);
          if (bank) {
            ctx.spawnObject({
              kind: 'energy_crystal',
              x: bank.x,
              y: bank.y,
              energy: 85,
              stage: 2,
              ttl: 180,
            });
            ctx.logDiary('水路で回転していた水車機が水流の力を蓄え、岸辺に小さなエネルギー結晶を結晶化させた。', {
              dedupeKey: 'wheel_crystal',
            });
          }
        }
      }

      if (ctx.rng() < ctx.dt * 0.025) {
        bot.memory.shiftTimer = 3.5;
      }
      return;
    }

    const waterSpot = ctx.findNearestTile(
      bot.x,
      bot.y,
      (t) => t === 'canal_water' || t === 'basin_water',
      36
    );
    if (waterSpot) {
      bot.statusText = '発電に適した水流を探して水路へ移動中';
      moveToward(bot, waterSpot.x, waterSpot.y, this.baseSpeed, 'amphibious', ctx, 6);
      stepAnim(bot, ctx.dt, 4);
      return;
    }

    bot.statusText = '水門が開くのを待ちながら待機巡回中';
    wander(bot, this.baseSpeed * 0.8, 'amphibious', ctx, 80);
    stepAnim(bot, ctx.dt, 3.5);
  },
};
