import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const g01ArkCarrier: SpeciesDefinition = {
  id: 'g01_ark_carrier',
  codePrefix: 'ARK',
  dexNumber: 25,
  name: '箱舟空母機',
  subtitle: '大型・甲板運搬の主',
  tier: 'large',
  habitat: 'amphibious',
  frameWidth: 46,
  frameHeight: 38,
  shadowRx: 19,
  shadowRy: 6.5,
  baseSpeed: 13,
  maxAgeDays: [42, 65],
  nightGlowColor: 'rgba(255, 214, 120, 0.7)',
  description:
    '純白と朱色の広い甲板を背負い、6本の重厚な脚で水陸を問わずに闊歩する大型機。背中のデッキには極小ロボットたちが最大3体まで乗り込み、水路の向こう岸へと運ばれていく。',
  undiscoveredHint: '基礎ロボットたちが十分に増え、箱庭の資源が安定すると巨大な白い甲板の主が姿を現すだろう。',
  updateBehavior(bot, ctx) {
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.4); // self-sustaining fusion core
    bot.heat = Math.max(10, bot.heat - ctx.dt * 2.5);

    // Count current passengers riding this carrier
    const passengers = ctx.robots.filter((r) => r.carrierId === bot.id);

    // Invite nearby tiny bots onto open deck slots (up to 3 slots)
    if (passengers.length < 3) {
      const candidate = ctx.findNearestRobot(
        bot.id,
        bot.x,
        bot.y,
        (other) =>
          other.carrierId === null &&
          other.speciesId.startsWith('t') &&
          other.speciesId !== 't02_strider_skater' &&
          other.speciesId !== 't09_dew_tadpole' &&
          (typeof other.memory.rideCooldown === 'number' ? other.memory.rideCooldown : 0) <= 0,
        32
      );
      if (candidate && ctx.rng() < ctx.dt * 1.8) {
        const usedSlots = new Set(passengers.map((p) => p.deckSlot));
        const freeSlot = [0, 1, 2].find((s) => !usedSlots.has(s)) ?? 0;
        candidate.carrierId = bot.id;
        candidate.deckSlot = freeSlot;
        candidate.memory.rideDuration = 10 + ctx.rng() * 10;
        ctx.logDiary(`箱舟空母機の広い背中デッキに小さな機体（${candidate.uid}）がちょこんと飛び乗り、優雅な遊覧を始めた。`, {
          dedupeKey: 'ark_boarding',
        });
      }
    }

    // Update mounted passenger positions & dismount on dry land when ride finishes
    for (const p of passengers) {
      const slotOffset = (p.deckSlot - 1) * 9 * bot.facing;
      p.x = bot.x + slotOffset;
      p.y = bot.y - 8;
      p.facing = bot.facing;
      p.hopZ = 6;
      p.animFrame = 0;
      p.statusText = `${bot.uid} の甲板に乗せてもらって移動中`;
      p.energy = Math.min(100, p.energy + ctx.dt * 4);

      const rem = (typeof p.memory.rideDuration === 'number' ? p.memory.rideDuration : 8) - ctx.dt;
      p.memory.rideDuration = rem;
      if (rem <= 0 && ctx.isWalkableFor(bot.x, bot.y + 14, 'land')) {
        p.carrierId = null;
        p.hopZ = 0;
        p.y = bot.y + 14;
        p.memory.rideCooldown = 18;
      }
    }

    if (ctx.weather === 'rain') {
      bot.statusText = `雨宿りの屋根になりながらゆっくり巡航中（搭乗:${passengers.length}機）`;
    } else if (passengers.length > 0) {
      bot.statusText = `背中に小型機を${passengers.length}体乗せて水陸を横断中`;
    } else {
      bot.statusText = '遺跡の回廊と水盆をゆったり巡航中';
    }

    wander(bot, this.baseSpeed, 'amphibious', ctx, 175);
    if (passengers.length > 0 && Math.floor(bot.animTimer) % 4 === 0) {
      bot.animFrame = 2;
      bot.animTimer += ctx.dt * 2.5;
    } else {
      stepAnim(bot, ctx.dt, 2.5);
    }
  },
  onDepart(bot, ctx) {
    for (const p of ctx.robots) {
      if (p.carrierId === bot.id) {
        p.carrierId = null;
        p.hopZ = 0;
      }
    }
  },
};
