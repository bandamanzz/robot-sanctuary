import { moveToward, stepAnim } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';
import { CORE_X, CORE_Y } from '../../world/sanctuaryMap';

export const l02CrystalTuner: SpeciesDefinition = {
  id: 'l02_crystal_tuner',
  codePrefix: 'TUN',
  dexNumber: 39,
  name: '古代結晶の調律機',
  subtitle: '真の希少種・六翼音叉の調律者',
  tier: 'legendary',
  habitat: 'hover',
  frameWidth: 48,
  frameHeight: 48,
  shadowRx: 15,
  shadowRy: 5,
  baseSpeed: 17,
  maxAgeDays: [8, 12],
  nightGlowColor: 'rgba(255, 214, 102, 0.95)',
  preferredWeather: ['magnetic_storm'],
  description:
    '大型機が3種類以上同時に稼働する豊かな箱庭に「磁気嵐」が訪れたときのみ顕現する六翼の調律機。荒ぶる磁気ノイズを黄金の和音へと昇華させて全機体を満充電にし、去り際に『調律の琥珀結晶』を残す。',
  undiscoveredHint: '大型の主が3種以上同時に集う賑やかな箱庭で「磁気嵐」を迎えると、黄金の音叉を持つ希少機が降り立つという。',
  updateBehavior(bot, ctx) {
    bot.energy = 100;
    bot.heat = 10;
    bot.animTimer += ctx.dt;
    bot.hopZ = 8 + Math.sin(bot.animTimer * 2.2) * 3;

    const burst = typeof bot.memory.auraBurst === 'number' ? bot.memory.auraBurst : 0;
    if (burst > 0) {
      bot.memory.auraBurst = Math.max(0, burst - ctx.dt * 0.85);
    }

    // Figure-eight harmonic resonance dance centered around the courtyard (or nearest Chime Belfry)
    const belfry = ctx.findNearestFacility(bot.x, bot.y, (f) => f.kind === 'chime_belfry', 460);
    const cx = belfry ? belfry.x : CORE_X;
    const cy = belfry ? belfry.y : CORE_Y;
    const phase = (typeof bot.memory.dancePhase === 'number' ? bot.memory.dancePhase : 0) + ctx.dt * 0.34;
    bot.memory.dancePhase = phase;

    const tx = cx + Math.sin(phase) * 210;
    const ty = cy + Math.sin(phase * 2) * 105;
    moveToward(bot, tx, ty, this.baseSpeed * 1.25, 'hover', ctx, 8);

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 2.8;
      bot.memory.auraBurst = 1.0;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - bot.hopZ * 0.4,
        kind: 'harmonic_wave',
        maxAge: 1.5,
        radius: 78,
        color: 'rgba(255, 208, 92, 0.9)',
      });
      // Harmonize & recharge all robots in sanctuary!
      for (const other of ctx.robots) {
        if (other.id !== bot.id) {
          other.energy = Math.min(100, other.energy + 20);
          other.heat = Math.max(8, other.heat - 14);
          if (Math.hypot(other.x - bot.x, other.y - bot.y) < 150) {
            other.emote = 'note';
            other.emoteTimer = 1.2;
          }
        }
      }
      bot.statusText = '六翼の黄金音叉を全開にし箱庭へ調律和音を響かせ中';
    } else if (bot.actionTimer < 2.1) {
      stepAnim(bot, ctx.dt, 3.8);
      bot.statusText = '六翼の黄金音叉で八の字を描きながら波長を調律中';
    }
  },
  onDepart(bot, ctx) {
    const landSpot =
      ctx.findNearestTile(bot.x, bot.y, (t) => t === 'plaza' || t === 'stone' || t === 'moss', 14) ?? {
        x: CORE_X,
        y: CORE_Y - 14,
      };
    ctx.spawnObject({
      kind: 'relic_harmonic',
      x: landSpot.x,
      y: landSpot.y,
      energy: 180,
      stage: 3,
      ttl: -1,
      label: '調律の琥珀結晶',
    });
    ctx.logDiary(
      '磁気の乱れを澄んだ和音へと変えた『古代結晶の調律機』は光の中へ溶け込み、跡地には輝く『調律の琥珀結晶』が残されていた。',
      { isLegendary: true, speciesId: 'l02_crystal_tuner' }
    );
  },
};
