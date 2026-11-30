import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const g07CanopyBanyan: SpeciesDefinition = {
  id: 'g07_canopy_banyan',
  codePrefix: 'BNY',
  dexNumber: 31,
  name: '日陰ガジュマル機',
  subtitle: '大型・大樹天蓋庇護の主',
  tier: 'large',
  habitat: 'land',
  frameWidth: 46,
  frameHeight: 44,
  shadowRx: 18.5,
  shadowRy: 6.5,
  baseSpeed: 11,
  maxAgeDays: [48, 74],
  nightGlowColor: 'rgba(255, 206, 112, 0.76)',
  description:
    '琥珀色と珊瑚色の幾重もの天蓋プレートを枝葉のように広げ、果実ランタンを垂らして歩く大樹型ロボット。雨の日には格好の雨宿り場所となり、木陰で休む小型機たちの熱と疲れを優しく癒やす。',
  undiscoveredHint: '苔と緑が豊かな箱庭で、大きな木陰をつくって小型機を休ませる歩く大樹が現れるという。',
  updateBehavior(bot, ctx) {
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.5);
    bot.heat = 12;

    // Comfort all bots resting underneath its wide canopy!
    let sheltered = 0;
    for (const other of ctx.robots) {
      if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 52) {
        other.heat = Math.max(6, other.heat - ctx.dt * 14);
        other.energy = Math.min(100, other.energy + ctx.dt * 3.8);
        sheltered++;
      }
    }

    if (ctx.weather === 'rain' || sheltered >= 3) {
      bot.animFrame = 2;
      bot.statusText = `大きな天蓋を広げて${sheltered}機の雨宿りと休憩を見守り中`;
      if (ctx.weather === 'rain' && sheltered >= 2 && ctx.rng() < ctx.dt * 0.04) {
        ctx.logDiary('にわか雨を避けるように、日陰ガジュマル機の広い枝葉の下へ小さなロボットたちが肩を寄せ合って集まっている。', {
          dedupeKey: 'banyan_shelter',
        });
      }
      return;
    }

    bot.statusText = '果実ランタンを揺らしてゆっくり散策中';
    wander(bot, this.baseSpeed, 'land', ctx, 125);
    stepAnim(bot, ctx.dt, 2.0);
  },
};
