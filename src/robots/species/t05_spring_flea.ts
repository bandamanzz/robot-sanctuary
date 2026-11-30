import { canTraverse, handleCommonNeeds } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t05SpringFlea: SpeciesDefinition = {
  id: 't05_spring_flea',
  codePrefix: 'HOP',
  dexNumber: 5,
  name: '跳躍ノミ機',
  subtitle: '極小・コイル跳躍型',
  tier: 'tiny',
  habitat: 'land',
  frameWidth: 14,
  frameHeight: 16,
  shadowRx: 4.5,
  shadowRy: 1.8,
  baseSpeed: 54,
  maxAgeDays: [14, 24],
  nightGlowColor: 'rgba(255, 210, 110, 0.6)',
  description:
    '鮮やかなオレンジ色のカプセル胴に白いコイルバネ脚を装着した跳躍機。歩く代わりに放物線を描いてぴょんぴょんと跳ね回り、狭い水路なら一息に飛び越えてしまう。',
  undiscoveredHint: '石畳の上や水路の縁を、小さなオレンジ色の影がバネで跳ね回っていることがある。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;
    if (bot.hopZ <= 0.1 && handleCommonNeeds(bot, 26, this.habitat, ctx)) return;

    const hopProg = typeof bot.memory.hopProg === 'number' ? bot.memory.hopProg : -1;

    if (hopProg >= 0 && hopProg < 1 && bot.targetX !== null && bot.targetY !== null) {
      const nextProg = Math.min(1, hopProg + ctx.dt * 2.3);
      bot.memory.hopProg = nextProg;

      const sx = typeof bot.memory.startX === 'number' ? bot.memory.startX : bot.x;
      const sy = typeof bot.memory.startY === 'number' ? bot.memory.startY : bot.y;
      bot.x = sx + (bot.targetX - sx) * nextProg;
      bot.y = sy + (bot.targetY - sy) * nextProg;
      bot.hopZ = Math.sin(nextProg * Math.PI) * 14;
      bot.animFrame = nextProg < 0.75 ? 1 : 2;
      bot.statusText = 'コイル脚でぴょんと空中跳躍中';

      if (nextProg >= 1) {
        bot.hopZ = 0;
        bot.animFrame = 0;
        bot.memory.hopProg = -1;
        bot.actionTimer = 0.65 + ctx.rng() * 0.9;
      }
      return;
    }

    // Crouch on ground waiting for next leap
    bot.hopZ = 0;
    bot.animFrame = 0;
    bot.actionTimer -= ctx.dt;
    bot.statusText = '次のジャンプ先を狙ってバネを圧縮中';

    if (bot.actionTimer <= 0) {
      for (let i = 0; i < 12; i++) {
        const angle = ctx.rng() * Math.PI * 2;
        const dist = 28 + ctx.rng() * 38; // Can leap right across 2-tile canals (32px)!
        const tx = Math.max(20, Math.min(ctx.worldWidth - 20, bot.x + Math.cos(angle) * dist));
        const ty = Math.max(20, Math.min(ctx.worldHeight - 20, bot.y + Math.sin(angle) * dist));
        if (canTraverse(tx, ty, 'land', ctx)) {
          bot.memory.startX = bot.x;
          bot.memory.startY = bot.y;
          bot.targetX = tx;
          bot.targetY = ty;
          bot.facing = tx >= bot.x ? 1 : -1;
          bot.memory.hopProg = 0.01;
          break;
        }
      }
    }
  },
};
