import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const l03PrimordialWarden: SpeciesDefinition = {
  id: 'l03_primordial_warden',
  codePrefix: 'ORG',
  dexNumber: 40,
  name: '苔むした原初の番人',
  subtitle: '真の希少種・箱庭創世の守護巨兵',
  tier: 'legendary',
  habitat: 'land',
  frameWidth: 48,
  frameHeight: 48,
  shadowRx: 19,
  shadowRy: 6.5,
  baseSpeed: 10,
  maxAgeDays: [10, 14],
  nightGlowColor: 'rgba(255, 224, 140, 0.92)',
  preferredWeather: ['rain'],
  description:
    '30日目以降まで平和に維持された箱庭へ「にわか雨」が降ったときにのみ目覚める創世期の園丁巨兵。肩に小さな遺跡花を咲かせ、手のひらの蕾を労わりながら歩いた跡に豊かな緑と『原初の翠結晶』を授けて去る。',
  undiscoveredHint: '30日以上の永きにわたり箱庭を健やかに保ち続けたあと、優しい「にわか雨」が降るといにしえの番人が姿を現すという。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 10;
    bot.memory.likesRain = true;

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 5.5;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - 6,
        kind: 'star_ring',
        maxAge: 1.4,
        radius: 52,
        color: 'rgba(255, 214, 130, 0.72)',
      });
      if (ctx.objects.filter((o) => o.kind === 'glow_herb').length < 16) {
        ctx.spawnObject({
          kind: 'glow_herb',
          x: bot.x - bot.facing * 14,
          y: bot.y + 4,
          energy: 55,
          stage: 2,
          ttl: 180,
        });
      }
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 95) {
          other.energy = 100;
          other.ageDays = Math.max(0, other.ageDays - 2);
          other.emote = 'heart';
          other.emoteTimer = 1.2;
        }
      }
    } else if (bot.actionTimer < 4.5) {
      stepAnim(bot, ctx.dt, 1.8);
    }

    bot.statusText = '手のひらの小さな花を守りながら雨の箱庭を慈しみ巡回中';
    wander(bot, this.baseSpeed, 'land', ctx, 130);
  },
  onDepart(bot, ctx) {
    const landSpot =
      ctx.findNearestTile(bot.x, bot.y, (t) => t === 'plaza' || t === 'stone' || t === 'moss', 12) ?? {
        x: 480,
        y: 310,
      };
    ctx.spawnObject({
      kind: 'relic_primordial',
      x: landSpot.x,
      y: landSpot.y,
      energy: 200,
      stage: 3,
      ttl: -1,
      label: '原初の翠結晶',
    });
    ctx.logDiary(
      '雨上がりの風の中、『苔むした原初の番人』は満足げに頷いて遺跡の奥へと姿を消し、足元には温かな『原初の翠結晶』が残されていた。',
      { isLegendary: true, speciesId: 'l03_primordial_warden' }
    );
  },
};
