import { moveToward, stepAnim } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const l01AstralObserver: SpeciesDefinition = {
  id: 'l01_astral_observer',
  codePrefix: 'AST',
  dexNumber: 38,
  name: '星読み観測機',
  subtitle: '真の希少種・天球儀の来訪者',
  tier: 'legendary',
  habitat: 'hover',
  frameWidth: 48,
  frameHeight: 48,
  shadowRx: 15,
  shadowRy: 5,
  baseSpeed: 18,
  maxAgeDays: [8, 12],
  nightGlowColor: 'rgba(255, 232, 148, 0.92)',
  preferredWeather: ['meteor_shower'],
  description:
    'すべての水門が開かれて水鏡が最大に広がった「流星群の夜」にのみ舞い降りる白亜の天球儀機体。黄金の回転環で水面に映る星図を読み解き、夜明けとともに『星辰の残響結晶』を残して空へ還る。',
  undiscoveredHint: 'すべての水門を開いて水面積を最大にしたまま、流星群の夜を待つと水鏡の向こうに何かが降り立つという。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 10;
    bot.hopZ = 6 + Math.sin(bot.animTimer * 1.8) * 2.5;

    // Glide gracefully over water basins to mirror the stars
    if (bot.targetX === null || bot.targetY === null) {
      const basin = ctx.findNearestTile(
        bot.x,
        bot.y,
        (t) => t === 'basin_water' || t === 'canal_water',
        26
      );
      if (basin) {
        bot.targetX = basin.x + (ctx.rng() - 0.5) * 80;
        bot.targetY = basin.y + (ctx.rng() - 0.5) * 60;
      } else {
        bot.targetX = 480;
        bot.targetY = 304;
      }
    }

    const arrived = moveToward(bot, bot.targetX, bot.targetY, this.baseSpeed, 'hover', ctx, 10);
    if (arrived) {
      bot.targetX = null;
      bot.targetY = null;
    }

    // Periodic astral blessing wave energizing nearby bots
    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 2.4;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y,
        kind: 'star_ring',
        maxAge: 1.4,
        radius: 54,
        color: 'rgba(255, 224, 122, 0.72)',
      });
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 110) {
          other.energy = Math.min(100, other.energy + 12);
        }
      }
    } else if (bot.actionTimer < 1.9) {
      stepAnim(bot, ctx.dt, 3.2);
    }

    bot.statusText = '満ちた水鏡に映る流星の軌道を観測中';
  },
  onDepart(bot, ctx) {
    // Leave behind a special Relic Crystal on nearest dry bank or right at departure spot
    const landSpot =
      ctx.findNearestTile(bot.x, bot.y, (t) => t === 'plaza' || t === 'stone' || t === 'moss', 12) ?? {
        x: 480,
        y: 320,
      };
    ctx.spawnObject({
      kind: 'relic_astral',
      x: landSpot.x,
      y: landSpot.y,
      energy: 180,
      stage: 3,
      ttl: -1,
      label: '星辰の残響結晶',
    });
    ctx.logDiary(
      '夜明けの光とともに『星読み観測機』は静かに空へと還り、水辺のほとりに温かな光を放つ『星辰の残響結晶』が残されていた。',
      { isLegendary: true, speciesId: 'l01_astral_observer' }
    );
  },
};
