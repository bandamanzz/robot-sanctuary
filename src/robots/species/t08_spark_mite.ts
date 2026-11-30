import { handleCommonNeeds, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t08SparkMite: SpeciesDefinition = {
  id: 't08_spark_mite',
  codePrefix: 'SPK',
  dexNumber: 8,
  name: '帯電ダニ機',
  subtitle: '極小・結晶共振増幅型',
  tier: 'tiny',
  habitat: 'land',
  frameWidth: 14,
  frameHeight: 14,
  shadowRx: 4.2,
  shadowRy: 1.8,
  baseSpeed: 29,
  maxAgeDays: [15, 25],
  nightGlowColor: 'rgba(255, 232, 90, 0.72)',
  description:
    '山吹色の菱形ボディに真紅の二股電極を持つ極小機。エネルギー結晶の周囲をくるくると周回しながら微弱な静電気を交わし、結晶の自然減衰を穏やかに抑える働きを持つ。',
  undiscoveredHint: 'エネルギー結晶の足元をよく見ると、黄色い小さな機体がパチパチと火花を散らして回っている。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const crystal = ctx.findNearestObject(
      bot.x,
      bot.y,
      (o) => o.kind === 'energy_crystal' || o.kind === 'player_crystal' || o.kind.startsWith('relic_'),
      230
    );

    if (crystal) {
      const orbitDir = (bot.id.charCodeAt(bot.id.length - 1) % 2 === 0 ? 1 : -1) * 1.8;
      const angle = (typeof bot.memory.orbitAngle === 'number' ? bot.memory.orbitAngle : 0) + ctx.dt * orbitDir;
      bot.memory.orbitAngle = angle;

      const ox = crystal.x + Math.cos(angle) * 18;
      const oy = crystal.y + Math.sin(angle) * 13;
      moveToward(bot, ox, oy, this.baseSpeed * 1.1, 'land', ctx, 3);
      stepAnim(bot, ctx.dt, 8, [0, 2]);

      // Sustain crystal charge slightly!
      crystal.energy = Math.min(150, crystal.energy + ctx.dt * 1.1);
      bot.energy = Math.min(100, bot.energy + ctx.dt * 4);
      bot.statusText = '結晶の周りを回って静電エネルギーを増幅中';
      return;
    }

    bot.statusText = '帯電できる結晶を探して散策中';
    wander(bot, this.baseSpeed, 'land', ctx, 110);
    stepAnim(bot, ctx.dt, 7);
  },
};
