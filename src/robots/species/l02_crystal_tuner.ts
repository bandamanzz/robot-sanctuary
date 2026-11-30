import { moveToward, stepAnim } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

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
    bot.hopZ = 7 + Math.sin(bot.animTimer * 2.0) * 2.5;

    if (bot.targetX === null || bot.targetY === null) {
      bot.targetX = 360 + ctx.rng() * 240;
      bot.targetY = 210 + ctx.rng() * 190;
    }

    const arrived = moveToward(bot, bot.targetX, bot.targetY, this.baseSpeed, 'hover', ctx, 12);
    if (arrived) {
      bot.targetX = null;
      bot.targetY = null;
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 2.6;
      bot.animFrame = 2;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y,
        kind: 'star_ring',
        maxAge: 1.4,
        radius: 62,
        color: 'rgba(255, 198, 74, 0.8)',
      });
      // Harmonize & recharge all robots in sanctuary!
      for (const other of ctx.robots) {
        if (other.id !== bot.id) {
          other.energy = Math.min(100, other.energy + 18);
          other.heat = Math.max(8, other.heat - 12);
        }
      }
    } else if (bot.actionTimer < 2.0) {
      stepAnim(bot, ctx.dt, 3.5);
    }

    bot.statusText = '六翼の黄金音叉を共鳴させ箱庭全体の波長を調律中';
  },
  onDepart(bot, ctx) {
    const landSpot =
      ctx.findNearestTile(bot.x, bot.y, (t) => t === 'plaza' || t === 'stone' || t === 'moss', 12) ?? {
        x: 480,
        y: 290,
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
