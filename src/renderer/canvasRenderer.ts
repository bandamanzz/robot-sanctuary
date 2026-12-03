import { getRobotFrameMetrics, type LoadedAssets } from '../assets/assetLoader';
import { SPECIES_MAP } from '../robots/registry';
import type { EcosystemEngine } from '../simulation/ecosystemEngine';
import { EGG_META, getEggStage } from '../simulation/eggSystem';
import type {
  EventVisualActor,
  FacilityInstance,
  MechanicalEgg,
  RobotInstance,
  TileKind,
  ToolMode,
  WorldObject,
  WorldObjectKind,
} from '../types/simulation';
import { FACILITY_MAP } from '../world/facilities';
import { CORE_X, CORE_Y, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from '../world/sanctuaryMap';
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

interface LegendaryTrailPoint {
  x: number;
  y: number;
  hopZ: number;
  age: number;
  maxAge: number;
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
  private legendaryTrails = new Map<string, { speciesId: string; points: LegendaryTrailPoint[]; sampleTimer: number }>();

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

  public focusWorldPoint(wx: number, wy: number): void {
    this.camX = wx;
    this.camY = wy;
    this.clampCamera();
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
    let shakeX = 0;
    let shakeY = 0;
    if (engine.screenShake) {
      const s = engine.screenShake;
      const decay = Math.max(0, 1 - s.elapsed / Math.max(0.01, s.duration));
      const amp = s.intensity * decay * decay;
      shakeX = Math.round(Math.sin(this.animClock * 92) * amp);
      shakeY = Math.round(Math.cos(this.animClock * 119) * amp * 0.85);
    }
    const originX = Math.round(this.camX - viewW / 2) + shakeX;
    const originY = Math.round(this.camY - viewH / 2) + shakeY;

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

    // 2b. Master Collection Golden Emblem around Central Ancient Core when 52/52 complete
    if (engine.getCollectionPerks().isComplete) {
      ctx.save();
      const rot = this.animClock * 0.45;
      ctx.strokeStyle = 'rgba(255, 214, 102, 0.48)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(CORE_X, CORE_Y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = rot + (i * Math.PI) / 4;
        const x1 = CORE_X + Math.cos(a) * 26;
        const y1 = CORE_Y + Math.sin(a) * 26;
        const x2 = CORE_X + Math.cos(a) * 35;
        const y2 = CORE_Y + Math.sin(a) * 35;
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 3. Render Floating Ripples, Pulse Rings, Predation Bursts, Egg Hatches & Legendary Shockwaves
    for (const fx of engine.effects) {
      const t = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.maxAge)));
      const curR = Math.max(1, fx.radius * (0.24 + 0.76 * t));
      const cx = Math.round(fx.x);
      const cy = Math.round(fx.y);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = fx.kind === 'star_ring' ? 1.5 : 1;

      if (fx.kind === 'ripple') {
        ctx.beginPath();
        ctx.ellipse(cx, cy, curR, curR * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.kind === 'predation_burst') {
        // Sharp crimson-amber mechanical capture shockwave + energy shards
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = 'rgba(255, 118, 86, 0.92)';
        ctx.beginPath();
        ctx.arc(cx, cy, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffd166';
        for (let k = 0; k < 6; k++) {
          const a = k * (Math.PI / 3) + t * 0.8;
          const sx = Math.round(cx + Math.cos(a) * (curR * 0.85));
          const sy = Math.round(cy + Math.sin(a) * (curR * 0.65));
          ctx.fillRect(sx - 1, sy - 1, 2, 2);
        }
      } else if (fx.kind === 'egg_hatch') {
        // Warm radiant shell shards popping outward + birth halo
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = fx.color;
        ctx.beginPath();
        ctx.arc(cx, cy, curR, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = k * (Math.PI / 4) + 0.2;
          const dist = 4 + t * (curR * 0.9);
          const sx = Math.round(cx + Math.cos(a) * dist);
          const sy = Math.round(cy + Math.sin(a) * dist * 0.72 - Math.sin(t * Math.PI) * 10);
          ctx.fillStyle = k % 2 === 0 ? '#fff6d6' : fx.color;
          ctx.fillRect(sx - 1, sy - 1, 3, 2);
        }
      } else if (fx.kind === 'astral_ring') {
        // Star-compass double celestial ring with 4-point star spikes
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 232, 138, 0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, curR * 0.72, 0, Math.PI * 2);
        const rot = t * 1.4;
        for (let k = 0; k < 4; k++) {
          const a = rot + (k * Math.PI) / 2;
          ctx.moveTo(cx + Math.cos(a) * (curR * 0.55), cy + Math.sin(a) * (curR * 0.55));
          ctx.lineTo(cx + Math.cos(a) * (curR + 7), cy + Math.sin(a) * (curR + 7));
        }
        ctx.stroke();
      } else if (fx.kind === 'harmonic_wave') {
        // Rotating golden hexagonal harmonic wave + dancing rim motes
        ctx.lineWidth = 1.8;
        const rot = t * 1.1;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
          const a = rot + (k * Math.PI) / 3;
          const px = cx + Math.cos(a) * curR;
          const py = cy + Math.sin(a) * curR * 0.78;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.fillStyle = '#fff0a8';
        for (let k = 0; k < 6; k++) {
          const a = rot + (k * Math.PI) / 3;
          ctx.fillRect(Math.round(cx + Math.cos(a) * curR) - 1, Math.round(cy + Math.sin(a) * curR * 0.78) - 1, 2, 2);
        }
      } else if (fx.kind === 'verdant_bloom') {
        // Lush emerald life ring with 6 orbiting blossom petals
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, curR, curR * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = t * 2.2 + (k * Math.PI) / 3;
          const px = Math.round(cx + Math.cos(a) * curR);
          const py = Math.round(cy + Math.sin(a) * curR * 0.68 - Math.sin(t * Math.PI) * 6);
          ctx.fillStyle = k % 2 === 0 ? '#a8ffcb' : '#ffe399';
          ctx.fillRect(px - 1, py - 1, 3, 2);
        }
      } else if (fx.kind === 'phoenix_burst') {
        // Twin crimson-gold phoenix sunburst rings with radiating wing flares
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = 'rgba(255, 114, 68, 0.92)';
        ctx.beginPath();
        ctx.arc(cx, cy, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 224, 116, 0.9)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, cy, curR * 0.68, 0, Math.PI * 2);
        for (let k = 0; k < 8; k++) {
          const a = t * 0.9 + (k * Math.PI) / 4;
          ctx.moveTo(cx + Math.cos(a) * (curR * 0.65), cy + Math.sin(a) * (curR * 0.65));
          ctx.lineTo(cx + Math.cos(a) * (curR + 6), cy + Math.sin(a) * (curR + 6));
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, curR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3b. Ground-level Event Choreography, Predation Chase Lines & Legendary Signature Trails
    this.drawGroundEventActors(engine.eventActors);
    this.drawPredationChaseLines(engine.robots);
    this.updateAndDrawLegendaryTrails(engine.robots, realDt);

    // 4. Depth-sort World Objects, Mechanical Eggs, Facilities, and Robots by ground Y coordinate
    type RenderItem =
      | { kind: 'obj'; y: number; obj: WorldObject }
      | { kind: 'egg'; y: number; egg: MechanicalEgg }
      | { kind: 'fac'; y: number; fac: FacilityInstance }
      | { kind: 'bot'; y: number; bot: RobotInstance };

    const items: RenderItem[] = [];
    for (const obj of engine.objects) {
      items.push({ kind: 'obj', y: obj.y, obj });
    }
    for (const egg of engine.eggs) {
      items.push({ kind: 'egg', y: egg.y, egg });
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
      } else if (item.kind === 'egg') {
        this.drawMechanicalEgg(item.egg, engine.selectedEggId === item.egg.id);
      } else if (item.kind === 'fac') {
        this.drawFacility(item.fac, engine.selectedFacilityId === item.fac.id, activeTool === 'facility');
      } else {
        this.drawRobot(item.bot, darkness, engine.trackedRobotId === item.bot.id, engine.robots);
      }
    }

    // 5. Render Weather Overlays & Foreground Event Staging (lightning bolts, falling parts, beams, flares)
    this.drawWeatherOverlay(engine, realDt, originX, originY, viewW, viewH);
    this.drawForegroundEventActors(engine.eventActors, originY);

    ctx.restore();

    // 6. Screen-space Atmospheric Flash (lightning glare, core surge, sun flash)
    if (engine.screenFlash) {
      const f = engine.screenFlash;
      const t = Math.max(0, Math.min(1, f.elapsed / Math.max(0.01, f.duration)));
      const alpha = f.maxAlpha * Math.pow(1 - t, 1.8);
      if (alpha > 0.004) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.color;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.restore();
      }
    }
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

  private updateAndDrawLegendaryTrails(robots: RobotInstance[], realDt: number): void {
    const activeIds = new Set<string>();
    const ctx = this.ctx;

    for (const bot of robots) {
      const sp = SPECIES_MAP.get(bot.speciesId);
      if (!sp || sp.tier !== 'legendary') continue;
      activeIds.add(bot.id);
      let entry = this.legendaryTrails.get(bot.id);
      if (!entry) {
        entry = { speciesId: bot.speciesId, points: [], sampleTimer: 0 };
        this.legendaryTrails.set(bot.id, entry);
      }
      entry.sampleTimer -= realDt;
      if (entry.sampleTimer <= 0) {
        entry.sampleTimer = 0.09;
        entry.points.push({
          x: bot.x,
          y: bot.y,
          hopZ: bot.hopZ,
          age: 0,
          maxAge: bot.speciesId === 'l03_primordial_warden' ? 2.2 : 1.75,
        });
        if (entry.points.length > 26) entry.points.shift();
      }
    }

    for (const [id, entry] of this.legendaryTrails.entries()) {
      for (let i = entry.points.length - 1; i >= 0; i--) {
        entry.points[i].age += realDt;
        if (entry.points[i].age >= entry.points[i].maxAge) {
          entry.points.splice(i, 1);
        }
      }
      if (!activeIds.has(id) && entry.points.length === 0) {
        this.legendaryTrails.delete(id);
        continue;
      }
      const pts = entry.points;
      if (pts.length < 2) continue;

      ctx.save();
      if (entry.speciesId === 'l01_astral_observer') {
        // Luminous constellation trail lines & twinkling star nodes
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1];
          const p1 = pts[i];
          const alpha = Math.max(0, 1 - p1.age / p1.maxAge);
          ctx.strokeStyle = `rgba(165, 236, 255, ${(alpha * 0.58).toFixed(2)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(Math.round(p0.x), Math.round(p0.y - 16 - p0.hopZ));
          ctx.lineTo(Math.round(p1.x), Math.round(p1.y - 16 - p1.hopZ));
          ctx.stroke();
          if (i % 3 === 0) {
            ctx.fillStyle = `rgba(255, 238, 152, ${(alpha * 0.92).toFixed(2)})`;
            const sx = Math.round(p1.x);
            const sy = Math.round(p1.y - 16 - p1.hopZ);
            ctx.fillRect(sx - 1, sy - 1, 2, 2);
          }
        }
      } else if (entry.speciesId === 'l02_crystal_tuner') {
        // Golden harmonic resonance wave nodes trailing behind its figure-eight flight
        for (let i = 0; i < pts.length; i += 2) {
          const p = pts[i];
          const alpha = Math.max(0, 1 - p.age / p.maxAge);
          const r = 3 + (1 - alpha) * 9;
          ctx.strokeStyle = `rgba(255, 214, 102, ${(alpha * 0.55).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(Math.round(p.x), Math.round(p.y - 14 - p.hopZ), r, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (entry.speciesId === 'l03_primordial_warden') {
        // Drifting emerald & warm blossom petals rising from its footsteps
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const t = p.age / p.maxAge;
          const alpha = Math.max(0, 1 - t);
          const ox = Math.sin(i * 2.1 + this.animClock * 3) * 8;
          const oy = -t * 14;
          ctx.fillStyle = i % 2 === 0
            ? `rgba(148, 245, 186, ${(alpha * 0.85).toFixed(2)})`
            : `rgba(255, 224, 148, ${(alpha * 0.85).toFixed(2)})`;
          ctx.fillRect(Math.round(p.x + ox), Math.round(p.y + oy), 2, 2);
        }
      } else if (entry.speciesId === 'l04_chrono_phoenix') {
        // Drifting crimson & molten-gold phoenix feather embers along its soaring wake
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1];
          const p1 = pts[i];
          const t = p1.age / p1.maxAge;
          const alpha = Math.max(0, 1 - t);
          ctx.strokeStyle = `rgba(255, 142, 68, ${(alpha * 0.58).toFixed(2)})`;
          ctx.lineWidth = 2.0 * alpha + 0.5;
          ctx.beginPath();
          ctx.moveTo(Math.round(p0.x), Math.round(p0.y - 18 - p0.hopZ));
          ctx.lineTo(Math.round(p1.x), Math.round(p1.y - 18 - p1.hopZ));
          ctx.stroke();
          if (i % 2 === 0) {
            const driftX = Math.sin(i * 1.9 + this.animClock * 4.5) * 7;
            const driftY = Math.cos(i * 1.3 + this.animClock * 3.5) * 4 + t * 8;
            ctx.fillStyle = i % 4 === 0
              ? `rgba(255, 232, 128, ${(alpha * 0.95).toFixed(2)})`
              : `rgba(255, 108, 72, ${(alpha * 0.92).toFixed(2)})`;
            ctx.fillRect(
              Math.round(p1.x + driftX),
              Math.round(p1.y - 16 - p1.hopZ + driftY),
              3,
              2
            );
          }
        }
      }
      ctx.restore();
    }
  }

  private drawLegendaryAuraUnder(
    bot: RobotInstance,
    gx: number,
    gy: number,
    lift: number,
    allRobots: RobotInstance[]
  ): void {
    const ctx = this.ctx;
    const cy = gy - 20 - lift;
    const burst = typeof bot.memory.auraBurst === 'number' ? bot.memory.auraBurst : 0;

    ctx.save();
    if (bot.speciesId === 'l01_astral_observer') {
      // Soft sapphire-gold celestial halo + tilted dual astrolabe rings behind sprite
      const rad = 34 + burst * 12;
      const grad = ctx.createRadialGradient(gx, cy, 4, gx, cy, rad);
      grad.addColorStop(0, 'rgba(185, 240, 255, 0.36)');
      grad.addColorStop(0.55, 'rgba(255, 224, 132, 0.16)');
      grad.addColorStop(1, 'rgba(185, 240, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 228, 138, ${(0.55 + burst * 0.35).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(gx, cy, 28 + burst * 5, 11 + burst * 2, Math.sin(this.animClock * 0.9) * 0.32, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(155, 236, 255, ${(0.5 + burst * 0.35).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(gx, cy, 24 + burst * 4, 16 + burst * 3, -this.animClock * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    } else if (bot.speciesId === 'l02_crystal_tuner') {
      // Rotating golden hexagonal harmonic mandala + live tuning filaments to nearby bots
      const rad = 36 + burst * 14;
      const grad = ctx.createRadialGradient(gx, cy, 4, gx, cy, rad);
      grad.addColorStop(0, 'rgba(255, 224, 112, 0.38)');
      grad.addColorStop(0.6, 'rgba(255, 184, 72, 0.14)');
      grad.addColorStop(1, 'rgba(255, 184, 72, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

      const hexR = 26 + Math.sin(this.animClock * 3.2) * 2.5 + burst * 8;
      const rot = this.animClock * 0.7;
      ctx.strokeStyle = `rgba(255, 218, 102, ${(0.58 + burst * 0.35).toFixed(2)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = rot + (k * Math.PI) / 3;
        const px = gx + Math.cos(a) * hexR;
        const py = cy + Math.sin(a) * hexR * 0.72;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Golden resonance filaments linking tuner to nearby energized robots during pulse
      if (burst > 0.12) {
        let linked = 0;
        ctx.strokeStyle = `rgba(255, 232, 132, ${(burst * 0.68).toFixed(2)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (const other of allRobots) {
          if (other.id === bot.id) continue;
          if (Math.hypot(other.x - bot.x, other.y - bot.y) < 135) {
            ctx.moveTo(gx, cy);
            ctx.lineTo(Math.round(other.x), Math.round(other.y - 8 - other.hopZ));
            linked++;
            if (linked >= 6) break;
          }
        }
        ctx.stroke();
      }
    } else if (bot.speciesId === 'l03_primordial_warden') {
      // Warm emerald sanctuary sunlight pool beneath sovereign feet + verdant ground halo
      const rad = 38 + burst * 16;
      const grad = ctx.createRadialGradient(gx, gy - 6, 4, gx, gy - 6, rad);
      grad.addColorStop(0, 'rgba(155, 248, 192, 0.36)');
      grad.addColorStop(0.55, 'rgba(255, 224, 140, 0.15)');
      grad.addColorStop(1, 'rgba(155, 248, 192, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy - 6, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(148, 242, 186, ${(0.45 + burst * 0.4).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(gx, gy + 1, 24 + burst * 8, 10 + burst * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (bot.speciesId === 'l04_chrono_phoenix') {
      // Radiant crimson-gold heat shimmer + rotating golden Chrono-Dial halo behind its wings!
      const rad = 40 + burst * 16;
      const grad = ctx.createRadialGradient(gx, cy, 4, gx, cy, rad);
      grad.addColorStop(0, 'rgba(255, 214, 96, 0.45)');
      grad.addColorStop(0.5, 'rgba(255, 104, 62, 0.22)');
      grad.addColorStop(1, 'rgba(255, 104, 62, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

      // Golden Chrono-Dial ring & 12 ticks rotating gently behind wings
      const dialR = 26 + burst * 5;
      const rot = -this.animClock * 0.55;
      ctx.strokeStyle = `rgba(255, 226, 122, ${(0.62 + burst * 0.3).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(gx, cy, dialR, 0, Math.PI * 2);
      for (let t = 0; t < 12; t++) {
        const a = rot + (t * Math.PI) / 6;
        const inner = t % 3 === 0 ? dialR - 5 : dialR - 3;
        ctx.moveTo(gx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(gx + Math.cos(a) * dialR, cy + Math.sin(a) * dialR);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawLegendaryAuraOver(bot: RobotInstance, gx: number, gy: number, lift: number): void {
    const ctx = this.ctx;
    const cy = gy - 20 - lift;
    const burst = typeof bot.memory.auraBurst === 'number' ? bot.memory.auraBurst : 0;

    ctx.save();
    if (bot.speciesId === 'l01_astral_observer') {
      // 3 orbiting golden-white celestial stars circling in front of the astrolabe
      for (let k = 0; k < 3; k++) {
        const a = this.animClock * 1.9 + (k * Math.PI * 2) / 3;
        const sx = Math.round(gx + Math.cos(a) * (27 + burst * 5));
        const sy = Math.round(cy + Math.sin(a) * (12 + burst * 2));
        ctx.fillStyle = k === 0 ? '#ffffff' : '#ffe384';
        ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillRect(sx, sy - 1, 1, 3);
      }
    } else if (bot.speciesId === 'l02_crystal_tuner') {
      // Pulsing golden tuning-fork soundwave arcs fanning left and right
      const wavePhase = (this.animClock * 1.8) % 1;
      const r1 = 18 + wavePhase * 16;
      const alpha = (1 - wavePhase) * (0.65 + burst * 0.35);
      ctx.strokeStyle = `rgba(255, 232, 134, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(gx, cy, r1, -0.55, 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx, cy, r1, Math.PI - 0.55, Math.PI + 0.55);
      ctx.stroke();
    } else if (bot.speciesId === 'l03_primordial_warden') {
      // Floating emerald & pale-gold blossom sparkles drifting around its flower-crowned shoulders
      for (let k = 0; k < 5; k++) {
        const p = (this.animClock * 0.75 + k * 0.23) % 1;
        const px = Math.round(gx + Math.sin(this.animClock * 1.8 + k * 1.7) * 18);
        const py = Math.round(gy - 8 - p * 34);
        const alpha = Math.sin(p * Math.PI) * 0.9;
        ctx.fillStyle = k % 2 === 0
          ? `rgba(165, 252, 200, ${alpha.toFixed(2)})`
          : `rgba(255, 232, 152, ${alpha.toFixed(2)})`;
        ctx.fillRect(px, py, 2, 2);
      }
    } else if (bot.speciesId === 'l04_chrono_phoenix') {
      // Rising fiery gold-crimson spark motes shimmering off its sweeping wings
      for (let k = 0; k < 6; k++) {
        const p = (this.animClock * 1.45 + k * 0.19) % 1;
        const side = k % 2 === 0 ? 1 : -1;
        const px = Math.round(gx + side * (10 + p * 18) + Math.sin(this.animClock * 5 + k) * 3);
        const py = Math.round(cy + 6 - p * 22);
        const alpha = Math.sin(p * Math.PI) * 0.95;
        ctx.fillStyle = k % 2 === 0
          ? `rgba(255, 232, 128, ${alpha.toFixed(2)})`
          : `rgba(255, 118, 68, ${alpha.toFixed(2)})`;
        ctx.fillRect(px, py, 2, 2);
      }
    }
    ctx.restore();
  }

  private drawRobot(
    bot: RobotInstance,
    darkness: number,
    isTracked: boolean,
    allRobots: RobotInstance[]
  ): void {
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

    // Bespoke mythic aura rendered behind True Legendary species!
    if (sp.tier === 'legendary') {
      this.drawLegendaryAuraUnder(bot, gx, gy, lift, allRobots);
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

    // Foreground mythic sparkles / orbiting stars / harmonic arcs for True Legendary species!
    if (sp.tier === 'legendary') {
      this.drawLegendaryAuraOver(bot, gx, gy, lift);
    }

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

  private drawGroundEventActors(actors: EventVisualActor[]): void {
    const ctx = this.ctx;
    for (const a of actors) {
      if (a.age < 0) continue;
      const t = Math.max(0, Math.min(1, a.age / Math.max(0.01, a.maxAge)));
      const x = Math.round(a.x);
      const y = Math.round(a.y);

      if (a.kind === 'falling_part' && t < 0.68) {
        const dropT = t / 0.68;
        ctx.save();
        ctx.fillStyle = `rgba(8, 12, 18, ${(0.22 + dropT * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(x, y + 4, 3 + dropT * 7, 1.5 + dropT * 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(245, 198, 108, ${(0.2 + dropT * 0.65).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x, y + 4, 15 - dropT * 8, 7 - dropT * 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (a.kind === 'crystal_eruption') {
        const glow = t < 0.52 ? t / 0.52 : Math.max(0, 1 - (t - 0.52) / 0.48);
        ctx.save();
        ctx.globalAlpha = glow * 0.9;
        const grad = ctx.createRadialGradient(x, y + 2, 1, x, y + 2, 22);
        grad.addColorStop(0, 'rgba(180, 252, 255, 0.85)');
        grad.addColorStop(1, 'rgba(98, 220, 245, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y + 2, 22, 0, Math.PI * 2);
        ctx.fill();

        // Glowing jagged ground fissure cracks
        ctx.strokeStyle = '#d4fbff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let ray = 0; ray < 5; ray++) {
          const ang = (a.seed + ray * 1.28) % (Math.PI * 2);
          const len = (8 + (ray % 2) * 6) * Math.min(1, t * 2.2);
          const mx = x + Math.cos(ang + 0.18) * (len * 0.55);
          const my = y + 2 + Math.sin(ang + 0.18) * (len * 0.35);
          const ex = x + Math.cos(ang) * len;
          const ey = y + 2 + Math.sin(ang) * (len * 0.6);
          ctx.moveTo(x, y + 2);
          ctx.lineTo(mx, my);
          ctx.lineTo(ex, ey);
        }
        ctx.stroke();
        ctx.restore();
      } else if (a.kind === 'sluice_surge') {
        const fade = Math.max(0, 1 - t);
        ctx.save();
        ctx.globalAlpha = fade * 0.9;
        const r = 8 + t * 44;
        ctx.strokeStyle = 'rgba(180, 238, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y + 2, r, r * 0.58, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Foam spray flecks bursting around the sluice gate
        ctx.fillStyle = '#e8faff';
        for (let k = 0; k < 8; k++) {
          const ang = a.seed + k * 0.785;
          const dr = 6 + t * (26 + (k % 3) * 8);
          const fx = Math.round(x + Math.cos(ang) * dr);
          const fy = Math.round(y + Math.sin(ang) * dr * 0.62 - Math.sin(t * Math.PI) * 8);
          ctx.fillRect(fx, fy, 2, 2);
        }
        ctx.restore();
      } else if (a.kind === 'herb_bloom') {
        const fade = t < 0.58 ? t / 0.58 : Math.max(0, 1 - (t - 0.58) / 0.42);
        ctx.save();
        ctx.globalAlpha = fade * 0.75;
        const grad = ctx.createRadialGradient(x, y, 2, x, y, 18);
        grad.addColorStop(0, 'rgba(255, 224, 175, 0.85)');
        grad.addColorStop(0.6, 'rgba(170, 245, 198, 0.45)');
        grad.addColorStop(1, 'rgba(170, 245, 198, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private drawForegroundEventActors(actors: EventVisualActor[], originY: number): void {
    const ctx = this.ctx;
    for (const a of actors) {
      if (a.age < 0) continue;
      const t = Math.max(0, Math.min(1, a.age / Math.max(0.01, a.maxAge)));
      const x = Math.round(a.x);
      const y = Math.round(a.y);

      if (a.kind === 'lightning_bolt') {
        // Jagged lightning bolt from above viewport straight to (x, y) with flicker & ground sparks
        const flicker = t < 0.24 ? (Math.floor(a.age * 38) % 2 === 0 ? 1 : 0.55) : Math.max(0, 1 - (t - 0.24) / 0.76);
        if (flicker <= 0.02) continue;

        const topY = Math.min(originY - 30, y - 220);
        const segs = 11;
        const pts: Array<{ px: number; py: number }> = [];
        for (let s = 0; s <= segs; s++) {
          const frac = s / segs;
          const py = topY + (y - topY) * frac;
          const jitter =
            s === 0 || s === segs
              ? 0
              : Math.sin(a.seed * 3.1 + s * 2.47) * 14 + Math.cos(a.seed * 1.7 + s * 4.1) * 7;
          pts.push({ px: Math.round(x + jitter), py: Math.round(py) });
        }

        ctx.save();
        ctx.globalAlpha = flicker;
        // Outer electric cyan glow
        ctx.strokeStyle = 'rgba(122, 228, 255, 0.72)';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.px, p.py) : ctx.lineTo(p.px, p.py)));
        ctx.stroke();

        // Inner pure-white bolt core
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.px, p.py) : ctx.lineTo(p.px, p.py)));
        ctx.stroke();

        // Secondary forked electric branches
        ctx.strokeStyle = 'rgba(185, 245, 255, 0.85)';
        ctx.lineWidth = 1.1;
        for (const branchIdx of [4, 7]) {
          const bp = pts[branchIdx];
          if (!bp) continue;
          const dir = branchIdx === 4 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(bp.px, bp.py);
          ctx.lineTo(bp.px + dir * 13, bp.py + 15);
          ctx.lineTo(bp.px + dir * 21, bp.py + 31);
          ctx.stroke();
        }

        // Ground strike flash flare & electric sparks
        const flareR = 16 + (1 - t) * 18;
        const grad = ctx.createRadialGradient(x, y, 1, x, y, flareR);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        grad.addColorStop(0.45, 'rgba(140, 232, 255, 0.65)');
        grad.addColorStop(1, 'rgba(140, 232, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, flareR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fff3a8';
        for (let sp = 0; sp < 8; sp++) {
          const ang = a.seed + sp * 0.79;
          const dist = 4 + t * (24 + (sp % 3) * 9);
          const sx = Math.round(x + Math.cos(ang) * dist);
          const sy = Math.round(y + Math.sin(ang) * dist * 0.65 - Math.sin(t * Math.PI) * 12);
          ctx.fillRect(sx, sy, 2, 2);
        }
        ctx.restore();
      } else if (a.kind === 'falling_part') {
        const slot = OBJECT_SPRITE_INDEX[a.payloadKind ?? 'ancient_part_gear'] ?? 2;
        if (t < 0.68) {
          const dropT = t / 0.68;
          const ease = dropT * dropT;
          const curY = Math.round(y - 145 * (1 - ease));
          ctx.save();
          // Air descent streaks behind falling part
          ctx.strokeStyle = `rgba(255, 224, 152, ${(0.25 + dropT * 0.65).toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x, curY - 12);
          ctx.lineTo(x, curY - 44);
          ctx.moveTo(x - 5, curY - 6);
          ctx.lineTo(x - 5, curY - 26);
          ctx.moveTo(x + 5, curY - 6);
          ctx.lineTo(x + 5, curY - 26);
          ctx.stroke();
          // Actual falling gear / stone sprite from external PNG sheet
          ctx.drawImage(this.assets.objects, slot * 24, 0, 24, 24, x - 12, curY - 16, 24, 24);
          ctx.restore();
        } else {
          // Crisp impact dust & sparks burst
          const impT = (t - 0.68) / 0.32;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - impT);
          ctx.fillStyle = '#ffd97d';
          for (let sp = 0; sp < 6; sp++) {
            const ang = a.seed + sp * 1.05;
            const dist = 5 + impT * 20;
            const sx = Math.round(x + Math.cos(ang) * dist);
            const sy = Math.round(y + Math.sin(ang) * dist * 0.55 - Math.sin(impT * Math.PI) * 10);
            ctx.fillRect(sx, sy, 2, 2);
          }
          ctx.restore();
        }
      } else if (a.kind === 'crystal_eruption') {
        const pulse = Math.sin(t * Math.PI);
        if (pulse <= 0.02) continue;
        ctx.save();
        ctx.globalAlpha = pulse * 0.92;
        const beamH = 42 + pulse * 68;
        const grad = ctx.createLinearGradient(x, y, x, y - beamH);
        grad.addColorStop(0, 'rgba(185, 252, 255, 0.92)');
        grad.addColorStop(0.55, 'rgba(110, 232, 255, 0.45)');
        grad.addColorStop(1, 'rgba(110, 232, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x - 5, y - beamH, 10, beamH);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 1, y - beamH * 0.78, 2, beamH * 0.78);

        // Rising crystalline shards
        ctx.fillStyle = '#d8fdff';
        for (let k = 0; k < 6; k++) {
          const ox = Math.round(Math.sin(a.seed + k * 2.1) * (4 + t * 14));
          const oy = Math.round(t * (22 + (k % 3) * 12));
          ctx.fillRect(x + ox, y - oy, 2, 3);
        }
        ctx.restore();
      } else if (a.kind === 'core_beam') {
        const fade = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
        const sc = a.scale ?? 1.0;
        const topY = Math.min(originY - 30, y - 260);
        const w = Math.round((14 + fade * 16) * sc);
        ctx.save();
        ctx.globalAlpha = fade * 0.72;
        const grad = ctx.createLinearGradient(x - w, y, x + w, y);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.5, a.color);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x - w, topY, w * 2, y - topY + 6);

        // Bright inner beam core
        ctx.globalAlpha = fade * 0.9;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 2, topY, 4, y - topY + 4);

        // Rising luminous particles inside the beam
        for (let m = 0; m < 10; m++) {
          const my = y - ((t * 140 + m * 24) % Math.max(60, y - topY));
          const mx = x + Math.round(Math.sin(a.seed + m * 1.9 + t * 6) * (w * 0.55));
          ctx.fillRect(mx, Math.round(my), 2, 2);
        }
        ctx.restore();
      } else if (a.kind === 'meteor_splash') {
        if (t < 0.54) {
          const mt = t / 0.54;
          const sx = x + 150 * (1 - mt);
          const sy = y - 160 * (1 - mt);
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 232, 138, 0.92)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 34, sy - 36);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(sx) - 2, Math.round(sy) - 2, 4, 4);
          ctx.restore();
        } else {
          const st = (t - 0.54) / 0.46;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - st);
          // Sparkling starburst cross + stardust scatter
          const arm = Math.round(14 * (1 - st * 0.4));
          ctx.strokeStyle = '#fff2b0';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y);
          ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm);
          ctx.stroke();
          ctx.fillStyle = '#ffe588';
          for (let k = 0; k < 7; k++) {
            const ang = a.seed + k * 0.9;
            const d = 6 + st * 26;
            ctx.fillRect(Math.round(x + Math.cos(ang) * d), Math.round(y + Math.sin(ang) * d * 0.65), 2, 2);
          }
          ctx.restore();
        }
      } else if (a.kind === 'herb_bloom') {
        const pulse = Math.sin(t * Math.PI);
        ctx.save();
        ctx.globalAlpha = pulse * 0.9;
        for (let p = 0; p < 8; p++) {
          const ang = a.seed + p * 0.785 + t * 4.5;
          const r = 14 * (1 - t * 0.4) + (t > 0.55 ? (t - 0.55) * 28 : 0);
          const px = Math.round(x + Math.cos(ang) * r);
          const py = Math.round(y - t * 18 + Math.sin(ang) * r * 0.5);
          ctx.fillStyle = p % 2 === 0 ? '#ffd880' : '#ffb4c4';
          ctx.fillRect(px, py, 2, 2);
        }
        ctx.restore();
      } else if (a.kind === 'solar_flare') {
        const pulse = Math.sin(t * Math.PI);
        ctx.save();
        ctx.globalAlpha = pulse * 0.8;
        ctx.beginPath();
        ctx.moveTo(x + 65, originY - 20);
        ctx.lineTo(x + 95, originY - 20);
        ctx.lineTo(x + 14, y + 6);
        ctx.lineTo(x - 14, y + 6);
        ctx.closePath();
        const grad = ctx.createLinearGradient(x + 60, originY - 20, x, y);
        grad.addColorStop(0, 'rgba(255, 232, 140, 0.08)');
        grad.addColorStop(1, 'rgba(255, 224, 118, 0.42)');
        ctx.fillStyle = grad;
        ctx.fill();

        const arm = Math.round(16 * pulse);
        ctx.strokeStyle = '#fff3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y);
        ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm);
        ctx.stroke();
        ctx.restore();
      }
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
      // Cool rain atmospheric tint
      ctx.fillStyle = 'rgba(34, 58, 82, 0.1)';
      ctx.fillRect(ox, oy, vw, vh);

      // 2-depth diagonal rain streaks
      const t = this.animClock * 290;
      ctx.strokeStyle = 'rgba(176, 218, 245, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 88; i++) {
        const rx = ox + ((i * 97 + t * 0.48) % (vw + 40)) - 20;
        const ry = oy + ((i * 53 + t * (i % 2 === 0 ? 1.0 : 1.25)) % (vh + 40)) - 20;
        const len = i % 2 === 0 ? 9 : 13;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3.5, ry + len);
      }
      ctx.stroke();

      // Animated ground & water raindrop splash ripples
      for (let s = 0; s < 22; s++) {
        const phase = (this.animClock * 2.4 + s * 0.37) % 1;
        const sx = Math.round(ox + ((s * 173 + Math.floor(this.animClock * 2.4 + s * 0.37) * 53) % vw));
        const sy = Math.round(oy + ((s * 109 + Math.floor(this.animClock * 2.4 + s * 0.37) * 37) % vh));
        const r = 1.5 + phase * 6.5;
        ctx.strokeStyle = `rgba(195, 232, 250, ${((1 - phase) * 0.55).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(sx, sy, r, r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (engine.weather === 'fog') {
      const shift = Math.sin(this.animClock * 0.38) * 36;
      ctx.fillStyle = 'rgba(198, 218, 230, 0.19)';
      ctx.fillRect(ox, oy, vw, vh);
      for (let b = 0; b < 6; b++) {
        const by = oy + ((b * 96 + this.animClock * (b % 2 === 0 ? 9 : 6)) % (vh + 60)) - 30;
        const grad = ctx.createLinearGradient(ox, by - 26, ox, by + 26);
        grad.addColorStop(0, 'rgba(215, 232, 242, 0)');
        grad.addColorStop(0.5, 'rgba(218, 234, 244, 0.16)');
        grad.addColorStop(1, 'rgba(215, 232, 242, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(ox - 48 + shift * (b % 2 === 0 ? 1 : -1), by - 26, vw + 96, 52);
      }
    } else if (engine.weather === 'magnetic_storm') {
      // Subtle electric violet-teal atmospheric charge + crackling upper static arcs
      const hum = 0.06 + Math.sin(this.animClock * 11) * 0.025;
      ctx.fillStyle = `rgba(92, 152, 224, ${hum.toFixed(3)})`;
      ctx.fillRect(ox, oy, vw, vh);
      for (let arc = 0; arc < 3; arc++) {
        const phase = (this.animClock * 3.1 + arc * 0.43) % 1;
        if (phase < 0.22) {
          const ax = ox + ((arc * 211 + Math.floor(this.animClock * 3.1) * 89) % vw);
          const ay = oy + 14 + (arc * 43) % Math.max(40, vh * 0.45);
          ctx.strokeStyle = `rgba(175, 242, 255, ${((1 - phase / 0.22) * 0.72).toFixed(2)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax + 12, ay + 6);
          ctx.lineTo(ax + 6, ay + 14);
          ctx.lineTo(ax + 20, ay + 19);
          ctx.stroke();
        }
      }
    } else if (engine.weather === 'high_water') {
      // Shimmering aqua water-current streaks & mist flecks near the sanctuary
      const t = this.animClock * 34;
      ctx.strokeStyle = 'rgba(155, 232, 252, 0.36)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 20; i++) {
        const wx = ox + ((i * 113 + t) % vw);
        const wy = oy + ((i * 71) % vh);
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 10, wy);
      }
      ctx.stroke();
    } else if (engine.weather === 'meteor_shower') {
      if (Math.random() < dt * 5.2 && this.meteors.length < 12) {
        this.meteors.push({
          x: ox + Math.random() * vw + 70,
          y: oy + Math.random() * (vh * 0.65),
          vx: -210 - Math.random() * 110,
          vy: 110 + Math.random() * 65,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.4,
        });
      }
    } else if (engine.weather === 'aurora_night') {
      // Multi-layered undulating vertical-curtain aurora ribbons in emerald, aqua & rose
      ctx.save();
      const colors = [
        'rgba(102, 242, 206, 0.19)',
        'rgba(128, 218, 255, 0.15)',
        'rgba(255, 162, 214, 0.15)',
      ];
      for (let band = 0; band < 3; band++) {
        const baseY = oy + vh * (0.12 + band * 0.14);
        ctx.beginPath();
        const stepX = 16;
        for (let sx = ox - stepX; sx <= ox + vw + stepX; sx += stepX) {
          const wy =
            baseY +
            Math.sin(sx * 0.018 + this.animClock * (0.9 + band * 0.2) + band * 1.7) * 16 +
            Math.cos(sx * 0.009 - this.animClock * 0.6) * 8;
          if (sx === ox - stepX) ctx.moveTo(sx, wy - 26);
          else ctx.lineTo(sx, wy - 26);
        }
        for (let sx = ox + vw + stepX; sx >= ox - stepX; sx -= stepX) {
          const wy =
            baseY +
            Math.sin(sx * 0.018 + this.animClock * (0.9 + band * 0.2) + band * 1.7) * 16 +
            Math.cos(sx * 0.009 - this.animClock * 0.6) * 8;
          ctx.lineTo(sx, wy + 28);
        }
        ctx.closePath();
        ctx.fillStyle = colors[band];
        ctx.fill();
      }
      // Rising soft aurora sparkles
      for (let i = 0; i < 16; i++) {
        const p = (this.animClock * 0.8 + i * 0.29) % 1;
        const sx = Math.round(ox + ((i * 151) % vw));
        const sy = Math.round(oy + ((i * 83) % vh) - p * 18);
        ctx.fillStyle = `rgba(175, 252, 232, ${(Math.sin(p * Math.PI) * 0.65).toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.restore();
    } else if (engine.weather === 'pollen_wind') {
      // Sweeping translucent breeze streamlines + glowing gold/peach petals
      ctx.save();
      const wt = this.animClock * 75;
      ctx.strokeStyle = 'rgba(255, 228, 196, 0.22)';
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 6; g++) {
        const gx = ox + ((g * 160 + wt * 1.5) % (vw + 140)) - 90;
        const gy = oy + ((g * 88 + wt * 0.35) % vh);
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + 36, gy - 10, gx + 76, gy + 4);
        ctx.stroke();
      }
      const t = this.animClock * 52;
      for (let i = 0; i < 52; i++) {
        const px = ox + ((i * 83 + t * 1.45) % (vw + 24)) - 12;
        const py = oy + ((i * 61 + t * 0.55 + Math.sin(this.animClock * 2.4 + i) * 8) % (vh + 24)) - 12;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 230, 138, 0.82)' : 'rgba(255, 174, 192, 0.82)';
        ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
      }
      ctx.restore();
    } else if (engine.weather === 'solar_halo') {
      // Volumetric diagonal warm golden sunbeam shafts + shimmering halo rings around Ancient Core
      ctx.save();
      for (let s = 0; s < 4; s++) {
        const sx = ox + vw * (0.12 + s * 0.25) + Math.sin(this.animClock * 0.4 + s) * 14;
        const grad = ctx.createLinearGradient(sx + 40, oy, sx - 55, oy + vh);
        grad.addColorStop(0, 'rgba(255, 232, 146, 0.14)');
        grad.addColorStop(0.65, 'rgba(255, 214, 110, 0.06)');
        grad.addColorStop(1, 'rgba(255, 214, 110, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(sx + 20, oy);
        ctx.lineTo(sx + 62, oy);
        ctx.lineTo(sx - 18, oy + vh);
        ctx.lineTo(sx - 68, oy + vh);
        ctx.closePath();
        ctx.fill();
      }
      const grad = ctx.createRadialGradient(CORE_X, CORE_Y, 16, CORE_X, CORE_Y, 240);
      grad.addColorStop(0, 'rgba(255, 230, 136, 0.2)');
      grad.addColorStop(0.6, 'rgba(255, 206, 96, 0.09)');
      grad.addColorStop(1, 'rgba(255, 206, 96, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(CORE_X, CORE_Y, 240, 0, Math.PI * 2);
      ctx.fill();
      const ringR = 54 + Math.sin(this.animClock * 1.4) * 6;
      ctx.strokeStyle = 'rgba(255, 232, 148, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(CORE_X, CORE_Y, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (engine.weather === 'ancient_resonance') {
      // Rhythmic glowing cyan core pulse aura + rising resonance motes
      const pulse = 0.1 + Math.sin(this.animClock * 3.2) * 0.05;
      const grad = ctx.createRadialGradient(CORE_X, CORE_Y, 8, CORE_X, CORE_Y, 210);
      grad.addColorStop(0, `rgba(140, 240, 255, ${(pulse * 1.8).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(140, 240, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(CORE_X, CORE_Y, 210, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 18; i++) {
        const p = (this.animClock * 1.1 + i * 0.33) % 1;
        const gx = ox + ((i * 127) % vw);
        const gy = oy + ((i * 83) % vh) - p * 18;
        ctx.fillStyle = `rgba(162, 242, 255, ${(Math.sin(p * Math.PI) * 0.72).toFixed(2)})`;
        ctx.fillRect(Math.round(gx), Math.round(gy), 2, 2);
      }
    } else if (engine.weather === 'crystal_bloom') {
      // Rising starlight crystal glints across the flagstones
      for (let i = 0; i < 30; i++) {
        const phase = (this.animClock * 1.9 + i * 0.41) % 1;
        if (phase < 0.65) {
          const gx = ox + ((i * 137) % vw);
          const gy = oy + ((i * 89) % vh) - phase * 16;
          ctx.fillStyle = `rgba(180, 248, 255, ${(0.78 - phase).toFixed(2)})`;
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
      ctx.strokeStyle = `rgba(255, 238, 168, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * 0.13, m.y - m.vy * 0.13);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 255, 240, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(m.x) - 1, Math.round(m.y) - 1, 2, 2);
    }
  }

  private drawPredationChaseLines(robots: RobotInstance[]): void {
    const ctx = this.ctx;
    let hasAny = false;
    for (const bot of robots) {
      if (typeof bot.memory.huntTargetId === 'string') {
        hasAny = true;
        break;
      }
    }
    if (!hasAny) return;

    const byId = new Map<string, RobotInstance>();
    for (const r of robots) byId.set(r.id, r);

    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.lineDashOffset = -this.animClock * 18;
    ctx.lineWidth = 1;
    for (const bot of robots) {
      const tid = bot.memory.huntTargetId;
      if (typeof tid !== 'string') continue;
      const prey = byId.get(tid);
      if (!prey) continue;
      ctx.strokeStyle = 'rgba(255, 134, 96, 0.56)';
      ctx.beginPath();
      ctx.moveTo(Math.round(bot.x), Math.round(bot.y - 4));
      ctx.lineTo(Math.round(prey.x), Math.round(prey.y - 4));
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawMechanicalEgg(egg: MechanicalEgg, isSelected: boolean): void {
    const ctx = this.ctx;
    const meta = EGG_META[egg.kind];
    const stage = getEggStage(egg.progress);
    const frameIdx = meta.spriteIndex * 3 + stage;

    const gx = Math.round(egg.x);
    const gy = Math.round(egg.y);
    const wobbleX = stage === 2 ? Math.round(Math.sin(egg.wobblePhase) * 1.4) : 0;
    const bobY = egg.kind === 'egg_water' ? Math.round(Math.sin(this.animClock * 2.8 + egg.wobblePhase) * 1.2) : 0;

    // Ground drop shadow (or water ripple beneath floating pearl egg)
    if (egg.kind === 'egg_water') {
      ctx.strokeStyle = 'rgba(176, 242, 255, 0.48)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(gx, gy + 1, 8 + Math.sin(this.animClock * 3) * 1.5, 3.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(8, 11, 16, 0.5)';
      ctx.beginPath();
      ctx.ellipse(gx, gy + 1, egg.kind === 'egg_large' ? 9 : 6.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft warm incubation pulse glow for Stage 1 & Stage 2 eggs
    if (stage >= 1) {
      const pulse = 0.25 + Math.sin(this.animClock * (stage === 2 ? 6.5 : 2.8) + egg.wobblePhase) * 0.14;
      const rad = stage === 2 ? 16 : 12;
      const grad = ctx.createRadialGradient(gx, gy - 8, 2, gx, gy - 8, rad);
      grad.addColorStop(0, meta.glowColor);
      grad.addColorStop(1, 'rgba(255, 220, 140, 0)');
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy - 8, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw crisp 24x24 external PNG sprite
    ctx.drawImage(
      this.assets.eggs,
      frameIdx * 24,
      0,
      24,
      24,
      gx - 12 + wobbleX,
      gy - 20 + bobY,
      24,
      24
    );

    // Compact incubation bar when selected or imminent hatch (Stage 2)
    if (isSelected || stage === 2) {
      const bw = 18;
      const bx = gx - 9;
      const by = gy + 4;
      ctx.fillStyle = 'rgba(10, 16, 22, 0.82)';
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = egg.kind === 'egg_water' ? '#7cecff' : '#ffd166';
      ctx.fillRect(bx + 1, by + 1, Math.max(1, Math.round((bw - 2) * Math.min(1, egg.progress))), 1);
    }

    // Selection corner reticle when inspected
    if (isSelected) {
      const bx = gx - 13;
      const by = gy - 21;
      const bw = 26;
      const bh = 25;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx, by + 4); ctx.lineTo(bx, by); ctx.lineTo(bx + 4, by);
      ctx.moveTo(bx + bw - 4, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + 4);
      ctx.moveTo(bx, by + bh - 4); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + 4, by + bh);
      ctx.moveTo(bx + bw - 4, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - 4);
      ctx.stroke();
    }
  }

  public renderMinimap(miniCanvas: HTMLCanvasElement, engine: EcosystemEngine): void {
    const mctx = miniCanvas.getContext('2d');
    if (!mctx) return;
    const mw = miniCanvas.width;
    const mh = miniCanvas.height;
    const sx = mw / WORLD_WIDTH;
    const sy = mh / WORLD_HEIGHT;

    mctx.fillStyle = '#252e37';
    mctx.fillRect(0, 0, mw, mh);

    // Draw sanctuary terrain grid cleanly
    const cols = engine.map.cols;
    const rows = engine.map.rows;
    const tw = mw / cols;
    const th = mh / rows;
    for (let ty = 0; ty < rows; ty++) {
      for (let tx = 0; tx < cols; tx++) {
        const k = engine.map.getTile(tx, ty);
        if (k === 'canal_water' || k === 'basin_water' || k === 'sluice_open') {
          mctx.fillStyle = '#2a6f8f';
        } else if (k === 'moss') {
          mctx.fillStyle = '#486a56';
        } else if (k === 'plaza' || k === 'bridge_h' || k === 'bridge_v') {
          mctx.fillStyle = '#53606d';
        } else if (k === 'core') {
          mctx.fillStyle = '#7be8ff';
        } else if (k === 'dry_canal') {
          mctx.fillStyle = '#333d47';
        } else if (k === 'pillar' || k === 'sluice_closed') {
          mctx.fillStyle = '#1b222a';
        } else {
          continue;
        }
        mctx.fillRect(Math.floor(tx * tw), Math.floor(ty * th), Math.ceil(tw), Math.ceil(th));
      }
    }

    // Facilities (teal dots)
    mctx.fillStyle = '#6fe2c4';
    for (const fac of engine.facilities) {
      mctx.fillRect(Math.round(fac.x * sx) - 1, Math.round(fac.y * sy) - 1, 3, 3);
    }

    // Mechanical Eggs (warm ivory-gold dots)
    mctx.fillStyle = '#ffe58f';
    for (const egg of engine.eggs) {
      mctx.fillRect(Math.round(egg.x * sx) - 1, Math.round(egg.y * sy) - 1, 2, 2);
    }

    // Robots (predators hunting in coral, legendaries in bright gold, large in aqua, others soft white)
    for (const bot of engine.robots) {
      const sp = SPECIES_MAP.get(bot.speciesId);
      if (sp?.tier === 'legendary') {
        mctx.fillStyle = '#ffd166';
        mctx.fillRect(Math.round(bot.x * sx) - 2, Math.round(bot.y * sy) - 2, 4, 4);
      } else if (typeof bot.memory.huntTargetId === 'string') {
        mctx.fillStyle = '#ff7b5c';
        mctx.fillRect(Math.round(bot.x * sx) - 1, Math.round(bot.y * sy) - 1, 3, 3);
      } else if (sp?.tier === 'large') {
        mctx.fillStyle = '#a5e8ff';
        mctx.fillRect(Math.round(bot.x * sx) - 1, Math.round(bot.y * sy) - 1, 2, 2);
      } else {
        mctx.fillStyle = 'rgba(235, 244, 250, 0.72)';
        mctx.fillRect(Math.round(bot.x * sx), Math.round(bot.y * sy), 1, 1);
      }
    }

    // Live camera viewport rectangle
    const viewW = this.canvas.width / this.zoom;
    const viewH = this.canvas.height / this.zoom;
    const vx = Math.max(0, (this.camX - viewW / 2) * sx);
    const vy = Math.max(0, (this.camY - viewH / 2) * sy);
    const vw = Math.min(mw - vx, viewW * sx);
    const vh = Math.min(mh - vy, viewH * sy);
    mctx.strokeStyle = 'rgba(255, 224, 130, 0.92)';
    mctx.lineWidth = 1.2;
    mctx.strokeRect(vx + 0.5, vy + 0.5, Math.max(6, vw - 1), Math.max(6, vh - 1));
  }
}
