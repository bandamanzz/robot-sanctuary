import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const p05StarSweeper: SpeciesDefinition = {
  id: 'p05_star_sweeper',
  codePrefix: 'STR',
  dexNumber: 37,
  name: '星屑回収機',
  subtitle: '現象連動・流星微粒子採集型',
  tier: 'phenomenon',
  habitat: 'land',
  frameWidth: 26,
  frameHeight: 26,
  shadowRx: 9,
  shadowRy: 3.2,
  baseSpeed: 26,
  maxAgeDays: [10, 18],
  nightGlowColor: 'rgba(255, 224, 118, 0.8)',
  preferredWeather: ['meteor_shower', 'part_fall'],
  description:
    '純白のローバー車体にオレンジ色のパラボラ捕集網を掲げた天体採集機。流星群の夜や謎のパーツ落下が起きた際に駆けつけ、空からこぼれ落ちる微細な星の欠片を受け止めては小さな歯車や結晶を残していく。',
  undiscoveredHint: '「流星群」や「謎のパーツ落下」が起きたとき、丸い網を空へ掲げて走り回る白いローバーが現れる。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 15;

    if (ctx.weather !== 'meteor_shower' && ctx.weather !== 'part_fall') {
      bot.statusText = '集めた星屑を格納して帰還準備中';
      bot.stayRemaining = Math.min(bot.stayRemaining ?? 5, 4.5);
      wander(bot, this.baseSpeed * 0.8, 'land', ctx, 70);
      return;
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 7 + ctx.rng() * 5;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - 8,
        kind: 'spark',
        maxAge: 0.75,
        radius: 16,
        color: 'rgba(255, 232, 130, 0.85)',
      });
      if (ctx.objects.length < 48 && ctx.rng() < 0.65) {
        ctx.spawnObject({
          kind: ctx.rng() < 0.5 ? 'energy_crystal' : 'ancient_part_gear',
          x: bot.x - bot.facing * 10,
          y: bot.y,
          energy: 90,
          stage: 2,
          ttl: 180,
        });
      }
    } else {
      stepAnim(bot, ctx.dt, 6);
    }

    bot.statusText = '空を見上げて舞い落ちる星屑をパラボラ網で捕集中';
    wander(bot, this.baseSpeed, 'land', ctx, 135);
  },
};
