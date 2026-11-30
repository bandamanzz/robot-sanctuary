import { handleCommonNeeds, ignoreTargetTemporarily, isTargetIgnored, moveToward, stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const m11ChimneyCooler: SpeciesDefinition = {
  id: 'm11_chimney_cooler',
  codePrefix: 'STM',
  dexNumber: 21,
  name: '蒸気冷却機',
  subtitle: '中型・排熱回収蒸気型',
  tier: 'medium',
  habitat: 'land',
  frameWidth: 24,
  frameHeight: 26,
  shadowRx: 9,
  shadowRy: 3.3,
  baseSpeed: 19,
  maxAgeDays: [27, 43],
  nightGlowColor: 'rgba(175, 245, 255, 0.62)',
  description:
    '真紅の丸釜ボディに2本の白い煙突を備えた熱交換ロボット。忙しく働く機体たちのそばへ歩み寄っては余分な排熱を吸い上げ、頭上の煙突から「ぷしゅーっ」と愛らしい白い蒸気輪を吹き上げる。',
  undiscoveredHint: '晴れた日に作業機が集まる場所で、白い蒸気の輪をぷしゅっと吹き上げる赤い釜型の機体が見られる。',
  updateBehavior(bot, ctx) {
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    const warmPeer = ctx.findNearestRobot(
      bot.id,
      bot.x,
      bot.y,
      (other) =>
        !isTargetIgnored(bot, other.id) &&
        other.speciesId !== 'm11_chimney_cooler' &&
        other.heat > 32,
      180
    );

    if (warmPeer) {
      bot.statusText = `${warmPeer.uid} たちの排熱を回収して蒸気冷却中`;
      const near = moveToward(bot, warmPeer.x, warmPeer.y, this.baseSpeed, 'land', ctx, 26);
      if (bot.memory.unreachable === true) {
        ignoreTargetTemporarily(bot, warmPeer.id, 12);
      } else {
        if (near || Math.hypot(warmPeer.x - bot.x, warmPeer.y - bot.y) <= 32) {
          bot.animFrame = 2;
          bot.emote = 'steam';
          bot.emoteTimer = 0.8;
          for (const other of ctx.robots) {
            if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 52) {
              other.heat = Math.max(6, other.heat - ctx.dt * 20);
            }
          }
          bot.heat = Math.max(8, bot.heat - ctx.dt * 12);
        } else {
          stepAnim(bot, ctx.dt, 5);
        }
        return;
      }
    }

    bot.statusText = '煙突を鳴らしながら広場を巡回中';
    wander(bot, this.baseSpeed, 'land', ctx, 100);
    stepAnim(bot, ctx.dt, 4.5);
  },
};
