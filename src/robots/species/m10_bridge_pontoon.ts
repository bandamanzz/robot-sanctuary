import { moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m10BridgePontoon: SpeciesDefinition = {
  id: 'm10_bridge_pontoon',
  codePrefix: 'PTN',
  dexNumber: 20,
  name: '浮橋ワニ機',
  subtitle: '中型・水路架橋共生型',
  tier: 'medium',
  habitat: 'amphibious',
  frameWidth: 28,
  frameHeight: 20,
  shadowRx: 11.5,
  shadowRy: 3.6,
  baseSpeed: 17,
  maxAgeDays: [30, 48],
  nightGlowColor: 'rgba(170, 246, 255, 0.65)',
  description:
    '平らな白いデッキを備えたオレンジ色の双胴ワニ型フロート機。水路の狭い場所へ自ら浮かんでアンカーを下ろし、石橋のない水路でも小型の陸上ロボットたちが背中を歩いて渡れるようにする。',
  undiscoveredHint: '水路の岸辺で、平らな白い背中を浮かべてじっと渡し舟になっているワニのような機体がいる。',
  updateBehavior(bot, ctx) {
    bot.heat = Math.max(8, bot.heat - ctx.dt * 5);
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.6);

    const tile = ctx.getTileAtPixel(bot.x, bot.y);
    const inCanal = tile === 'canal_water' || tile === 'basin_water';

    // Hold still as a living stepping-stone bridge when in canal water!
    if (inCanal && bot.actionTimer > 0) {
      bot.actionTimer -= ctx.dt;
      bot.memory.ferrying = true;
      bot.animFrame = 2;
      bot.statusText = '水路に浮かんで陸上機の仮設の浮橋になり中';

      const walker = ctx.findNearestRobot(
        bot.id,
        bot.x,
        bot.y,
        (other) => other.id !== bot.id && other.speciesId !== 'm10_bridge_pontoon',
        18
      );
      if (walker && ctx.rng() < ctx.dt * 0.4) {
        ctx.logDiary(`水路に浮かぶ浮橋ワニ機の白い背中を、${walker.uid} がトコトコと踏み越えて向こう岸へ渡っていった。`, {
          dedupeKey: 'pontoon_cross',
        });
      }
      return;
    }

    bot.memory.ferrying = false;
    const canalSpot = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'canal_water', 22);
    if (canalSpot && bot.actionTimer <= 0) {
      bot.statusText = '橋を架けられる水路のポイントへ移動中';
      const arrived = moveToward(bot, canalSpot.x, canalSpot.y, this.baseSpeed, 'amphibious', ctx, 6);
      stepAnim(bot, ctx.dt, 4);
      if (arrived) {
        bot.actionTimer = 22 + ctx.rng() * 14;
      }
      return;
    }

    bot.statusText = '水辺の浅瀬をゆったり巡回中';
    wander(bot, this.baseSpeed * 0.85, 'amphibious', ctx, 85);
    stepAnim(bot, ctx.dt, 3.8);
  },
};
