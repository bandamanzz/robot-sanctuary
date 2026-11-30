import { handleCommonNeeds, ignoreTargetTemporarily, isTargetIgnored, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m02CairnBuilder: SpeciesDefinition = {
  id: 'm02_cairn_builder',
  codePrefix: 'BLD',
  dexNumber: 12,
  name: '石積み建築機',
  subtitle: '中型・石塔構築型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 24,
  frameHeight: 26,
  shadowRx: 8.5,
  shadowRy: 3.2,
  baseSpeed: 21,
  maxAgeDays: [26, 40],
  nightGlowColor: 'rgba(165, 250, 255, 0.6)',
  description:
    '山吹色の角型ボディに赤い2本のアームを備えた建築機。落ちている古代パーツや小石を拾い集め、水辺や広場に精巧な小石の塔を積み上げる。',
  undiscoveredHint: '石材パーツを置いておくと、黄色い作業機がやってきて何かを積み始めるかもしれない。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const hasStone = bot.memory.carryingStone === true;

    if (!hasStone) {
      const part = ctx.findNearestObject(
        bot.x,
        bot.y,
        (o) =>
          !isTargetIgnored(bot, o.id) &&
          (o.kind === 'ancient_part_stone' || o.kind === 'ancient_part_gear'),
        200
      );
      if (part) {
        bot.statusText = '建築用の石材パーツへ接近中';
        const near = moveToward(bot, part.x, part.y, this.baseSpeed * 1.05, this.habitat, ctx, 14);
        if (bot.memory.unreachable === true) {
          ignoreTargetTemporarily(bot, part.id, 14);
        } else {
          stepAnim(bot, ctx.dt, 5.5);
          if (near) {
            ctx.removeObject(part.id);
            bot.memory.carryingStone = true;
            bot.animFrame = 2;
          }
          return;
        }
      }

      bot.actionTimer -= ctx.dt;
      if (bot.actionTimer <= 0) {
        bot.memory.carryingStone = true;
        bot.actionTimer = 22 + ctx.rng() * 12;
        return;
      }

      bot.statusText = '手頃な小石を探して巡回中';
      wander(bot, this.baseSpeed, this.habitat, ctx, 95);
      stepAnim(bot, ctx.dt, 5);
      return;
    }

    bot.animFrame = 2;
    const unfinished = ctx.findNearestObject(
      bot.x,
      bot.y,
      (o) => !isTargetIgnored(bot, o.id) && o.kind === 'stone_tower' && o.stage < 3,
      190
    );

    if (unfinished) {
      bot.statusText = '仲間の石塔へ石材を積み増し中';
      const near = moveToward(bot, unfinished.x, unfinished.y, this.baseSpeed * 0.9, this.habitat, ctx, 16);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, unfinished.id, 14);
      } else {
        if (near) {
          unfinished.stage = Math.min(3, unfinished.stage + 1);
          unfinished.ttl = 210;
          bot.memory.carryingStone = false;
          ctx.emitEffect({
            x: unfinished.x,
            y: unfinished.y - 6,
            kind: 'spark',
            maxAge: 0.6,
            radius: 9,
            color: 'rgba(255, 220, 120, 0.7)',
          });
          if (unfinished.stage === 3) {
            ctx.logDiary('水路のほとりで石積み建築機たちが協力し、見事な小さな石塔を組み上げたようだ。', {
              dedupeKey: 'cairn_built',
            });
          }
        }
        return;
      }
    }

    const towerCount = ctx.objects.filter((o) => o.kind === 'stone_tower').length;
    if (towerCount < 8 && ctx.getTileAtPixel(bot.x, bot.y) === 'stone') {
      ctx.spawnObject({
        kind: 'stone_tower',
        x: bot.x,
        y: bot.y,
        energy: 30,
        stage: 1,
        ttl: 180,
      });
      bot.memory.carryingStone = false;
      bot.statusText = '新しい石塔の土台を設置中';
      return;
    }

    bot.statusText = '石材を掲げて建築場所を模索中';
    wander(bot, this.baseSpeed * 0.85, this.habitat, ctx, 80);
  },
};
