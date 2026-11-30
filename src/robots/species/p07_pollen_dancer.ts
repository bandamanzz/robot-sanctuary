import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const p07PollenDancer: SpeciesDefinition = {
  id: 'p07_pollen_dancer',
  codePrefix: 'DNC',
  dexNumber: 48,
  name: '花吹雪ダンサー機',
  subtitle: '現象連動・胞子旋風舞踏型',
  tier: 'phenomenon',
  habitat: 'land',
  frameWidth: 26,
  frameHeight: 28,
  shadowRx: 8.5,
  shadowRy: 3.0,
  baseSpeed: 26,
  maxAgeDays: [10, 18],
  nightGlowColor: 'rgba(255, 214, 138, 0.8)',
  preferredWeather: ['pollen_wind', 'solar_halo'],
  description:
    '花びらのようなコーラル色と山吹色のスカートを広げ、一本足で独楽のようにくるくると踊る舞踏機。「胞子と花びらの風」や「日輪の光環」の日に現れ、軽やかなステップの跡に発光草を咲かせて回る。',
  undiscoveredHint: '箱庭に「胞子と花びらの風」が舞う日や「日輪の光環」が輝く昼に、くるくると踊る花の独楽機が訪れる。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 15;

    if (ctx.weather !== 'pollen_wind' && ctx.weather !== 'solar_halo') {
      bot.statusText = '風が止んだ広場で一礼して帰還準備中';
      bot.stayRemaining = Math.min(bot.stayRemaining ?? 5, 4.5);
      wander(bot, this.baseSpeed * 0.75, 'land', ctx, 65);
      return;
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 6.5 + ctx.rng() * 4;
      bot.animFrame = 2;
      bot.emote = 'note';
      bot.emoteTimer = 1.2;
      if (
        ctx.objects.filter((o) => o.kind === 'glow_herb').length < 16 &&
        (ctx.getTileAtPixel(bot.x, bot.y) === 'stone' || ctx.getTileAtPixel(bot.x, bot.y) === 'moss')
      ) {
        ctx.spawnObject({
          kind: 'glow_herb',
          x: bot.x,
          y: bot.y,
          energy: 50,
          stage: 1,
          ttl: 150,
        });
      }
    } else {
      stepAnim(bot, ctx.dt, 7.5);
    }

    bot.statusText = '花びらの風に乗ってくるくるとワルツを舞い中';
    wander(bot, this.baseSpeed, 'land', ctx, 140);
  },
};
