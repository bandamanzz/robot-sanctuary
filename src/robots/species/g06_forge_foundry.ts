import { moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const g06ForgeFoundry: SpeciesDefinition = {
  id: 'g06_forge_foundry',
  codePrefix: 'FRG',
  dexNumber: 30,
  name: '移動熔炉機',
  subtitle: '大型・資源精錬鋳造の主',
  tier: 'large',
  habitat: 'land',
  frameWidth: 46,
  frameHeight: 40,
  shadowRx: 18,
  shadowRy: 6,
  baseSpeed: 12,
  maxAgeDays: [45, 68],
  nightGlowColor: 'rgba(255, 168, 72, 0.86)',
  description:
    '深紅の重装甲と白いクレーン牙、お腹に赤々と燃える精錬炉を備えたマンモス型の大型機。箱庭に散らばった古い歯車や石材パーツを炉に収め、新たな中型・極小ロボットを鋳造して送り出す。',
  undiscoveredHint: '古代パーツが豊富にある安定した箱庭に、お腹に赤い炉を灯した重厚な鋳造の主が現れる。',
  updateBehavior(bot, ctx) {
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.4);
    bot.heat = 42;

    const scrap = ctx.findNearestObject(
      bot.x,
      bot.y,
      (o) => o.kind === 'ancient_part_gear' || o.kind === 'ancient_part_stone',
      220
    );

    if (scrap && ctx.robots.length < 48) {
      bot.statusText = '落ちている古代パーツを回収しに前進中';
      const near = moveToward(bot, scrap.x, scrap.y, this.baseSpeed * 1.08, 'land', ctx, 18);
      if (near) {
        bot.animFrame = 2;
        ctx.removeObject(scrap.id);
        const craftPool = [
          'm01_moss_roller',
          'm02_cairn_builder',
          'm05_mend_wrench',
          'm11_chimney_cooler',
          't01_march_ant',
          't04_crumb_sweeper',
        ];
        const chosen = craftPool[Math.floor(ctx.rng() * craftPool.length)];
        const minted = ctx.spawnRobot(chosen, bot.x + bot.facing * 16, bot.y + 6);
        if (minted) {
          ctx.emitEffect({
            x: bot.x,
            y: bot.y - 4,
            kind: 'pulse_gold',
            maxAge: 1.0,
            radius: 30,
            color: 'rgba(255, 170, 64, 0.75)',
          });
          ctx.logDiary(`移動熔炉機のお腹の炉が温かく輝き、回収した古代パーツから真新しい機体（${minted.uid}）が誕生した。`, {
            dedupeKey: 'forge_mint',
          });
        }
      } else {
        stepAnim(bot, ctx.dt, 2.5);
      }
      return;
    }

    bot.statusText = '温かい精錬炉を鳴らしながら広場を巡回中';
    wander(bot, this.baseSpeed, 'land', ctx, 145);
    stepAnim(bot, ctx.dt, 2.2);
  },
};
