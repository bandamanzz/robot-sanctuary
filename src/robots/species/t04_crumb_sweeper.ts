import { canTraverse, handleCommonNeeds, stepAnim, updateFacingSmooth } from '../helpers';
import type { SpeciesDefinition } from '../../types/simulation';

export const t04CrumbSweeper: SpeciesDefinition = {
  id: 't04_crumb_sweeper',
  codePrefix: 'SWP',
  dexNumber: 4,
  name: '微塵スイーパー機',
  subtitle: '極小・目地清掃バグ型',
  tier: 'tiny',
  habitat: 'land',
  frameWidth: 14,
  frameHeight: 14,
  shadowRx: 5.2,
  shadowRy: 2.0,
  baseSpeed: 31,
  maxAgeDays: [17, 27],
  nightGlowColor: 'rgba(170, 248, 255, 0.55)',
  description:
    'コーラルレッドの蒲鉾型ボディに白いチリトリを備えたお掃除バグ。石畳の目地に沿って直角に折れ曲がりながら微小な砂塵を集め、ときおり小さな石材塊へと圧縮還元する。',
  undiscoveredHint: '広い石畳の上を、直角にきびきびと曲がりながら掃除して回る赤い小機体がいる。',
  updateBehavior(bot, ctx) {
    if (bot.carrierId) return;
    if (handleCommonNeeds(bot, this.baseSpeed, this.habitat, ctx)) return;

    let dir = typeof bot.memory.orthoDir === 'number' ? bot.memory.orthoDir : Math.floor(ctx.rng() * 4);
    bot.actionTimer -= ctx.dt;
    if (bot.actionTimer <= 0) {
      dir = (dir + (ctx.rng() < 0.5 ? 1 : 3)) % 4;
      bot.actionTimer = 1.8 + ctx.rng() * 2.2;
    }

    const dirs: Array<[number, number]> = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
    const [dx, dy] = dirs[dir];
    const nx = bot.x + dx * this.baseSpeed * ctx.dt;
    const ny = bot.y + dy * this.baseSpeed * ctx.dt;

    if (canTraverse(nx, ny, 'land', ctx)) {
      bot.x = nx;
      bot.y = ny;
      if (dx !== 0) updateFacingSmooth(bot, dx, ctx.dt);
      bot.memory.orthoDir = dir;
      stepAnim(bot, ctx.dt, 9);
    } else {
      // Pick an open orthogonal direction so corners never trap the sweeper
      for (const offset of [1, 3, 2]) {
        const candDir = (dir + offset) % 4;
        const [cdx, cdy] = dirs[candDir];
        if (canTraverse(bot.x + cdx * 8, bot.y + cdy * 8, 'land', ctx)) {
          bot.memory.orthoDir = candDir;
          break;
        }
      }
      bot.actionTimer = 1.5;
    }

    // Accumulate swept dust into recycled stone part occasionally
    const dust = (typeof bot.memory.dust === 'number' ? bot.memory.dust : 0) + ctx.dt;
    bot.memory.dust = dust;
    if (dust >= 38) {
      bot.memory.dust = 0;
      bot.animFrame = 2;
      if (ctx.objects.filter((o) => o.kind === 'ancient_part_stone').length < 6) {
        ctx.spawnObject({
          kind: 'ancient_part_stone',
          x: bot.x,
          y: bot.y,
          energy: 25,
          stage: 1,
          ttl: 180,
        });
        ctx.logDiary('微塵スイーパー機が石畳の隙間から集めた砂粒を固め、小さな石材ブロックをぽろりと排出した。', {
          dedupeKey: 'sweeper_compact',
        });
      }
    }

    bot.statusText = '石畳の目地に沿って微塵を清掃中';
  },
};
