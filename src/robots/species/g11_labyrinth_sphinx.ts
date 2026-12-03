import { moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';
import { CORE_X, CORE_Y } from '../../world/sanctuaryMap';

export const g11LabyrinthSphinx: SpeciesDefinition = {
  id: 'g11_labyrinth_sphinx',
  codePrefix: 'SPH',
  dexNumber: 41,
  name: '守護スフィンクス機',
  subtitle: '大型・中央聖域結界の主',
  tier: 'large',
  habitat: 'land',
  frameWidth: 46,
  frameHeight: 40,
  shadowRx: 18.5,
  shadowRy: 6.2,
  baseSpeed: 12,
  maxAgeDays: [48, 75],
  nightGlowColor: 'rgba(170, 248, 255, 0.85)',
  description:
    '真紅と黄金のネメス頭巾を戴いた白亜の獅子型スフィンクス機。中央の古代コア周辺を縄張りとして悠然と鎮座し、周期的に放つ碧金の守護波動で周囲のロボットたちの過熱や経年摩耗を防ぎ守る。',
  undiscoveredHint: '古代コアの周りが賑わうと、黄金と深紅の頭巾をまとった誇り高い獅子型の守護機が鎮座するという。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 14;

    const guardTimer = typeof bot.memory.guardTimer === 'number' ? bot.memory.guardTimer : 0;
    if (guardTimer > 0) {
      bot.memory.guardTimer = guardTimer - ctx.dt;
      bot.animFrame = guardTimer % 6 < 1.2 ? 2 : 0;
      bot.statusText = '古代コアの傍らに鎮座して守護結界を展開中';

      bot.actionTimer -= ctx.dt;
      if (bot.actionTimer <= 0) {
        bot.actionTimer = 7.5;
        ctx.emitEffect({
          x: bot.x,
          y: bot.y - 4,
          kind: 'pulse_cyan',
          maxAge: 1.2,
          radius: 46,
          color: 'rgba(155, 238, 250, 0.6)',
        });
        for (const other of ctx.robots) {
          if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 95) {
            other.heat = Math.max(6, other.heat - 18);
            other.ageDays = Math.max(0, other.ageDays - 0.9);
          }
        }
      }
      return;
    }

    // Patrol near central sanctuary plaza (around CORE_X, CORE_Y)
    const distFromCore = Math.hypot(bot.x - CORE_X, bot.y - CORE_Y);
    if (distFromCore > 135) {
      bot.statusText = '中央の古代コア広場へ威風堂々と帰還中';
      moveToward(bot, CORE_X, CORE_Y, this.baseSpeed, 'land', ctx, 48);
      stepAnim(bot, ctx.dt, 2.5);
      return;
    }

    if (ctx.rng() < ctx.dt * 0.14) {
      bot.memory.guardTimer = 14 + ctx.rng() * 8;
      return;
    }

    bot.statusText = '中央広場の四方を静かに見守り歩行中';
    wander(bot, this.baseSpeed, 'land', ctx, 85);
    stepAnim(bot, ctx.dt, 2.3);
  },
};
