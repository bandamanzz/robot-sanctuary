import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const p02StormRod: SpeciesDefinition = {
  id: 'p02_storm_rod',
  codePrefix: 'TSL',
  dexNumber: 34,
  name: '避雷針ストライダー機',
  subtitle: '現象連動・磁気嵐集電型',
  tier: 'phenomenon',
  habitat: 'land',
  frameWidth: 28,
  frameHeight: 34,
  shadowRx: 9.5,
  shadowRy: 3.4,
  baseSpeed: 21,
  maxAgeDays: [10, 18],
  nightGlowColor: 'rgba(255, 160, 224, 0.85)',
  preferredWeather: ['magnetic_storm'],
  description:
    '白とビビッドオレンジの碍子リングを重ね、頭頂に三叉の黄金避雷針を頂く3脚機。磁気嵐が発生すると現れ、空間に満ちる過剰な電磁ノイズを吸い集めて清らかなエネルギー結晶へと変換する。',
  undiscoveredHint: 'すべての機体のアンテナが瞬く「磁気嵐」の最中にだけ、避雷針を光らせて歩く3脚機が来訪する。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 20;

    if (ctx.weather !== 'magnetic_storm') {
      bot.animFrame = 3;
      bot.statusText = '磁気嵐の収束を見届けて帰還準備中';
      bot.stayRemaining = Math.min(bot.stayRemaining ?? 5, 4.5);
      wander(bot, this.baseSpeed * 0.7, 'land', ctx, 60);
      return;
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 8 + ctx.rng() * 5;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - 10,
        kind: 'pulse_gold',
        maxAge: 0.9,
        radius: 34,
        color: 'rgba(255, 130, 200, 0.65)',
      });
      // Soothe magnetic sparks & recharge nearby bots, plus condense a crystal!
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 80) {
          other.energy = Math.min(100, other.energy + 16);
          other.emote = 'none';
        }
      }
      if (ctx.objects.filter((o) => o.kind === 'energy_crystal').length < 8) {
        ctx.spawnObject({
          kind: 'energy_crystal',
          x: bot.x + bot.facing * 12,
          y: bot.y,
          energy: 100,
          stage: 2,
          ttl: 180,
        });
        ctx.logDiary('避雷針ストライダー機が磁気嵐の奔流を三叉アンテナへ集め、足元に輝くエネルギー結晶を生み出した。', {
          dedupeKey: 'storm_rod_crystal',
        });
      }
    } else {
      stepAnim(bot, ctx.dt, 5.5, [0, 1]);
    }

    bot.statusText = '三叉の避雷針で磁気嵐の静電気を吸収中';
    wander(bot, this.baseSpeed, 'land', ctx, 120);
  },
};
