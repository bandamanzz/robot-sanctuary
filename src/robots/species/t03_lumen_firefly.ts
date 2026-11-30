import { moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t03LumenFirefly: SpeciesDefinition = {
  id: 't03_lumen_firefly',
  codePrefix: 'LUX',
  dexNumber: 3,
  name: '夜光ホタル機',
  subtitle: '極小・夜間趨光浮遊型',
  tier: 'tiny',
  habitat: 'hover',
  frameWidth: 14,
  frameHeight: 14,
  shadowRx: 4.5,
  shadowRy: 1.8,
  baseSpeed: 30,
  maxAgeDays: [15, 25],
  nightGlowColor: 'rgba(255, 224, 96, 0.92)',
  description:
    '乳白色の小さな翅と琥珀色の発光器を備えた極小ドローン。昼間は苔の葉陰で静かに羽を休め、日が傾くとふわりと浮かび上がって結晶や提灯の明かりへ集まる。',
  undiscoveredHint: '夜になると、結晶や明かりのまわりに小さな金色の光が集まって舞うという。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;

    // Daytime rest on cool moss
    if (ctx.timePhase === 'day') {
      const mossSpot = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'moss', 16);
      if (mossSpot && Math.hypot(mossSpot.x - bot.x, mossSpot.y - bot.y) > 12) {
        bot.hopZ = 3;
        bot.statusText = '日差しを避けて苔の葉陰へ移動中';
        moveToward(bot, mossSpot.x, mossSpot.y, this.baseSpeed * 0.75, 'hover', ctx, 8);
        stepAnim(bot, ctx.dt, 7);
      } else {
        bot.hopZ = 0;
        bot.animFrame = 3;
        bot.energy = Math.min(100, bot.energy + ctx.dt * 2.2);
        bot.statusText = '昼のあいだ苔の上で静かに羽休み中';
      }
      return;
    }

    // Dusk, Night & Dawn: luminous hovering flight!
    bot.hopZ = 6 + Math.sin(bot.animTimer * 2.4) * 2.5;
    stepAnim(bot, ctx.dt, 9);

    // Seek luminous objects or lantern/lighthouse bots
    const lampBot = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (r) => r.speciesId === 'm08_lantern_guide' || r.speciesId === 'g04_beacon_tower',
      170
    );
    if (lampBot) {
      const angle = bot.animTimer * 1.3 + (bot.id.charCodeAt(bot.id.length - 1) % 6);
      const tx = lampBot.x + Math.cos(angle) * 20;
      const ty = lampBot.y + Math.sin(angle) * 16;
      bot.statusText = '提灯の温かい明かりに誘われて舞い中';
      moveToward(bot, tx, ty, this.baseSpeed, 'hover', ctx, 4);
      bot.energy = Math.min(100, bot.energy + ctx.dt * 3);
      return;
    }

    const brightObj = ctx.findNearestObject(
      bot.x,
      bot.y,
      (o) =>
        o.kind === 'glow_herb' ||
        o.kind === 'player_crystal' ||
        o.kind === 'energy_crystal' ||
        o.kind.startsWith('relic_'),
      210
    );
    if (brightObj) {
      const angle = bot.animTimer * 1.1 + (bot.id.charCodeAt(bot.id.length - 1) % 7);
      const tx = brightObj.x + Math.cos(angle) * 16;
      const ty = brightObj.y + Math.sin(angle) * 12;
      bot.statusText = '夜の光りのまわりをふわりと周回中';
      moveToward(bot, tx, ty, this.baseSpeed * 0.92, 'hover', ctx, 4);
      bot.energy = Math.min(100, bot.energy + ctx.dt * 2.8);
      if (ctx.rng() < ctx.dt * 0.012) {
        ctx.logDiary('夜の闇のなか、夜光ホタル機たちが結晶の光に集まって金色の輪を描くように舞っている。', {
          dedupeKey: 'firefly_dance',
        });
      }
      return;
    }

    bot.statusText = '夜風に乗って水路の上を浮遊中';
    wander(bot, this.baseSpeed * 0.85, 'hover', ctx, 120);
  },
};
