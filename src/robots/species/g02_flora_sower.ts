import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const g02FloraSower: SpeciesDefinition = {
  id: 'g02_flora_sower',
  codePrefix: 'SWR',
  dexNumber: 26,
  name: '発光播種機',
  subtitle: '大型・星草播種の主',
  tier: 'large',
  habitat: 'land',
  frameWidth: 42,
  frameHeight: 46,
  shadowRx: 15,
  shadowRy: 5.2,
  baseSpeed: 15,
  maxAgeDays: [42, 64],
  nightGlowColor: 'rgba(255, 224, 128, 0.78)',
  description:
    '珊瑚色の枝角に光る種子の房を実らせた鹿型の大型機。長い4本脚で静かに遺跡を歩み、その足跡に沿って淡く輝く『発光草』を芽吹かせ、夜の箱庭に美しい光の小径を描き出す。',
  undiscoveredHint: '緑が育ち生態系が落ち着くと、歩いた跡に光る草を咲かせる大きな枝角の主が現れるという。',
  updateBehavior(bot, ctx) {
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.3);
    bot.heat = Math.max(8, bot.heat - ctx.dt * 2.5);

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 9 + ctx.rng() * 6;
      const herbCount = ctx.objects.filter((o) => o.kind === 'glow_herb').length;
      const tile = ctx.getTileAtPixel(bot.x, bot.y);
      if (herbCount < 14 && (tile === 'stone' || tile === 'moss')) {
        bot.animFrame = 2;
        ctx.spawnObject({
          kind: 'glow_herb',
          x: bot.x - bot.facing * 12,
          y: bot.y + 2,
          energy: 45,
          stage: 1,
          ttl: 145,
        });
        ctx.logDiary('発光播種機がゆったりと歩みを進めた跡に、ほのかな光を宿す小さな『発光草』が静かに芽吹いた。', {
          dedupeKey: 'sower_plant',
        });
      }
    } else {
      stepAnim(bot, ctx.dt, 3.0);
    }

    bot.statusText = '歩いた足跡にほのかに光る発光草を播種中';
    wander(bot, this.baseSpeed, 'land', ctx, 165);
  },
};
