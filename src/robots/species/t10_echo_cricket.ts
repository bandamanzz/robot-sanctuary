import { handleCommonNeeds, moveToward, stepAnim, visitSynergyFacility, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t10EchoCricket: SpeciesDefinition = {
  id: 't10_echo_cricket',
  codePrefix: 'CRK',
  dexNumber: 10,
  name: '音響コオロギ機',
  subtitle: '極小・薄暮共鳴演奏型',
  tier: 'tiny',
  habitat: 'land',
  frameWidth: 14,
  frameHeight: 14,
  shadowRx: 4.8,
  shadowRy: 1.9,
  baseSpeed: 23,
  maxAgeDays: [17, 28],
  nightGlowColor: 'rgba(255, 224, 128, 0.68)',
  description:
    '黄金色の小さな共鳴羽を背負った極小の音楽機。日中は石柱や苔の陰に身を潜め、夕暮れから夜にかけて羽をすり合わせて澄んだ倍音を響かせ、周囲の機体の消耗を穏やかに癒やす。',
  undiscoveredHint: '夕暮れから夜にかけて、石柱や苔地の陰から涼やかな音色の波紋が広がることがある。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    if (
      visitSynergyFacility(
        bot,
        'chime_belfry',
        this.baseSpeed,
        this.habitat,
        ctx,
        '共鳴鐘楼の音色に惹かれて移動中',
        '共鳴鐘楼のそばで羽を震わせ合奏中',
        6.5,
        24
      )
    ) {
      return;
    }

    if (ctx.timePhase === 'dusk' || ctx.timePhase === 'night') {
      bot.animFrame = 2;
      bot.statusText = '共鳴羽を震わせて静夜の音色を演奏中';
      bot.actionTimer -= ctx.dt;
      if (bot.actionTimer <= 0) {
        bot.actionTimer = 3.2 + ctx.rng() * 2.5;
        bot.emote = 'note';
        bot.emoteTimer = 1.4;
        ctx.emitEffect({
          x: bot.x,
          y: bot.y - 3,
          kind: 'pulse_gold',
          maxAge: 1.0,
          radius: 22,
          color: 'rgba(255, 218, 120, 0.42)',
        });
        for (const other of ctx.robots) {
          if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 55) {
            other.energy = Math.min(100, other.energy + 3.5);
          }
        }
      }
      return;
    }

    const curTile = ctx.getTileAtPixel(bot.x, bot.y);
    if (curTile !== 'moss') {
      const mossTile = ctx.findNearestTile(bot.x, bot.y, (t) => t === 'moss', 10);
      if (mossTile && Math.hypot(mossTile.x - bot.x, mossTile.y - bot.y) > 44) {
        bot.statusText = '落ち着ける苔の陰へ移動中';
        moveToward(bot, mossTile.x, mossTile.y, this.baseSpeed, 'land', ctx, 18);
        stepAnim(bot, ctx.dt, 6);
        return;
      }
    }

    bot.statusText = '日陰の苔地を控えめに散策中';
    wander(bot, this.baseSpeed * 0.8, 'land', ctx, 55);
    stepAnim(bot, ctx.dt, 5);
  },
};
