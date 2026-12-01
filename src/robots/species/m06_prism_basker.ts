import { handleCommonNeeds, moveToward, stepAnim, visitSynergyFacility, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m06PrismBasker: SpeciesDefinition = {
  id: 'm06_prism_basker',
  codePrefix: 'SOL',
  dexNumber: 16,
  name: '日向プリズム機',
  subtitle: '中型・集光花弁展開型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 26,
  frameHeight: 26,
  shadowRx: 9,
  shadowRy: 3.4,
  baseSpeed: 18,
  maxAgeDays: [26, 42],
  nightGlowColor: 'rgba(255, 214, 110, 0.58)',
  description:
    '黄金色の集光花弁を4枚いただいた4脚ソーラー機。晴れた昼下がりには中央広場で大輪の花のようにパネルを広げて日光を蓄え、夜は蕾のように花弁を閉じて静かに眠る。',
  undiscoveredHint: '晴れた昼間、石畳の広場で金色の花びらのようにパネルを開く機体が見られる。',
  updateBehavior(bot, ctx) {
    // Fold petals into a peaceful bud at night or during rain
    if (ctx.timePhase === 'night' || ctx.weather === 'rain') {
      bot.animFrame = 3;
      bot.statusText = ctx.weather === 'rain' ? '雨粒を避けて集光花弁を閉じ待機中' : '夜は花弁を蕾のように閉じて休眠中';
      bot.heat = Math.max(8, bot.heat - ctx.dt * 4);
      return;
    }

    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    if (
      (ctx.timePhase === 'day' || ctx.weather === 'solar_halo') &&
      visitSynergyFacility(
        bot,
        'solar_pylon',
        this.baseSpeed,
        'land',
        ctx,
        '集光充電塔のそばへ光共鳴に移動中',
        '集光充電塔の隣で花弁を開き光共鳴中',
        9.0,
        18
      )
    ) {
      bot.energy = Math.min(100, bot.energy + ctx.dt * 9);
      return;
    }

    // Daytime solar basking on sunny plaza tiles!
    if (ctx.timePhase === 'day' && ctx.weather === 'clear') {
      const plaza = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'plaza', 14);
      if (plaza && Math.hypot(plaza.x - bot.x, plaza.y - bot.y) > 26) {
        bot.statusText = '日当たりの良い中央広場へ移動中';
        moveToward(bot, plaza.x, plaza.y, this.baseSpeed, 'land', ctx, 12);
        stepAnim(bot, ctx.dt, 4.5);
        return;
      }

      bot.animFrame = 2;
      bot.energy = Math.min(100, bot.energy + ctx.dt * 8);
      bot.statusText = '集光花弁を大きく広げてひなたぼっこ発電中';

      // Share gentle solar aura with nearby bots
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 48) {
          other.energy = Math.min(100, other.energy + ctx.dt * 4.5);
        }
      }
      return;
    }

    bot.statusText = '柔らかな光を探して散策中';
    wander(bot, this.baseSpeed, 'land', ctx, 90);
    stepAnim(bot, ctx.dt, 4.5);
  },
};
