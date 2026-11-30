import { stepAnim, wander } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const g04BeaconTower: SpeciesDefinition = {
  id: 'g04_beacon_tower',
  codePrefix: 'PHR',
  dexNumber: 28,
  name: '移動灯台機',
  subtitle: '大型・広域回転照射の主',
  tier: 'large',
  habitat: 'land',
  frameWidth: 38,
  frameHeight: 48,
  shadowRx: 14.5,
  shadowRy: 5,
  baseSpeed: 13,
  maxAgeDays: [44, 68],
  nightGlowColor: 'rgba(255, 226, 118, 0.94)',
  description:
    '赤と純白の縞模様の塔身に4本の安定脚と黄金のフレネル回転灯を備えた大型灯台機。夜間や深い霧の日にも周囲を昼間のように温かく照らし出し、光合成機や夜光ホタル機の拠り所となる。',
  undiscoveredHint: '生態系が栄えた夜や霧のなか、赤白の塔を背負って周囲を照らし歩く移動灯台が現れるという。',
  updateBehavior(bot, ctx) {
    bot.energy = Math.min(100, bot.energy + ctx.dt * 1.4);
    bot.heat = Math.max(10, bot.heat - ctx.dt * 2);

    const isDarkOrMisty = ctx.timePhase === 'night' || ctx.timePhase === 'dusk' || ctx.weather === 'fog';
    if (isDarkOrMisty) {
      bot.statusText = 'フレネル回転灯で夜霧の箱庭を広く照射中';
      // Energize nearby solar/night robots within its 76px light pool!
      for (const other of ctx.robots) {
        if (other.id !== bot.id && Math.hypot(other.x - bot.x, other.y - bot.y) < 76) {
          other.energy = Math.min(100, other.energy + ctx.dt * 5);
        }
      }
      stepAnim(bot, ctx.dt, 3.2, [0, 2]);
      if (ctx.rng() < ctx.dt * 0.015) {
        ctx.logDiary('移動灯台機の黄金の回転灯がゆっくりと水路を照らし、夜の箱庭に穏やかな光の輪を作っている。', {
          dedupeKey: 'beacon_shine',
        });
      }
    } else {
      bot.statusText = '4本の脚で石畳を踏みしめて見回り中';
      stepAnim(bot, ctx.dt, 2.4);
    }

    wander(bot, this.baseSpeed, 'land', ctx, 150);
  },
};
