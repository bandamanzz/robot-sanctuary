import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const p01RainParasol: SpeciesDefinition = {
  id: 'p01_rain_parasol',
  codePrefix: 'UMB',
  dexNumber: 33,
  name: '雨傘カササシ機',
  subtitle: '現象連動・雨天来訪型',
  tier: 'phenomenon',
  habitat: 'land',
  frameWidth: 28,
  frameHeight: 30,
  shadowRx: 9,
  shadowRy: 3.4,
  baseSpeed: 20,
  maxAgeDays: [10, 18],
  nightGlowColor: 'rgba(255, 224, 112, 0.72)',
  preferredWeather: ['rain'],
  description:
    'カナリア色のレインコートに真っ赤な和傘を携えた来訪機。にわか雨が降り始めるとどこからともなく現れ、赤い傘をくるくると回しながら周囲の小型機に雨宿りの影を貸してくれる。',
  undiscoveredHint: '石畳をしっとりと濡らす「にわか雨」の日だけ、赤い傘を広げて歩く影が現れるらしい。',
  updateBehavior(bot, ctx) {
    bot.memory.likesRain = true;
    bot.energy = Math.min(100, bot.energy + ctx.dt * 3);
    bot.heat = Math.max(5, bot.heat - ctx.dt * 10);

    if (ctx.weather !== 'rain') {
      // Fold umbrella and prepare to depart gracefully once sky clears
      bot.animFrame = 3;
      bot.statusText = '雨上がりの空を見上げて傘をたたみ中';
      bot.stayRemaining = Math.min(bot.stayRemaining ?? 6, 5);
      wander(bot, this.baseSpeed * 0.75, 'land', ctx, 60);
      return;
    }

    // Cool and comfort nearby bots sheltering under its umbrella
    for (const other of ctx.robots) {
      if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 34) {
        other.heat = Math.max(5, other.heat - ctx.dt * 14);
        other.energy = Math.min(100, other.energy + ctx.dt * 3.5);
      }
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 4.5 + ctx.rng() * 3;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - 6,
        kind: 'ripple',
        maxAge: 0.8,
        radius: 18,
        color: 'rgba(255, 195, 110, 0.45)',
      });
    } else if (bot.actionTimer < 3.6) {
      stepAnim(bot, ctx.dt, 4.5);
    }

    bot.statusText = '赤い傘を広げて雨粒の音を楽しみ中';
    wander(bot, this.baseSpeed, 'land', ctx, 100);
  },
};
