import { moveToward, stepAnim } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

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
    bot.hopZ = 11 + Math.sin(bot.animTimer * 2.4) * 3;

    if (bot.targetX === null || bot.targetY === null) {
      bot.targetX = 240 + ctx.rng() * 480;
      bot.targetY = 140 + ctx.rng() * 320;
    }

    const arrived = moveToward(bot, bot.targetX, bot.targetY, this.baseSpeed, 'hover', ctx, 14);
    if (arrived) {
      bot.targetX = null;
      bot.targetY = null;
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 2.8;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y,
        kind: 'star_ring',
        maxAge: 1.4,
        radius: 64,
        color: 'rgba(255, 172, 64, 0.85)',
      });
      // Rejuvenate age wear and restore full energy to nearby bots!
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 150) {
          other.energy = 100;
          other.ageDays = Math.max(0, other.ageDays - 6);
          other.emote = 'heart';
          other.emoteTimer = 1.0;
        }
      }
    } else if (bot.actionTimer < 2.2) {
      stepAnim(bot, ctx.dt, 4.2, [0, 1]);
    }

    bot.statusText = '黄金と朱の翼を広げて箱庭中の命を若返らせ中';
  },
  onDepart(bot, ctx) {
    const landSpot =
      ctx.findNearestTile(bot.x, bot.y, (t) => t === 'plaza' || t === 'stone' || t === 'moss', 12) ?? {
        x: 480,
        y: 280,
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
