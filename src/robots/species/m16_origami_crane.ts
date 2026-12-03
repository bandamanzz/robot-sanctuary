import { moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';
import { CORE_X, CORE_Y } from '../../world/sanctuaryMap';

export const m16OrigamiCrane: SpeciesDefinition = {
  id: 'm16_origami_crane',
  codePrefix: 'CRN',
  dexNumber: 26,
  name: '折り鶴メッセンジャー機',
  subtitle: '中型・長距離空中給電便型',
  tier: 'medium',
  habitat: 'hover',
  frameWidth: 26,
  frameHeight: 24,
  shadowRx: 7.5,
  shadowRy: 2.5,
  baseSpeed: 34,
  maxAgeDays: [24, 38],
  nightGlowColor: 'rgba(255, 220, 140, 0.72)',
  description:
    '純白と朱色の薄い装甲板を幾何学的に折り上げた鶴型の飛行ロボット。水路や石壁を軽々と飛び越え、大型機や古代コアから受け取った予備電力を遠くで困っている機体のもとへ一直線に届ける。',
  undiscoveredHint: '水路を越えて空を舞い、遠くで電池の減った仲間へ光包みを届ける紅白の折り鶴のような機体がいる。',
  updateBehavior(bot, ctx) {
    bot.hopZ = 9 + Math.sin(bot.animTimer * 2.2) * 2.5;
    bot.heat = Math.max(8, bot.heat - ctx.dt * 4);

    const hasPacket = bot.memory.hasPacket === true;

    if (!hasPacket) {
      // Collect an energy packet from a Solar Pylon, Large Sovereign, or the Central Ancient Core!
      const pylon = ctx.findNearestFacility(bot.x, bot.y, (f) => f.kind === 'solar_pylon', 420);
      const donor = !pylon
        ? ctx.findNearestRobot(bot.id, bot.x, bot.y, (other) => other.speciesId.startsWith('g'), 380)
        : null;
      const tx = pylon ? pylon.x : donor ? donor.x : CORE_X;
      const ty = pylon ? pylon.y : donor ? donor.y : CORE_Y;
      bot.statusText = pylon
        ? '集光充電塔から空輸エネルギーを受け取りに飛行中'
        : donor
          ? `${donor.uid} から空輸用エネルギーを受け取りに飛行中`
          : '古代コアへ補給包みを預かりに飛行中';
      const arrived = moveToward(bot, tx, ty, this.baseSpeed, 'hover', ctx, 22);
      stepAnim(bot, ctx.dt, 6);
      if (arrived) {
        bot.memory.hasPacket = true;
        bot.energy = 100;
        bot.animFrame = 2;
      }
      return;
    }

    // Deliver packet to any robot anywhere in the sanctuary with energy < 62%
    const needy = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) => other.speciesId !== 'm16_origami_crane' && other.energy < 62,
      780
    );

    if (needy) {
      bot.statusText = `${needy.uid} のもとへ緊急エネルギー便を空輸中`;
      const arrived = moveToward(bot, needy.x, needy.y, this.baseSpeed * 1.15, 'hover', ctx, 18);
      stepAnim(bot, ctx.dt, 7.5, [1, 2]);
      if (arrived) {
        needy.energy = Math.min(100, needy.energy + 38);
        needy.emote = 'heart';
        needy.emoteTimer = 1.0;
        bot.memory.hasPacket = false;
        ctx.emitEffect({
          x: needy.x,
          y: needy.y - 6,
          kind: 'pulse_gold',
          maxAge: 0.85,
          radius: 22,
          color: 'rgba(255, 214, 96, 0.75)',
        });
        ctx.logDiary(`折り鶴メッセンジャー機が水路を飛び越えて舞い降り、${needy.uid} へ温かい光の補給包みを届けた。`, {
          dedupeKey: 'crane_deliver',
        });
      }
      return;
    }

    bot.statusText = '光の包みを抱えて上空から箱庭を見守り中';
    wander(bot, this.baseSpeed * 0.85, 'hover', ctx, 150);
    stepAnim(bot, ctx.dt, 5);
  },
};
