import { handleCommonNeeds, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t11PrismSnail: SpeciesDefinition = {
  id: 't11_prism_snail',
  codePrefix: 'SNL',
  dexNumber: 11,
  name: '鏡殻カタツムリ機',
  subtitle: '極小・虹殻保湿巡回型',
  tier: 'tiny',
  habitat: 'land',
  frameWidth: 16,
  frameHeight: 14,
  shadowRx: 5.5,
  shadowRy: 2.0,
  baseSpeed: 13,
  maxAgeDays: [20, 34],
  nightGlowColor: 'rgba(255, 190, 235, 0.65)',
  description:
    '純白とマゼンタ金の渦巻きシェルを背負った極小の巻貝機。石畳をゆっくりと這いながら微細な冷却水膜を残し、近くに大型機が通りかかると驚いてキュッと殻の中へ引っ込む愛らしい習性を持つ。',
  undiscoveredHint: '湿った苔や水辺の近くを、白と赤紫の渦巻き殻を背負ってゆっくり進む小さな影がいる。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;

    // Retract shyly into shell if a large giant walks right past!
    const giantNearby = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) => other.speciesId.startsWith('g') || other.speciesId.startsWith('l'),
      28
    );
    if (giantNearby) {
      bot.animFrame = 3;
      bot.statusText = '大型機の足音に驚いて殻の中へ引っ込み中';
      bot.heat = Math.max(5, bot.heat - ctx.dt * 8);
      return;
    }

    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    // Cool nearby bots slightly with its dewy trail
    for (const other of ctx.robots) {
      if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 24) {
        other.heat = Math.max(6, other.heat - ctx.dt * 6);
      }
    }

    bot.statusText = '渦巻き殻を揺らして石畳をしっとり這い進み中';
    wander(bot, this.baseSpeed, 'land', ctx, 65);
    stepAnim(bot, ctx.dt, 3.2);
  },
};
