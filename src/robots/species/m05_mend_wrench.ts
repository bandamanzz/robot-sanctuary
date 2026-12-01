import { handleCommonNeeds, ignoreTargetTemporarily, isTargetIgnored, moveToward, stepAnim, visitSynergyFacility, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m05MendWrench: SpeciesDefinition = {
  id: 'm05_mend_wrench',
  codePrefix: 'MND',
  dexNumber: 15,
  name: '巡回整備機',
  subtitle: '中型・保守修理＆組立型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 26,
  frameHeight: 24,
  shadowRx: 9.5,
  shadowRy: 3.4,
  baseSpeed: 21,
  maxAgeDays: [28, 44],
  nightGlowColor: 'rgba(255, 226, 140, 0.62)',
  description:
    '乳白色の巻貝型ツールシェルを背負い、大きな赤いスパナアームを掲げて走る整備機。経年劣化した機体のネジを締め直して寿命を延ばすほか、落ちている歯車パーツから新しい幼体機を組み上げる。',
  undiscoveredHint: '古くなった機体や歯車パーツのそばへ、大きな赤いレンチを持った整備機が駆けつけることがある。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const patient = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) =>
        !isTargetIgnored(bot, other.id) &&
        other.speciesId !== 'm05_mend_wrench' &&
        (other.ageDays > other.maxAgeDays * 0.52 || other.heat > 55),
      190
    );

    if (patient && bot.actionTimer <= 0) {
      bot.statusText = `${patient.uid} の外装と関節を修理点検中`;
      const near = moveToward(bot, patient.x, patient.y, this.baseSpeed * 1.1, 'land', ctx, 24);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, patient.id, 12);
      } else {
        if (near || Math.hypot(patient.x - bot.x, patient.y - bot.y) <= 30) {
          bot.animFrame = 2;
          patient.ageDays = Math.max(0, patient.ageDays - 4.5);
          patient.heat = Math.max(10, patient.heat - 25);
          patient.energy = Math.min(100, patient.energy + 15);
          bot.actionTimer = 9;
          ctx.emitEffect({
            x: patient.x,
            y: patient.y - 6,
            kind: 'spark',
            maxAge: 0.65,
            radius: 12,
            color: 'rgba(255, 224, 102, 0.85)',
          });
          ctx.logDiary(`巡回整備機が赤いスパナを器用に動かし、長年働いた ${patient.uid} の緩んだネジを丁寧に締め直した。`, {
            dedupeKey: 'mend_repair',
          });
        } else {
          stepAnim(bot, ctx.dt, 5.5);
        }
        return;
      }
    }

    const gear = ctx.findNearestObject(
      bot.x,
      bot.y,
      (o) => !isTargetIgnored(bot, o.id) && o.kind === 'ancient_part_gear',
      180
    );
    if (gear && ctx.robots.length < 52) {
      bot.statusText = '古代の歯車パーツから次世代機を組み上げ中';
      const near = moveToward(bot, gear.x, gear.y, this.baseSpeed, 'land', ctx, 16);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, gear.id, 14);
      } else {
        if (near) {
          bot.animFrame = 2;
          ctx.removeObject(gear.id);
          const tinyPool = [
            't01_march_ant',
            't04_crumb_sweeper',
            't05_spring_flea',
            't06_pill_roller',
            't08_spark_mite',
            't11_prism_snail',
            't12_leaf_glider',
            't13_magnet_twins',
          ];
          const chosen = tinyPool[Math.floor(ctx.rng() * tinyPool.length)];
          const baby = ctx.spawnRobot(chosen, gear.x, gear.y);
          if (baby) {
            ctx.emitEffect({
              x: gear.x,
              y: gear.y,
              kind: 'pulse_cyan',
              maxAge: 0.9,
              radius: 22,
              color: 'rgba(170, 240, 255, 0.75)',
            });
            ctx.logDiary(`巡回整備機が拾い集めた歯車パーツを組み上げ、新しい小型機（${baby.uid}）が元気よく動き出した。`, {
              dedupeKey: 'mend_assemble',
            });
          }
        } else {
          stepAnim(bot, ctx.dt, 5);
        }
        return;
      }
    }

    bot.actionTimer = Math.max(0, bot.actionTimer - ctx.dt);
    if (
      visitSynergyFacility(
        bot,
        'tinker_workshop',
        this.baseSpeed,
        'land',
        ctx,
        '古代パーツ工房へ工具点検に移動中',
        '古代パーツ工房の作業台で整備作業中',
        7.5,
        20
      )
    ) {
      return;
    }
    bot.statusText = '工具箱を揺らしながら整備巡回中';
    wander(bot, this.baseSpeed, 'land', ctx, 110);
    stepAnim(bot, ctx.dt, 5);
  },
};
