import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const p06AuroraJelly: SpeciesDefinition = {
  id: 'p06_aurora_jelly',
  codePrefix: 'JLY',
  dexNumber: 47,
  name: '極光クラゲ機',
  subtitle: '現象連動・極光浮遊癒やし型',
  tier: 'phenomenon',
  habitat: 'hover',
  frameWidth: 28,
  frameHeight: 32,
  shadowRx: 8.5,
  shadowRy: 3.0,
  baseSpeed: 16,
  maxAgeDays: [10, 18],
  nightGlowColor: 'rgba(255, 190, 232, 0.9)',
  preferredWeather: ['aurora_night', 'crystal_bloom'],
  description:
    '薔薇色と白磁の傘から金と紅紫の光リボンをたなびかせるクラゲ型の空中浮遊機。「極光オーロラ」の夜や「結晶脈の開花」が訪れたときだけ空からふわりと舞い降り、幻想的な光の雫で箱庭中の機体を癒やす。',
  undiscoveredHint: '夜空に「極光オーロラ」が揺らめくとき、あるいは大地で「結晶脈の開花」が起きたときに空を漂うクラゲ機が現れる。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 8;
    bot.hopZ = 10 + Math.sin(bot.animTimer * 1.8) * 3.5;

    if (ctx.weather !== 'aurora_night' && ctx.weather !== 'crystal_bloom') {
      bot.statusText = 'オーロラの余韻とともに高い空へ帰還中';
      bot.stayRemaining = Math.min(bot.stayRemaining ?? 5, 4.5);
      wander(bot, this.baseSpeed, 'hover', ctx, 80);
      return;
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 5.5 + ctx.rng() * 3.5;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y,
        kind: 'pulse_cyan',
        maxAge: 1.1,
        radius: 34,
        color: 'rgba(255, 185, 230, 0.6)',
      });
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 75) {
          other.energy = Math.min(100, other.energy + 14);
          other.emote = 'heart';
          other.emoteTimer = 0.9;
        }
      }
    }

    bot.statusText = '光の触手リボンを揺らして空を夢見心地で漂泳中';
    wander(bot, this.baseSpeed, 'hover', ctx, 155);
    stepAnim(bot, ctx.dt, 2.8, [0, 1]);
  },
};
