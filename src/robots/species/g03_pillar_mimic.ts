import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const g03PillarMimic: SpeciesDefinition = {
  id: 'g03_pillar_mimic',
  codePrefix: 'MNL',
  dexNumber: 27,
  name: '擬態石柱機',
  subtitle: '大型・遺跡石柱擬態の主',
  tier: 'large',
  habitat: 'land',
  frameWidth: 38,
  frameHeight: 46,
  shadowRx: 14,
  shadowRy: 5,
  baseSpeed: 12,
  maxAgeDays: [48, 72],
  nightGlowColor: 'rgba(255, 118, 118, 0.7)',
  description:
    '普段は手足を折りたたんで古代の砂岩オベリスクに擬態している大型ゴーレム機。近くに小型機たちが集まって賑やかになるか夕闇が迫ると、赤いバイザーを光らせてむくりと立ち上がり、別の場所へ引っ越していく。',
  undiscoveredHint: 'いつもはただの古い石柱に見えるのに、ふと目を離した隙に場所を変えている巨大な機体があるらしい。',
  updateBehavior(bot, ctx) {
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.4);
    bot.heat = Math.max(8, bot.heat - ctx.dt * 3);

    const awakeTimer = typeof bot.memory.awakeTimer === 'number' ? bot.memory.awakeTimer : 0;

    if (awakeTimer <= 0) {
      // Dormant Monument Mimic state!
      bot.animFrame = 3;
      bot.statusText = '古い石柱に擬態して微動だにせず佇み中';

      // Wake up occasionally or when several curious bots gather close by
      let nearbyBots = 0;
      for (const r of ctx.robots) {
        if (r.id !== bot.id && Math.hypot(r.x - bot.x, r.y - bot.y) < 42) nearbyBots++;
      }
      if (nearbyBots >= 3 || ctx.rng() < ctx.dt * 0.045) {
        bot.memory.awakeTimer = 9 + ctx.rng() * 6;
        bot.animFrame = 2;
        ctx.logDiary('ただの石柱だと思われていた擬態石柱機が赤い瞳をふっと灯し、重々しく立ち上がって歩き始めた。', {
          dedupeKey: 'mimic_wake',
        });
      }
      return;
    }

    bot.memory.awakeTimer = awakeTimer - ctx.dt;
    bot.statusText = '石柱の姿から展開して新しい佇み場所へ移動中';
    wander(bot, this.baseSpeed, 'land', ctx, 120);
    stepAnim(bot, ctx.dt, 2.6);
  },
};
