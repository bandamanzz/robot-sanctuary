import { handleCommonNeeds, ignoreTargetTemporarily, isTargetIgnored, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m09StoneCarver: SpeciesDefinition = {
  id: 'm09_stone_carver',
  codePrefix: 'SCR',
  dexNumber: 19,
  name: '碑文彫り機',
  subtitle: '中型・遺跡碑文記録型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 24,
  frameHeight: 24,
  shadowRx: 8,
  shadowRy: 3,
  baseSpeed: 18,
  maxAgeDays: [30, 46],
  nightGlowColor: 'rgba(255, 224, 118, 0.65)',
  description:
    'テラコッタ色の外套に金色の片眼鏡（モノクル）を光らせる学者肌の中型機。遺跡の石柱や完成した石塔、置かれた古代パーツをルーペで丹念に観察し、箱庭の歴史を微細な碑文として刻み残す。',
  undiscoveredHint: '遺跡の石柱や積み上がった石塔のそばで、片眼鏡を光らせて何かを彫り込む機体がいるらしい。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const monument = ctx.findNearestObject(
      bot.x,
      bot.y,
      (o) =>
        !isTargetIgnored(bot, o.id) &&
        ((o.kind === 'stone_tower' && o.stage >= 2) || o.kind.startsWith('relic_')),
      190
    );

    if (monument && bot.actionTimer <= 0) {
      bot.statusText = '石塔や結晶の模様をモノクルで調査記録中';
      const near = moveToward(bot, monument.x, monument.y, this.baseSpeed, 'land', ctx, 20);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, monument.id, 14);
      } else {
        if (near) {
          bot.animFrame = 2;
          bot.actionTimer = 14 + ctx.rng() * 10;
          if (monument.kind === 'stone_tower') {
            monument.ttl = Math.max(monument.ttl, 240);
          }
          ctx.emitEffect({
            x: monument.x,
            y: monument.y - 4,
            kind: 'spark',
            maxAge: 0.55,
            radius: 10,
            color: 'rgba(255, 222, 112, 0.75)',
          });
          ctx.logDiary('碑文彫り機が金色のモノクルを近づけ、石塔の台座に今日までの箱庭の記録をそっと刻み込んでいる。', {
            dedupeKey: 'carver_inscribe',
          });
        } else {
          stepAnim(bot, ctx.dt, 4.8);
        }
        return;
      }
    }

    const pillar = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'pillar', 14);
    if (pillar && bot.actionTimer <= 4) {
      bot.statusText = '古代石柱の風化した文字を解読中';
      const near = moveToward(bot, pillar.x, pillar.y, this.baseSpeed * 0.9, 'land', ctx, 24);
      if (!bot.memory.unreachable) {
        if (near || Math.hypot(pillar.x - bot.x, pillar.y - bot.y) <= 26) {
          bot.animFrame = 2;
          bot.actionTimer = 16;
        } else {
          stepAnim(bot, ctx.dt, 4.5);
        }
        return;
      } else {
        bot.actionTimer = 12;
      }
    }

    bot.actionTimer = Math.max(0, bot.actionTimer - ctx.dt);
    bot.statusText = '興味深い遺構を探して思索歩行中';
    wander(bot, this.baseSpeed * 0.85, 'land', ctx, 100);
    stepAnim(bot, ctx.dt, 4.2);
  },
};
