import { moveToward, stepAnim, updateFacingSmooth, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t09DewTadpole: SpeciesDefinition = {
  id: 't09_dew_tadpole',
  codePrefix: 'TAD',
  dexNumber: 9,
  name: '水滴オタマ機',
  subtitle: '極小・水路遡上群泳型',
  tier: 'tiny',
  habitat: 'water',
  frameWidth: 16,
  frameHeight: 14,
  shadowRx: 5,
  shadowRy: 2.0,
  baseSpeed: 32,
  maxAgeDays: [15, 25],
  nightGlowColor: 'rgba(170, 245, 255, 0.58)',
  description:
    '丸い橙色の頭部にクリーム色の尾ヒレを備えた水棲極小機。仲間同士で小さな群れを作り、水門が開いて流れ込んだ新鮮な水流へ向かって尾を振りながら遡上する習性がある。',
  undiscoveredHint: '水路の中をのぞき込むと、小さなオレンジ色の群れが水流に向かって泳いでいることがある。',
  updateBehavior(bot, ctx) {
    if (!ctx.isWalkableFor(bot.x, bot.y, 'water')) {
      const waterSpot = ctx.findNearestTile(
        bot.x,
        bot.y,
        (t) => t === 'canal_water' || t === 'basin_water',
        50
      );
      if (waterSpot) {
        moveToward(bot, waterSpot.x, waterSpot.y, this.baseSpeed, 'amphibious', ctx, 6);
      }
      return;
    }

    bot.heat = Math.max(5, bot.heat - ctx.dt * 8);
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.4);

    const peer = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) => other.speciesId === 't09_dew_tadpole' && other.id < bot.id && ctx.isWalkableFor(other.x, other.y, 'water'),
      58
    );

    if (peer) {
      bot.statusText = '仲間と群れになって水路を遊泳中';
      const close = moveToward(bot, peer.x - peer.facing * 12, peer.y + 4, this.baseSpeed * 1.04, 'water', ctx, 8);
      if (close) {
        updateFacingSmooth(bot, peer.facing, ctx.dt);
      }
      stepAnim(bot, ctx.dt, 9);
      return;
    }

    const openGate = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'sluice_open', 22);
    if (openGate && Math.hypot(openGate.x - bot.x, openGate.y - bot.y) > 24 && bot.memory.swimToGate === true) {
      bot.statusText = '開いた水門の上流へ向かって遡上中';
      const arrived = moveToward(bot, openGate.x, openGate.y + 16, this.baseSpeed, 'water', ctx, 18);
      if (arrived || bot.memory.unreachable === true) {
        bot.memory.swimToGate = false;
      }
      stepAnim(bot, ctx.dt, 9.5);
      return;
    }

    if (ctx.rng() < ctx.dt * 0.06) {
      bot.memory.swimToGate = true;
    }

    bot.statusText = '尾ヒレを振って水盆をすいすい回遊中';
    wander(bot, this.baseSpeed, 'water', ctx, 95);
    stepAnim(bot, ctx.dt, 8.5);
  },
};
