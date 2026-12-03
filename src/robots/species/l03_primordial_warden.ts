import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';
import { CORE_X, CORE_Y } from '../../world/sanctuaryMap';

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

    const burst = typeof bot.memory.auraBurst === 'number' ? bot.memory.auraBurst : 0;
    if (burst > 0) {
      bot.memory.auraBurst = Math.max(0, burst - ctx.dt * 0.7);
    }

    // Leave soft living moss & emerald step ripples beneath its heavy sovereign strides
    const stepCd = (typeof bot.memory.stepMossCd === 'number' ? bot.memory.stepMossCd : 1.0) - ctx.dt;
    if (stepCd <= 0) {
      bot.memory.stepMossCd = 1.6;
      if (ctx.mossRatio < 0.42) {
        ctx.setMossAtPixel(bot.x, bot.y);
      }
      ctx.emitEffect({
        x: bot.x,
        y: bot.y + 2,
        kind: 'ripple',
        maxAge: 1.1,
        radius: 26,
        color: 'rgba(136, 236, 178, 0.65)',
      });
    } else {
      bot.memory.stepMossCd = stepCd;
    }

    const pauseT = typeof bot.memory.bloomPause === 'number' ? bot.memory.bloomPause : 0;
    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 4.6;
      bot.memory.bloomPause = 1.3;
      bot.memory.auraBurst = 1.0;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - 4,
        kind: 'verdant_bloom',
        maxAge: 1.65,
        radius: 72,
        color: 'rgba(138, 242, 182, 0.88)',
      });
      if (ctx.objects.filter((o) => o.kind === 'glow_herb').length < 24) {
        ctx.spawnObject({
          kind: 'glow_herb',
          x: bot.x - bot.facing * 16,
          y: bot.y + 4,
          energy: 55,
          stage: 2,
          ttl: 180,
        });
      }
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 140) {
          other.energy = 100;
          other.ageDays = Math.max(0, other.ageDays - 3);
          other.emote = 'heart';
          other.emoteTimer = 1.4;
        }
      }
      bot.statusText = '手のひらの花を掲げて翠の生命波動を広げ中';
      return;
    }

    if (pauseT > 0) {
      bot.memory.bloomPause = pauseT - ctx.dt;
      bot.animFrame = 2;
      bot.statusText = '手のひらの花を掲げて翠の生命波動を広げ中';
      return;
    }

    stepAnim(bot, ctx.dt, 2.0);
    bot.statusText = '足元に苔と緑を芽吹かせながら箱庭を慈しみ巡回中';
    wander(bot, this.baseSpeed * 1.15, 'land', ctx, 180);
  },
  onDepart(bot, ctx) {
    const landSpot =
      ctx.findNearestTile(bot.x, bot.y, (t) => t === 'plaza' || t === 'stone' || t === 'moss', 14) ?? {
        x: CORE_X,
        y: CORE_Y + 6,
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
