import { moveToward, stepAnim } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';
import { CORE_X, CORE_Y } from '../../world/sanctuaryMap';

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
    bot.animTimer += ctx.dt;
    bot.hopZ = 7 + Math.sin(bot.animTimer * 1.9) * 3;

    const burst = typeof bot.memory.auraBurst === 'number' ? bot.memory.auraBurst : 0;
    if (burst > 0) {
      bot.memory.auraBurst = Math.max(0, burst - ctx.dt * 0.9);
    }

    // Graceful wide celestial arc sweeping over the courtyard water mirrors
    const angle = (typeof bot.memory.orbitAngle === 'number' ? bot.memory.orbitAngle : ctx.rng() * Math.PI * 2) + ctx.dt * 0.24;
    bot.memory.orbitAngle = angle;

    const pauseT = typeof bot.memory.astrolabePause === 'number' ? bot.memory.astrolabePause : 0;
    if (pauseT > 0) {
      bot.memory.astrolabePause = pauseT - ctx.dt;
      bot.animFrame = 2;
      bot.statusText = '黄金の天球儀を展開し水鏡へ星の祝福を注ぎ中';
    } else {
      const rx = CORE_X + Math.cos(angle) * 280;
      const ry = CORE_Y + Math.sin(angle) * 190;
      moveToward(bot, rx, ry, this.baseSpeed * 1.25, 'hover', ctx, 8);
      stepAnim(bot, ctx.dt, 3.6);
      bot.statusText = '満ちた水鏡の上空を天球儀で滑空観測中';
    }

    // Periodic astral star-compass blessing wave energizing nearby bots
    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 3.2;
      bot.memory.astrolabePause = 1.1;
      bot.memory.auraBurst = 1.0;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - bot.hopZ * 0.4,
        kind: 'astral_ring',
        maxAge: 1.55,
        radius: 68,
        color: 'rgba(175, 238, 255, 0.88)',
      });
      ctx.emitEffect({
        x: bot.x,
        y: bot.y + 2,
        kind: 'ripple',
        maxAge: 1.4,
        radius: 44,
        color: 'rgba(255, 228, 138, 0.72)',
      });
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 155) {
          other.energy = Math.min(100, other.energy + 16);
          other.emote = 'greet';
          other.emoteTimer = 1.1;
        }
      }
    }
  },
  onDepart(bot, ctx) {
    // Leave behind a special Relic Crystal on nearest dry bank or right at departure spot
    const landSpot =
      ctx.findNearestTile(bot.x, bot.y, (t) => t === 'plaza' || t === 'stone' || t === 'moss', 14) ?? {
        x: CORE_X,
        y: CORE_Y + 16,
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
