import { moveToward, stepAnim } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';
import { CORE_X, CORE_Y } from '../../world/sanctuaryMap';

export const l04ChronoPhoenix: SpeciesDefinition = {
  id: 'l04_chrono_phoenix',
  codePrefix: 'PHX',
  dexNumber: 52,
  name: '時詠みの不死鳥機',
  subtitle: '真の希少種・紅蓮翼の再生神鳥',
  tier: 'legendary',
  habitat: 'hover',
  frameWidth: 48,
  frameHeight: 48,
  shadowRx: 16,
  shadowRy: 5.2,
  baseSpeed: 22,
  maxAgeDays: [8, 12],
  nightGlowColor: 'rgba(255, 214, 96, 0.96)',
  preferredWeather: ['aurora_night', 'solar_halo'],
  description:
    '箱庭に石塔が4基以上（または希少結晶が2つ以上）築かれた状態で、「極光オーロラ」または「日輪の光環」が訪れた際に舞い降りる伝説の翼機。箱庭のすべてのロボットの経年摩耗を癒やして若返らせ、去り際に『不死鳥の陽炎結晶』を残す。',
  undiscoveredHint: '多くの石塔や希少結晶が輝く豊かな箱庭で、「極光オーロラ」か「日輪の光環」を迎えると黄金と紅の翼が舞い降りるという。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 15;
    bot.animTimer += ctx.dt;
    bot.hopZ = 12 + Math.sin(bot.animTimer * 2.8) * 4;

    const burst = typeof bot.memory.auraBurst === 'number' ? bot.memory.auraBurst : 0;
    if (burst > 0) {
      bot.memory.auraBurst = Math.max(0, burst - ctx.dt * 0.85);
    }

    // Sweeping majestic phoenix circuit soaring high above the entire sanctuary
    const angle = (typeof bot.memory.soarAngle === 'number' ? bot.memory.soarAngle : ctx.rng() * Math.PI * 2) + ctx.dt * 0.36;
    bot.memory.soarAngle = angle;
    const tx = CORE_X + Math.cos(angle) * 360 + Math.sin(angle * 2) * 55;
    const ty = CORE_Y + Math.sin(angle) * 230;
    moveToward(bot, tx, ty, this.baseSpeed * 1.35, 'hover', ctx, 10);

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 2.9;
      bot.memory.auraBurst = 1.0;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - bot.hopZ * 0.45,
        kind: 'phoenix_burst',
        maxAge: 1.5,
        radius: 82,
        color: 'rgba(255, 134, 72, 0.92)',
      });
      // Rejuvenate age wear and restore full energy to nearby bots!
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 195) {
          other.energy = 100;
          other.ageDays = Math.max(0, other.ageDays - 6);
          other.emote = 'heart';
          other.emoteTimer = 1.3;
        }
      }
      bot.statusText = '紅蓮と黄金の翼を羽ばたかせ再生の陽炎を放ち中';
    } else if (bot.actionTimer < 2.2) {
      stepAnim(bot, ctx.dt, 4.8, [0, 1]);
      bot.statusText = '紅蓮の羽根を散らしながら箱庭上空を大旋回中';
    }
  },
  onDepart(bot, ctx) {
    const landSpot =
      ctx.findNearestTile(bot.x, bot.y, (t) => t === 'plaza' || t === 'stone' || t === 'moss', 14) ?? {
        x: CORE_X,
        y: CORE_Y - 24,
      };
    ctx.spawnObject({
      kind: 'relic_phoenix',
      x: landSpot.x,
      y: landSpot.y,
      energy: 220,
      stage: 3,
      ttl: -1,
      label: '不死鳥の陽炎結晶',
    });
    ctx.logDiary(
      '眩い光の羽根を散らして『時詠みの不死鳥機』は天高く翔け上がり、跡地には不滅の輝きを宿す『不死鳥の陽炎結晶』が残されていた。',
      { isLegendary: true, speciesId: 'l04_chrono_phoenix' }
    );
  },
};
