import { moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const p04DawnDewcatcher: SpeciesDefinition = {
  id: 'p04_dawn_dewcatcher',
  codePrefix: 'DEW',
  dexNumber: 36,
  name: '朝露採取機',
  subtitle: '現象連動・払暁朝露採集型',
  tier: 'phenomenon',
  habitat: 'hover',
  frameWidth: 28,
  frameHeight: 24,
  shadowRx: 8.5,
  shadowRy: 2.8,
  baseSpeed: 24,
  maxAgeDays: [8, 14],
  nightGlowColor: 'rgba(255, 214, 150, 0.78)',
  description:
    '薔薇色と純白の透き通るような大翅を広げ、胸の下に黄金色のガラス瓶を抱えた蛾型の浮遊機。夜が明けるわずかな「朝明け」の刻にのみ舞い降り、苔の上の清らかな朝露を集めては陽が高くなる前に去っていく。',
  undiscoveredHint: '夜が明けて間もない「朝明け」の時間帯にだけ、苔庭の上を舞う美しい翅の機体が目撃されている。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 8;
    bot.hopZ = 7 + Math.sin(bot.animTimer * 3.0) * 2.5;

    if (ctx.timePhase !== 'dawn') {
      bot.animFrame = 3;
      bot.statusText = '朝陽が高くなる前に露の小瓶を抱えて帰還中';
      bot.stayRemaining = Math.min(bot.stayRemaining ?? 4, 3.5);
      wander(bot, this.baseSpeed * 1.1, 'hover', ctx, 80);
      return;
    }

    const moss = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'moss', 20);
    if (moss && bot.actionTimer <= 0) {
      bot.statusText = '朝明けの苔葉からきらめく朝露を採取中';
      const arrived = moveToward(bot, moss.x, moss.y, this.baseSpeed, 'hover', ctx, 10);
      stepAnim(bot, ctx.dt, 7);
      if (arrived) {
        bot.animFrame = 2;
        bot.actionTimer = 5 + ctx.rng() * 3;
        ctx.emitEffect({
          x: moss.x,
          y: moss.y,
          kind: 'pulse_cyan',
          maxAge: 0.85,
          radius: 18,
          color: 'rgba(180, 248, 240, 0.65)',
        });
      }
      return;
    }

    bot.actionTimer = Math.max(0, bot.actionTimer - ctx.dt);
    bot.statusText = '薄明の空気を羽ばたいて次の苔庭を探索中';
    wander(bot, this.baseSpeed, 'hover', ctx, 130);
    stepAnim(bot, ctx.dt, 6.5);
  },
};
