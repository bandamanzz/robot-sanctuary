import { handleCommonNeeds, ignoreTargetTemporarily, isTargetIgnored, moveToward, stepAnim, updateFacingSmooth, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';
import { CORE_X, CORE_Y } from '../../world/sanctuaryMap';

export const t01MarchAnt: SpeciesDefinition = {
  id: 't01_march_ant',
  codePrefix: 'ANT',
  dexNumber: 1,
  name: '行進アリ機',
  subtitle: '極小・隊列巡回型',
  tier: 'tiny',
  habitat: 'land',
  frameWidth: 14,
  frameHeight: 14,
  shadowRx: 5,
  shadowRy: 2.2,
  baseSpeed: 28,
  maxAgeDays: [16, 26],
  nightGlowColor: 'rgba(255, 226, 130, 0.55)',
  description:
    '純白の外殻に朱色の腹節を持つ極小機。先導機のフェロモン信号を追って一列の隊列を組み、古代コアと結晶のあいだを規則正しく往復する。',
  undiscoveredHint: '乾いた石畳の上で、小さな白い影が列をなして歩いていることがあるという。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const leader = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) =>
        !isTargetIgnored(bot, other.id) &&
        other.speciesId === 't01_march_ant' &&
        other.carrierId === null &&
        other.sleepTimer <= 0 &&
        other.id < bot.id,
      68
    );

    if (leader) {
      const trailX = leader.x - leader.facing * 13;
      const trailY = leader.y + ((bot.id.charCodeAt(bot.id.length - 1) % 3) - 1) * 3;
      bot.statusText = '仲間の後ろに並んで行進中';
      const close = moveToward(bot, trailX, trailY, this.baseSpeed * 1.04, this.habitat, ctx, 7);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, leader.id, 10);
      } else {
        if (close) {
          updateFacingSmooth(bot, leader.facing, ctx.dt);
        }
        stepAnim(bot, ctx.dt, 8);
        if (ctx.rng() < ctx.dt * 0.015) {
          ctx.logDiary('石畳の目地に沿って、白い行進アリ機たちが規則正しい一列の隊列を作っている。', {
            dedupeKey: 'ant_march',
          });
        }
        return;
      }
    }

    const goalCrystal = ctx.findNearestObject(
      bot.x,
      bot.y,
      (o) =>
        !isTargetIgnored(bot, o.id) &&
        (o.kind === 'energy_crystal' || o.kind === 'player_crystal' || o.kind === 'ancient_part_gear'),
      260
    );
    if (goalCrystal && bot.memory.headingToCore !== true) {
      bot.statusText = '隊列の先頭で資源を探索中';
      const arrived = moveToward(bot, goalCrystal.x, goalCrystal.y, this.baseSpeed, this.habitat, ctx, 16);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, goalCrystal.id, 14);
      } else {
        stepAnim(bot, ctx.dt, 7.5);
        if (arrived) {
          bot.animFrame = 2;
          bot.memory.headingToCore = true;
        }
        return;
      }
    }

    if (bot.memory.headingToCore === true) {
      bot.statusText = '古代コアへ調査経路を伝達中';
      const arrived = moveToward(bot, CORE_X, CORE_Y, this.baseSpeed, this.habitat, ctx, 28);
      stepAnim(bot, ctx.dt, 7.5);
      if (arrived || bot.memory.unreachable === true) {
        bot.memory.headingToCore = false;
      }
      return;
    }

    bot.statusText = '石畳の回廊をパトロール中';
    wander(bot, this.baseSpeed, this.habitat, ctx, 130);
    stepAnim(bot, ctx.dt, 7);
  },
};
