import { getRobotFrameMetrics, type LoadedAssets } from '../assets/assetLoader';
import { SPECIES_MAP } from '../robots/registry';
import type { EcosystemEngine } from '../simulation/ecosystemEngine';
import type { FacilityInstance, RobotInstance, TileKind, ToolMode, WorldObject, WorldObjectKind } from '../types/simulation';
import { FACILITY_MAP } from '../world/facilities';
import { TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from '../world/sanctuaryMap';
import { getAmbientTint } from '../world/weatherAndTime';

const OBJECT_SPRITE_INDEX: Record<WorldObjectKind, number> = {
  energy_crystal: 0,
  player_crystal: 1,
  ancient_part_gear: 2,
  ancient_part_stone: 3,
  stone_tower: 4, // + (stage - 1) -> 4, 5, 6
  moss_ball: 7,
  glow_herb: 8,
  relic_astral: 9,
  relic_harmonic: 10,
  relic_primordial: 11,
  relic_phoenix: 12,
};

interface MeteorParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export class SanctuaryCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private assets: LoadedAssets;

  public zoom = 2; // Strict integer physical pixel scale (>= 1)
  public dpr = 1;
  public camX = WORLD_WIDTH / 2;
  public camY = WORLD_HEIGHT / 2;

  private initializedZoom = false;
  private animClock = 0;
  private meteors: MeteorParticle[] = [];

  constructor(canvas: HTMLCanvasElement, assets: LoadedAssets) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.assets = assets;
    this.resizeToContainer();
  }

  public get maxZoom(): number {
    return Math.max(4, this.dpr * 4);
  }

  public get defaultZoom(): number {
    const cssW = this.canvas.width / Math.max(1, this.dpr);
    if (cssW < 640) {
      // Comfortable thumb-tappable pixel scale on smartphones while still strict integer physical px!
      return Math.max(1, Math.round(this.dpr * 1.35));
    }
    if (cssW < 1024) {
      return Math.max(1, Math.round(this.dpr * 1.5));
    }
    return this.dpr * 2;
  }

  public get displayZoomLabel(): string {
    const cssScale = this.zoom / Math.max(1, this.dpr);
    const rounded = Math.round(cssScale * 10) / 10;
    return Number.isInteger(rounded) ? `${rounded}x` : `${rounded.toFixed(1)}x`;
  }

  public resizeToContainer(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    if (!rect || rect.width < 10 || rect.height < 10) return;
    const nextDpr = Math.max(1, Math.min(3, Math.round(window.devicePixelRatio || 1)));
    const w = Math.max(240, Math.floor(rect.width * nextDpr));
    const h = Math.max(180, Math.floor(rect.height * nextDpr));

    if (this.canvas.width !== w || this.canvas.height !== h || this.dpr !== nextDpr) {
      const prevCssScale = this.initializedZoom ? this.zoom / Math.max(1, this.dpr) : null;
      this.dpr = nextDpr;
      this.canvas.width = w;
      this.canvas.height = h;

      if (!this.initializedZoom) {
        this.zoom = this.defaultZoom;
        this.initializedZoom = true;
      } else if (prevCssScale !== null) {
        this.zoom = Math.max(1, Math.min(this.maxZoom, Math.round(prevCssScale * this.dpr)));
      }
      this.clampCamera();
    }
    this.ctx.imageSmoothingEnabled = false;
  }

  public setZoom(nextZoom: number): void {
    this.zoom = Math.max(1, Math.min(this.maxZoom, Math.round(nextZoom)));
    this.clampCamera();
  }

  public setPhysicalZoomAt(nextZoom: number, clientX: number, clientY: number): void {
    const clamped = Math.max(1, Math.min(this.maxZoom, Math.round(nextZoom)));
    if (clamped === this.zoom) return;

    const before = this.screenToWorld(clientX, clientY);
    this.zoom = clamped;
    const after = this.screenToWorld(clientX, clientY);
    this.camX += before.x - after.x;
    this.camY += before.y - after.y;
    this.clampCamera();
  }

  public stepZoom(dir: -1 | 1, clientX?: number, clientY?: number): void {
    const step = this.dpr >= 3 && this.zoom >= 4 ? 2 : 1;
    const target = this.zoom + dir * step;
    if (clientX !== undefined && clientY !== undefined) {
      this.setPhysicalZoomAt(target, clientX, clientY);
    } else {
      this.setZoom(target);
    }
  }

  public resetView(): void {
    this.zoom = this.defaultZoom;
    this.camX = WORLD_WIDTH / 2;
    this.camY = WORLD_HEIGHT / 2;
    this.clampCamera();
  }

  public cssRadiusToWorld(cssPx: number): number {
    return (cssPx * this.dpr) / Math.max(1, this.zoom);
  }

  public screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / Math.max(1, rect.width);
    const scaleY = this.canvas.height / Math.max(1, rect.height);
    const sx = (clientX - rect.left) * scaleX;
    const sy = (clientY - rect.top) * scaleY;

    const viewW = this.canvas.width / this.zoom;
    const viewH = this.canvas.height / this.zoom;
    const originX = Math.round(this.camX - viewW / 2);
    const originY = Math.round(this.camY - viewH / 2);

    return {
      x: originX + sx / this.zoom,
      y: originY + sy / this.zoom,
    };
  }

  public clampCamera(): void {
    const viewW = this.canvas.width / Math.max(1, this.zoom);
    const viewH = this.canvas.height / Math.max(1, this.zoom);
    const pad = 24;

    if (viewW >= WORLD_WIDTH + pad * 2) {
      this.camX = WORLD_WIDTH / 2;
    } else {
      const minX = Math.min(WORLD_WIDTH / 2, viewW / 2 - pad);
      const maxX = Math.max(WORLD_WIDTH / 2, WORLD_WIDTH - viewW / 2 + pad);
      this.camX = Math.max(minX, Math.min(maxX, this.camX));
    }

    if (viewH >= WORLD_HEIGHT + pad * 2) {
      this.camY = WORLD_HEIGHT / 2;
    } else {
      const minY = Math.min(WORLD_HEIGHT / 2, viewH / 2 - pad);
      const maxY = Math.max(WORLD_HEIGHT / 2, WORLD_HEIGHT - viewH / 2 + pad);
      this.camY = Math.max(minY, Math.min(maxY, this.camY));
    }
  }

  private getTileSpriteSlot(kind: TileKind, variant: number, waterFrame: number): number {
    switch (kind) {
      case 'stone':
        return variant % 2 === 0 ? 0 : 1;
      case 'plaza':
        return 2;
      case 'dry_canal':
        return 3;
      case 'moss':
        return variant % 2 === 0 ? 4 : 5;
      case 'canal_water':
        return waterFrame === 0 ? 6 : 7;
      case 'basin_water':
        return waterFrame === 0 ? 8 : 9;
      case 'bridge_h':
        return 10;
      case 'bridge_v':
        return 11;
      case 'pillar':
        return 12;
      case 'sluice_closed':
        return 13;
      case 'sluice_open':
        return 14;
      case 'core':
        return 15;
    }
  }

  public render(engine: EcosystemEngine, realDt: number, activeTool: ToolMode): void {
    this.animClock += realDt;
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // Smooth camera tracking when following an individual robot
    if (engine.trackedRobotId) {
      const target = engine.robots.find((r) => r.id === engine.trackedRobotId);
      if (target) {
        const lerp = 1 - Math.exp(-realDt * 6.5);
        this.camX += (target.x - this.camX) * lerp;
        this.camY += (target.y - this.camY) * lerp;
      }
    }
    this.clampCamera();

    // Clear deep background outside world edges
    ctx.fillStyle = '#11171e';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const viewW = this.canvas.width / this.zoom;
    const viewH = this.canvas.height / this.zoom;
    const originX = Math.round(this.camX - viewW / 2);
    const originY = Math.round(this.camY - viewH / 2);

    ctx.save();
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-originX, -originY);

    // 1. Render Terrain Tiles (Low-saturation cool slate, sage, deep teal-navy)
    const waterFrame = Math.floor(this.animClock * 1.6) % 2;
    const startCol = Math.max(0, Math.floor(originX / TILE_SIZE) - 1);
    const endCol = Math.min(engine.map.cols - 1, Math.ceil((originX + viewW) / TILE_SIZE) + 1);
    const startRow = Math.max(0, Math.floor(originY / TILE_SIZE) - 1);
    const endRow = Math.min(engine.map.rows - 1, Math.ceil((originY + viewH) / TILE_SIZE) + 1);

    for (let ty = startRow; ty <= endRow; ty++) {
      for (let tx = startCol; tx <= endCol; tx++) {
        const kind = engine.map.getTile(tx, ty);
        const variant = engine.map.getStoneVariant(tx, ty);
        const slot = this.getTileSpriteSlot(kind, variant, waterFrame);
        ctx.drawImage(
          this.assets.tileset,
          slot * TILE_SIZE,
          0,
          TILE_SIZE,
          TILE_SIZE,
          tx * TILE_SIZE,
          ty * TILE_SIZE,
          TILE_SIZE,
          TILE_SIZE
        );
      }
    }

    // Subtle world border frame
    ctx.strokeStyle = '#25303b';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, WORLD_WIDTH - 1, WORLD_HEIGHT - 1);

    // Highlight interactive Sluice Gates gently (stronger when Sluice tool active)
    for (const gate of engine.map.sluiceGates) {
      const gx = gate.tx * TILE_SIZE;
      const gy = gate.ty * TILE_SIZE;
      if (activeTool === 'sluice') {
        ctx.strokeStyle = gate.isOpen ? 'rgba(98, 182, 203, 0.9)' : 'rgba(235, 168, 58, 0.9)';
        ctx.strokeRect(gx - 1.5, gy - 1.5, TILE_SIZE + 3, TILE_SIZE + 3);
      } else {
        ctx.fillStyle = gate.isOpen ? 'rgba(98, 182, 203, 0.45)' : 'rgba(235, 168, 58, 0.45)';
        ctx.fillRect(gx + 6, gy - 3, 4, 2);
      }
    }

    // 2. Apply Day/Dusk/Night/Dawn Ambient Tint on Ground BEFORE drawing luminous cores & robots!
    const { color: tintColor, darkness } = getAmbientTint(engine.dayProgress);
    if (darkness > 0.01) {
      ctx.fillStyle = tintColor;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }

    // Nighttime soft lantern/lighthouse/herb/crystal light pools on ground
    if (darkness > 0.2) {
      for (const obj of engine.objects) {
        if (
          obj.kind === 'glow_herb' ||
          obj.kind === 'player_crystal' ||
          obj.kind === 'energy_crystal' ||
          obj.kind.startsWith('relic_')
        ) {
          const r = obj.kind === 'glow_herb' ? 18 : 28;
          const grad = ctx.createRadialGradient(obj.x, obj.y, 2, obj.x, obj.y, r);
          grad.addColorStop(0, `rgba(255, 224, 140, ${(0.22 * darkness).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 224, 140, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(obj.x, obj.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Illuminated facilities cast gentle ambient pools at night
      for (const fac of engine.facilities) {
        const def = FACILITY_MAP.get(fac.kind);
        if (def && def.nightGlowColor && def.nightGlowRadius) {
          const rad = def.nightGlowRadius + (fac.activeTimer > 0 ? 10 : 0);
          const grad = ctx.createRadialGradient(fac.x, fac.y - 6, 4, fac.x, fac.y - 6, rad);
          grad.addColorStop(0, def.nightGlowColor);
          grad.addColorStop(1, 'rgba(255, 224, 140, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(fac.x, fac.y - 6, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Lighthouse, Sun Chariot & Lantern guide bots illuminate wide warm circles at night!
      for (const bot of engine.robots) {
        if (
          bot.speciesId === 'g04_beacon_tower' ||
          bot.speciesId === 'g09_sun_chariot' ||
          bot.speciesId === 'm08_lantern_guide' ||
          bot.speciesId === 'p03_mist_gondola'
        ) {
          const rad = bot.speciesId === 'g04_beacon_tower' || bot.speciesId === 'g09_sun_chariot' ? 76 : 44;
          const grad = ctx.createRadialGradient(bot.x, bot.y, 4, bot.x, bot.y, rad);
          grad.addColorStop(0, `rgba(255, 212, 118, ${(0.26 * darkness).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 212, 118, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(bot.x, bot.y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 3. Render Floating Ripples & Pulse Rings
    for (const fx of engine.effects) {
      const t = fx.age / fx.maxAge;
      const curR = Math.max(1, fx.radius * (0.25 + 0.75 * t));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = fx.kind === 'star_ring' ? 1.5 : 1;
      ctx.beginPath();
      if (fx.kind === 'ripple') {
        ctx.ellipse(Math.round(fx.x), Math.round(fx.y), curR, curR * 0.52, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(Math.round(fx.x), Math.round(fx.y), curR, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 4. Depth-sort World Objects, Facilities, and Robots by ground Y coordinate
    type RenderItem =
      | { kind: 'obj'; y: number; obj: WorldObject }
      | { kind: 'fac'; y: number; fac: FacilityInstance }
      | { kind: 'bot'; y: number; bot: RobotInstance };

    const items: RenderItem[] = [];
    for (const obj of engine.objects) {
      items.push({ kind: 'obj', y: obj.y, obj });
    }
    for (const fac of engine.facilities) {
      items.push({ kind: 'fac', y: fac.y, fac });
    }
    for (const bot of engine.robots) {
      // Passengers on Ark Carrier render slightly after the carrier so they appear on top of its deck!
      const sortY = bot.carrierId ? bot.y + 18 : bot.y;
      items.push({ kind: 'bot', y: sortY, bot });
    }
    items.sort((a, b) => a.y - b.y);

    for (const item of items) {
      if (item.kind === 'obj') {
        this.drawWorldObject(item.obj);
      } else if (item.kind === 'fac') {
        this.drawFacility(item.fac, engine.selectedFacilityId === item.fac.id, activeTool === 'facility');
      } else {
        this.drawRobot(item.bot, darkness, engine.trackedRobotId === item.bot.id);
      }
    }

    // 5. Render Weather Overlays
    this.drawWeatherOverlay(engine, realDt, originX, originY, viewW, viewH);

    ctx.restore();
  }

  private drawFacility(fac: FacilityInstance, isSelected: boolean, isFacilityTool: boolean): void {
    const def = FACILITY_MAP.get(fac.kind);
    if (!def) return;
    const ctx = this.ctx;
    const x = Math.round(fac.x);
    const y = Math.round(fac.y);

    // Subtle synergy area ring when selected or arranging facilities
    if (isSelected || isFacilityTool) {
      ctx.save();
      ctx.strokeStyle = isSelected ? 'rgba(98, 182, 203, 0.55)' : 'rgba(235, 168, 58, 0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(x, y, def.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Soft elliptical architectural base shadow
    ctx.fillStyle = 'rgba(8, 11, 16, 0.48)';
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 13, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp 32x32 pixel-art facility sprite (idle frame 0 or active frame 1)
    const isActive = fac.activeTimer > 0;
    const slot = def.spriteIndex * 2 + (isActive ? 1 : 0);
    const drawX = x - 16;
    const drawY = y - 26;
    ctx.drawImage(this.assets.facilities, slot * 32, 0, 32, 32, drawX, drawY, 32, 32);

    if (isSelected) {
      const bx = drawX - 2;
      const by = drawY - 2;
      const bw = 36;
      const bh = 36;
      ctx.strokeStyle = '#62b6cb';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx, by + 5); ctx.lineTo(bx, by); ctx.lineTo(bx + 5, by);
      ctx.moveTo(bx + bw - 5, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + 5);
      ctx.moveTo(bx, by + bh - 5); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + 5, by + bh);
      ctx.moveTo(bx + bw - 5, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - 5);
      ctx.stroke();
    }
  }

  private drawWorldObject(obj: WorldObject): void {
    const ctx = this.ctx;
    let slot = OBJECT_SPRITE_INDEX[obj.kind] ?? 0;
    if (obj.kind === 'stone_tower') {
      const st = Math.max(1, Math.min(3, Math.floor(obj.stage)));
      slot = 4 + (st - 1);
    }

    const x = Math.round(obj.x);
    const y = Math.round(obj.y);

    // Subtle ground shadow under world objects
    ctx.fillStyle = 'rgba(10, 14, 20, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x, y + 5, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(this.assets.objects, slot * 24, 0, 24, 24, x - 12, y - 16, 24, 24);
  }

  private drawRobot(bot: RobotInstance, darkness: number, isTracked: boolean): void {
    const sp = SPECIES_MAP.get(bot.speciesId);
    const img = this.assets.robots.get(bot.speciesId);
    if (!sp || !img) return;

    const ctx = this.ctx;
    const { frameW, frameH, frameCount } = getRobotFrameMetrics(img);
    const frameIdx = Math.max(0, Math.min(frameCount - 1, bot.animFrame));

    const gx = Math.round(bot.x);
    const gy = Math.round(bot.y);
    const lift = Math.round(bot.hopZ);

    // Mandatory elliptical drop shadow beneath every robot's feet!
    if (!bot.carrierId) {
      const shadowScale = Math.max(0.55, 1 - lift * 0.03);
      ctx.fillStyle = 'rgba(8, 11, 16, 0.52)';
      ctx.beginPath();
      ctx.ellipse(
        gx,
        gy + 1,
        sp.shadowRx * shadowScale,
        sp.shadowRy * shadowScale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Subtle warm eye/core glow at night so figure visibility never drops
    if (darkness > 0.22) {
      const glowR = Math.max(10, frameW * 0.58);
      const grad = ctx.createRadialGradient(gx, gy - frameH * 0.35 - lift, 1, gx, gy - frameH * 0.35 - lift, glowR);
      grad.addColorStop(0, sp.nightGlowColor);
      grad.addColorStop(1, 'rgba(255, 220, 150, 0)');
      ctx.save();
      ctx.globalAlpha = Math.min(0.65, darkness * 0.65);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy - frameH * 0.35 - lift, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw crisp external PNG frame
    const drawY = gy - frameH + 4 - lift;
    ctx.save();
    if (bot.facing === -1) {
      ctx.translate(gx, drawY);
      ctx.scale(-1, 1);
      ctx.drawImage(img, frameIdx * frameW, 0, frameW, frameH, -Math.floor(frameW / 2), 0, frameW, frameH);
    } else {
      ctx.drawImage(
        img,
        frameIdx * frameW,
        0,
        frameW,
        frameH,
        gx - Math.floor(frameW / 2),
        drawY,
        frameW,
        frameH
      );
    }
    ctx.restore();

    // Tracked robot subtle corner reticle
    if (isTracked) {
      const bx = gx - Math.floor(frameW / 2) - 3;
      const by = drawY - 3;
      const bw = frameW + 6;
      const bh = frameH + 6;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx, by + 4); ctx.lineTo(bx, by); ctx.lineTo(bx + 4, by);
      ctx.moveTo(bx + bw - 4, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + 4);
      ctx.moveTo(bx, by + bh - 4); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + 4, by + bh);
      ctx.moveTo(bx + bw - 4, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - 4);
      ctx.stroke();
    }

    // Cute pixel emotes (Zzz, antenna greeting flash, spark, note, steam)
    if (bot.emote !== 'none') {
      this.drawEmote(gx, drawY - 4, bot.emote);
    }
  }

  private drawEmote(x: number, y: number, emote: RobotInstance['emote']): void {
    const ctx = this.ctx;
    const bob = Math.round(Math.sin(this.animClock * 5) * 1.5);
    if (emote === 'zzz') {
      ctx.fillStyle = '#e8f1f8';
      ctx.font = '500 7px monospace';
      ctx.fillText('zZ', x + 2, y + bob);
    } else if (emote === 'greet') {
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(x - 1, y - 3 + bob, 3, 1);
      ctx.fillRect(x, y - 4 + bob, 1, 3);
    } else if (emote === 'heart') {
      ctx.fillStyle = '#ff6b8b';
      ctx.fillRect(x - 2, y - 3 + bob, 2, 2);
      ctx.fillRect(x + 1, y - 3 + bob, 2, 2);
      ctx.fillRect(x - 1, y - 1 + bob, 3, 2);
    } else if (emote === 'spark') {
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(x, y - 3 + bob, 2, 2);
    } else if (emote === 'curious') {
      ctx.fillStyle = '#ffd166';
      ctx.font = '600 8px monospace';
      ctx.fillText('?', x - 2, y + bob);
    } else if (emote === 'note') {
      ctx.fillStyle = '#ffd86b';
      ctx.fillRect(x, y - 4 + bob, 3, 1);
      ctx.fillRect(x, y - 4 + bob, 1, 4);
      ctx.fillRect(x - 1, y - 1 + bob, 2, 2);
    } else if (emote === 'steam') {
      ctx.fillStyle = 'rgba(245, 250, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(x, y - 3 + bob, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawWeatherOverlay(
    engine: EcosystemEngine,
    dt: number,
    ox: number,
    oy: number,
    vw: number,
    vh: number
  ): void {
    const ctx = this.ctx;
    if (engine.weather === 'rain') {
      ctx.strokeStyle = 'rgba(168, 206, 230, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const t = this.animClock * 260;
      for (let i = 0; i < 65; i++) {
        const rx = ox + ((i * 97 + t * 0.55) % (vw + 40)) - 20;
        const ry = oy + ((i * 53 + t) % (vh + 40)) - 20;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3, ry + 8);
      }
      ctx.stroke();
    } else if (engine.weather === 'fog') {
      const shift = Math.sin(this.animClock * 0.35) * 30;
      ctx.fillStyle = 'rgba(195, 214, 226, 0.14)';
      ctx.fillRect(ox, oy, vw, vh);
      for (let b = 0; b < 4; b++) {
        const by = oy + ((b * 140 + this.animClock * 8) % vh);
        ctx.fillStyle = 'rgba(210, 226, 236, 0.08)';
        ctx.fillRect(ox - 40 + shift * (b % 2 === 0 ? 1 : -1), by, vw + 80, 44);
      }
    } else if (engine.weather === 'meteor_shower') {
      if (Math.random() < dt * 3.8 && this.meteors.length < 8) {
        this.meteors.push({
          x: ox + Math.random() * vw + 60,
          y: oy + Math.random() * (vh * 0.55),
          vx: -180 - Math.random() * 90,
          vy: 95 + Math.random() * 55,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.35,
        });
      }
    } else if (engine.weather === 'aurora_night') {
      // Soft translucent emerald & rose aurora curtains gently undulating in upper sky
      ctx.save();
      for (let band = 0; band < 3; band++) {
        const waveY = oy + vh * (0.14 + band * 0.12) + Math.sin(this.animClock * 0.8 + band * 1.4) * 14;
        const grad = ctx.createLinearGradient(ox, waveY - 28, ox, waveY + 28);
        grad.addColorStop(0, 'rgba(110, 230, 200, 0)');
        grad.addColorStop(
          0.5,
          band % 2 === 0 ? 'rgba(110, 235, 205, 0.11)' : 'rgba(255, 165, 210, 0.09)'
        );
        grad.addColorStop(1, 'rgba(110, 230, 200, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(ox, waveY - 28, vw, 56);
      }
      ctx.restore();
    } else if (engine.weather === 'pollen_wind') {
      // Drifting warm peach & pale-gold pixel petals across breeze
      const t = this.animClock * 42;
      for (let i = 0; i < 36; i++) {
        const px = ox + ((i * 83 + t * 1.35) % (vw + 20)) - 10;
        const py = oy + ((i * 61 + t * 0.55 + Math.sin(this.animClock * 2 + i) * 6) % (vh + 20)) - 10;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 130, 0.72)' : 'rgba(255, 168, 182, 0.72)';
        ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
      }
    } else if (engine.weather === 'solar_halo') {
      // Gentle warm golden solar halo centered around Ancient Core
      const grad = ctx.createRadialGradient(480, 304, 16, 480, 304, 190);
      grad.addColorStop(0, 'rgba(255, 226, 128, 0.15)');
      grad.addColorStop(0.6, 'rgba(255, 204, 96, 0.07)');
      grad.addColorStop(1, 'rgba(255, 204, 96, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(480, 304, 190, 0, Math.PI * 2);
      ctx.fill();
    } else if (engine.weather === 'crystal_bloom') {
      // Twinkling starlight glints rising softly across flagstones
      for (let i = 0; i < 20; i++) {
        const phase = (this.animClock * 1.8 + i * 0.7) % 1;
        if (phase < 0.55) {
          const gx = ox + ((i * 137) % vw);
          const gy = oy + ((i * 89) % vh) - phase * 10;
          ctx.fillStyle = `rgba(185, 245, 255, ${(0.65 - phase).toFixed(2)})`;
          ctx.fillRect(Math.round(gx), Math.round(gy), 2, 2);
        }
      }
    }

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.life >= m.maxLife) {
        this.meteors.splice(i, 1);
        continue;
      }
      const alpha = 1 - m.life / m.maxLife;
      ctx.strokeStyle = `rgba(255, 238, 170, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * 0.09, m.y - m.vy * 0.09);
      ctx.stroke();
    }
  }
}
