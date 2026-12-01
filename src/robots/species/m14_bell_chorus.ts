import { handleCommonNeeds, stepAnim, visitSynergyFacility, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m14BellChorus: SpeciesDefinition = {
  id: 'm14_bell_chorus',
  codePrefix: 'BEL',
  dexNumber: 24,
  name: '共鳴チャイム機',
  subtitle: '中型・双鐘ハーモニー型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 24,
  frameHeight: 26,
  shadowRx: 8.5,
  shadowRy: 3.1,
  baseSpeed: 19,
  maxAgeDays: [28, 44],
  nightGlowColor: 'rgba(255, 228, 138, 0.65)',
  description:
    '象牙色の竪琴のようなアーチ胴に2つの黄金ベルを吊るした音楽共生機。歩きながら澄んだ和音を鳴らし、すれ違うロボットたちのアンテナ挨拶を誘発して箱庭の空気を朗らかに保つ。',
  undiscoveredHint: '広場を歩きながら小さな金色の鐘を揺らし、周囲のロボットをご機嫌にする機体がいる。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    if (
      visitSynergyFacility(
        bot,
        'chime_belfry',
        this.baseSpeed,
        'land',
        ctx,
        '共鳴鐘楼の音色に誘われて移動中',
        '共鳴鐘楼のそばで双鐘の合奏を披露中',
        7.5,
        18
      )
    ) {
      return;
    }

    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      bot.actionTimer = 5.5 + ctx.rng() * 4;
      bot.animFrame = 2;
      bot.emote = 'note';
      bot.emoteTimer = 1.5;
      ctx.emitEffect({
        x: bot.x,
        y: bot.y - 5,
        kind: 'pulse_gold',
        maxAge: 0.95,
        radius: 28,
        color: 'rgba(255, 214, 102, 0.5)',
      });
      // Cheer up nearby robots with musical notes!
      let cheered = 0;
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 52) {
          other.emote = 'note';
          other.emoteTimer = 1.1;
          other.energy = Math.min(100, other.energy + 4);
          cheered++;
        }
      }
      if (cheered >= 2) {
        ctx.playGreetingSound();
        ctx.logDiary('共鳴チャイム機が2つの黄金ベルを揺らすと、周りのロボットたちも嬉しそうにアンテナを光らせて応えた。', {
          dedupeKey: 'bell_chorus',
        });
      }
    } else {
      stepAnim(bot, ctx.dt, 4.5, [0, 1]);
    }

    bot.statusText = '黄金の双鐘を響かせながら回廊を行進中';
    wander(bot, this.baseSpeed, 'land', ctx, 110);
  },
};
