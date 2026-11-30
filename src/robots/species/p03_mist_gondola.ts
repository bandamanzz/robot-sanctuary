import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const p03MistGondola: SpeciesDefinition = {
  id: 'p03_mist_gondola',
  codePrefix: 'GND',
  dexNumber: 35,
  name: '濃霧渡し舟機',
  subtitle: '現象連動・霧中誘導舟型',
  tier: 'phenomenon',
  habitat: 'hover',
  frameWidth: 34,
  frameHeight: 26,
  shadowRx: 12,
  shadowRy: 3.8,
  baseSpeed: 17,
  maxAgeDays: [10, 18],
  nightGlowColor: 'rgba(255, 200, 92, 0.92)',
  preferredWeather: ['fog'],
  description:
    '象牙色の優美な三日月船体に琥珀色の霧中探照灯を掲げたゴンドラ型浮遊機。深い霧が立ち込める日にだけ水路の奥から滑り出し、視界の霞む箱庭を温かい誘導灯で照らしながら静かに巡航する。',
  undiscoveredHint: '水路の奥から乳白色の「深い霧」が立ち込めたとき、琥珀色の灯りを掲げた小舟が滑り出してくるという。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 10;
    bot.hopZ = 4 + Math.sin(bot.animTimer * 1.6) * 1.5;

    if (ctx.weather !== 'fog') {
      bot.statusText = '霧が晴れていく水路の彼方へ帰還中';
      bot.stayRemaining = Math.min(bot.stayRemaining ?? 5, 4.5);
      wander(bot, this.baseSpeed * 0.9, 'hover', ctx, 90);
      return;
    }

    // Guide & comfort nearby bots in the fog
    for (const other of ctx.robots) {
      if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 56) {
        other.energy = Math.min(100, other.energy + ctx.dt * 4);
      }
    }

    bot.statusText = '深い霧を琥珀色の船首灯で照らしながら静かに航行中';
    wander(bot, this.baseSpeed, 'hover', ctx, 160);
    stepAnim(bot, ctx.dt, 3.0);
  },
};
