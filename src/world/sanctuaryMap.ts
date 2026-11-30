import type { HabitatType, SluiceGate, TileKind } from '../types/simulation';

export const TILE_SIZE = 16;
export const WORLD_COLS = 60;
export const WORLD_ROWS = 38;
export const WORLD_WIDTH = WORLD_COLS * TILE_SIZE; // 960
export const WORLD_HEIGHT = WORLD_ROWS * TILE_SIZE; // 608

export class SanctuaryMap {
  public readonly cols = WORLD_COLS;
  public readonly rows = WORLD_ROWS;

  private baseTiles: TileKind[];
  private waterZoneMask: Uint8Array; // 0=none, 1=gate1 canal, 2=gate2 west basin, 3=gate3 east/south mirror basin, 9=eternal spring
  private stoneVariant: Uint8Array;
  private mossOverlay: Uint8Array; // 1 if moss present on stone

  public sluiceGates: SluiceGate[] = [
    { id: 'north_gate', name: '北水門', tx: 30, ty: 7, isOpen: true, zoneId: 1 },
    { id: 'west_gate', name: '西水門', tx: 18, ty: 15, isOpen: true, zoneId: 2 },
    { id: 'east_gate', name: '東水門', tx: 41, ty: 15, isOpen: false, zoneId: 3 },
  ];

  private highWaterOverride = false;
  private cachedWaterRatio = 0.24;
  private cachedMossRatio = 0.16;

  // Preallocated zero-GC BFS pathfinding buffers (60 * 38 = 2280 cells)
  private bfsVisited = new Int32Array(WORLD_COLS * WORLD_ROWS);
  private bfsParent = new Int16Array(WORLD_COLS * WORLD_ROWS);
  private bfsQueue = new Int16Array(WORLD_COLS * WORLD_ROWS);
  private bfsStamp = 1;

  constructor() {
    const total = this.cols * this.rows;
    this.baseTiles = new Array<TileKind>(total).fill('stone');
    this.waterZoneMask = new Uint8Array(total);
    this.stoneVariant = new Uint8Array(total);
    this.mossOverlay = new Uint8Array(total);

    this.buildArchitecture();
    this.seedInitialMoss();
    this.recomputeMetrics();
  }

  private idx(tx: number, ty: number): number {
    return ty * this.cols + tx;
  }

  private inBounds(tx: number, ty: number): boolean {
    return tx >= 0 && tx < this.cols && ty >= 0 && ty < this.rows;
  }

  private fillRectZone(x0: number, y0: number, x1: number, y1: number, zone: number): void {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (this.inBounds(x, y)) {
          this.waterZoneMask[this.idx(x, y)] = zone;
        }
      }
    }
  }

  private fillRectTile(x0: number, y0: number, x1: number, y1: number, kind: TileKind): void {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (this.inBounds(x, y)) {
          const i = this.idx(x, y);
          this.baseTiles[i] = kind;
          if (kind === 'bridge_h' || kind === 'bridge_v' || kind === 'pillar' || kind === 'core' || kind === 'plaza') {
            this.waterZoneMask[i] = 0;
          }
        }
      }
    }
  }

  private buildArchitecture(): void {
    // Deterministic subtle stone texture variation
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        this.stoneVariant[this.idx(x, y)] = hash % 2;
      }
    }

    // Eternal Upper Sanctuary Spring (always wet safety oasis)
    this.fillRectZone(25, 2, 34, 6, 9);

    // Zone 1 (Controlled by North Gate): Main Courtyard Ring Aqueduct
    this.fillRectZone(29, 7, 30, 11, 1);
    this.fillRectZone(19, 10, 40, 11, 1);
    this.fillRectZone(19, 10, 20, 27, 1);
    this.fillRectZone(39, 10, 40, 27, 1);
    this.fillRectZone(19, 26, 40, 27, 1);

    // Zone 2 (Controlled by West Gate): Western Sunken Terrace Basin
    this.fillRectZone(15, 15, 18, 16, 2);
    this.fillRectZone(5, 12, 15, 26, 2);
    // Keep a dry stone island pavilion inside West Basin connected by bridge
    this.fillRectTile(9, 17, 12, 21, 'plaza');

    // Zone 3 (Controlled by East Gate): Eastern Mirror Basin & Southern Reflection Pool
    this.fillRectZone(41, 15, 44, 16, 3);
    this.fillRectZone(44, 11, 54, 27, 3);
    this.fillRectZone(29, 28, 30, 31, 3);
    this.fillRectZone(18, 31, 42, 35, 3);
    // Small star-altar island in East Mirror Basin
    this.fillRectTile(48, 17, 50, 20, 'plaza');

    // Central Octagonal Sanctuary Plaza & Ancient Core
    this.fillRectTile(24, 14, 35, 23, 'plaza');
    this.fillRectTile(29, 18, 30, 19, 'core');

    // Stone Walkways radiating from plaza
    this.fillRectTile(29, 12, 30, 13, 'plaza');
    this.fillRectTile(29, 24, 30, 25, 'plaza');
    this.fillRectTile(21, 18, 23, 19, 'plaza');
    this.fillRectTile(36, 18, 38, 19, 'plaza');

    // Stone Bridges ensuring full terrestrial connectivity across all canals & basins
    this.fillRectTile(19, 18, 20, 19, 'bridge_h'); // West plaza bridge
    this.fillRectTile(39, 18, 40, 19, 'bridge_h'); // East plaza bridge
    this.fillRectTile(29, 10, 30, 11, 'bridge_v'); // North plaza bridge
    this.fillRectTile(29, 26, 30, 27, 'bridge_v'); // South plaza bridge
    this.fillRectTile(13, 18, 15, 19, 'bridge_h'); // West island bridge
    this.fillRectTile(5, 18, 8, 19, 'bridge_h');   // West outer causeway
    this.fillRectTile(44, 18, 47, 19, 'bridge_h'); // East island bridge
    this.fillRectTile(29, 31, 30, 35, 'bridge_v'); // South reflection causeway

    // Ancient Ruin Pillars (subdued slate columns framing sanctuary)
    const pillarCoords: Array<[number, number]> = [
      [23, 13], [36, 13], [23, 24], [36, 24],
      [4, 9], [16, 9], [43, 9], [55, 9],
      [4, 29], [16, 29], [43, 29], [55, 29],
    ];
    for (const [px, py] of pillarCoords) {
      this.fillRectTile(px, py, px, py, 'pillar');
    }
  }

  private seedInitialMoss(): void {
    const patches: Array<[number, number, number]> = [
      [8, 6, 3],
      [18, 5, 2],
      [42, 5, 3],
      [52, 6, 3],
      [7, 32, 3],
      [14, 33, 2],
      [46, 33, 3],
      [54, 32, 3],
      [22, 15, 2],
      [37, 22, 2],
    ];
    for (const [cx, cy, r] of patches) {
      for (let y = cy - r; y <= cy + r; y++) {
        for (let x = cx - r; x <= cx + r; x++) {
          if (!this.inBounds(x, y)) continue;
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r + 1) {
            const i = this.idx(x, y);
            if (this.baseTiles[i] === 'stone' && this.waterZoneMask[i] === 0 && !this.isSluiceTile(x, y)) {
              this.mossOverlay[i] = 1;
            }
          }
        }
      }
    }
  }

  public isSluiceTile(tx: number, ty: number): SluiceGate | null {
    for (const g of this.sluiceGates) {
      if (Math.abs(g.tx - tx) <= 0 && Math.abs(g.ty - ty) <= 0) {
        return g;
      }
    }
    return null;
  }

  public findSluiceNearPixel(px: number, py: number, radiusPx = 24): SluiceGate | null {
    for (const g of this.sluiceGates) {
      const gx = (g.tx + 0.5) * TILE_SIZE;
      const gy = (g.ty + 0.5) * TILE_SIZE;
      if (Math.hypot(px - gx, py - gy) <= radiusPx) {
        return g;
      }
    }
    return null;
  }

  public toggleSluiceGate(gateId: string): SluiceGate | null {
    const g = this.sluiceGates.find((s) => s.id === gateId);
    if (!g) return null;
    g.isOpen = !g.isOpen;
    this.recomputeMetrics();
    return g;
  }

  public setHighWaterOverride(active: boolean): void {
    this.highWaterOverride = active;
    this.recomputeMetrics();
  }

  private isZoneFlooded(zone: number): boolean {
    if (zone === 9) return true;
    if (zone === 0) return false;
    if (this.highWaterOverride && zone <= 2) return true;
    const gate = this.sluiceGates.find((g) => g.zoneId === zone);
    return gate ? gate.isOpen : false;
  }

  public getTile(tx: number, ty: number): TileKind {
    if (!this.inBounds(tx, ty)) return 'pillar';

    const gate = this.isSluiceTile(tx, ty);
    if (gate) {
      return gate.isOpen ? 'sluice_open' : 'sluice_closed';
    }

    const i = this.idx(tx, ty);
    const base = this.baseTiles[i];
    if (base !== 'stone') {
      return base;
    }

    const zone = this.waterZoneMask[i];
    if (zone > 0) {
      if (this.isZoneFlooded(zone)) {
        return zone === 1 || zone === 9 ? 'canal_water' : 'basin_water';
      }
      return 'dry_canal';
    }

    if (this.mossOverlay[i] === 1) {
      return 'moss';
    }

    return 'stone';
  }

  public getStoneVariant(tx: number, ty: number): number {
    if (!this.inBounds(tx, ty)) return 0;
    return this.stoneVariant[this.idx(tx, ty)];
  }

  public getTileAtPixel(px: number, py: number): TileKind {
    const tx = Math.floor(px / TILE_SIZE);
    const ty = Math.floor(py / TILE_SIZE);
    return this.getTile(tx, ty);
  }

  public isWaterKind(kind: TileKind): boolean {
    return kind === 'canal_water' || kind === 'basin_water' || kind === 'sluice_open';
  }

  public isWalkableFor(px: number, py: number, habitat: HabitatType): boolean {
    if (px < 12 || py < 12 || px >= WORLD_WIDTH - 12 || py >= WORLD_HEIGHT - 12) {
      return false;
    }
    const kind = this.getTileAtPixel(px, py);
    if (kind === 'pillar' || kind === 'sluice_closed') {
      return habitat === 'hover';
    }
    if (habitat === 'hover' || habitat === 'amphibious') {
      return true;
    }
    if (habitat === 'water') {
      return this.isWaterKind(kind);
    }
    // Terrestrial ('land')
    return !this.isWaterKind(kind);
  }

  public setMossAtPixel(px: number, py: number): boolean {
    const tx = Math.floor(px / TILE_SIZE);
    const ty = Math.floor(py / TILE_SIZE);
    if (!this.inBounds(tx, ty) || this.isSluiceTile(tx, ty)) return false;
    const i = this.idx(tx, ty);
    if (this.baseTiles[i] === 'stone' && this.waterZoneMask[i] === 0 && this.mossOverlay[i] === 0) {
      this.mossOverlay[i] = 1;
      this.recomputeMetrics();
      return true;
    }
    return false;
  }

  public trimMossAtPixel(px: number, py: number): boolean {
    const tx = Math.floor(px / TILE_SIZE);
    const ty = Math.floor(py / TILE_SIZE);
    if (!this.inBounds(tx, ty)) return false;
    const i = this.idx(tx, ty);
    if (this.mossOverlay[i] === 1) {
      this.mossOverlay[i] = 0;
      this.recomputeMetrics();
      return true;
    }
    return false;
  }

  public growRandomMoss(rng: () => number, count = 2): void {
    for (let n = 0; n < count; n++) {
      const tx = 2 + Math.floor(rng() * (this.cols - 4));
      const ty = 2 + Math.floor(rng() * (this.rows - 4));
      const i = this.idx(tx, ty);
      if (this.baseTiles[i] === 'stone' && this.waterZoneMask[i] === 0 && !this.isSluiceTile(tx, ty)) {
        this.mossOverlay[i] = 1;
      }
    }
    this.recomputeMetrics();
  }

  public findNearestTile(
    px: number,
    py: number,
    predicate: (kind: TileKind) => boolean,
    maxRadiusTiles = 18
  ): { x: number; y: number } | null {
    const stx = Math.floor(px / TILE_SIZE);
    const sty = Math.floor(py / TILE_SIZE);
    for (let r = 1; r <= maxRadiusTiles; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const tx = stx + dx;
          const ty = sty + dy;
          if (!this.inBounds(tx, ty)) continue;
          if (predicate(this.getTile(tx, ty))) {
            return {
              x: (tx + 0.5) * TILE_SIZE,
              y: (ty + 0.5) * TILE_SIZE,
            };
          }
        }
      }
    }
    return null;
  }

  public recomputeMetrics(): void {
    let waterCount = 0;
    let mossCount = 0;
    const total = this.cols * this.rows;
    for (let ty = 0; ty < this.rows; ty++) {
      for (let tx = 0; tx < this.cols; tx++) {
        const k = this.getTile(tx, ty);
        if (this.isWaterKind(k)) waterCount++;
        if (k === 'moss') mossCount++;
      }
    }
    this.cachedWaterRatio = waterCount / total;
    this.cachedMossRatio = mossCount / total;
  }

  public get waterRatio(): number {
    return this.cachedWaterRatio;
  }

  public get mossRatio(): number {
    return this.cachedMossRatio;
  }

  public get openGateCount(): number {
    return this.sluiceGates.filter((g) => g.isOpen).length;
  }

  public serializeMoss(): Array<[number, number]> {
    const res: Array<[number, number]> = [];
    for (let ty = 0; ty < this.rows; ty++) {
      for (let tx = 0; tx < this.cols; tx++) {
        if (this.mossOverlay[this.idx(tx, ty)] === 1) {
          res.push([tx, ty]);
        }
      }
    }
    return res;
  }

  public restoreState(sluiceStates: Record<string, boolean>, mossCoords: Array<[number, number]>): void {
    for (const g of this.sluiceGates) {
      if (typeof sluiceStates[g.id] === 'boolean') {
        g.isOpen = sluiceStates[g.id];
      }
    }
    this.mossOverlay.fill(0);
    for (const [tx, ty] of mossCoords) {
      if (this.inBounds(tx, ty)) {
        const i = this.idx(tx, ty);
        if (this.baseTiles[i] === 'stone' && this.waterZoneMask[i] === 0) {
          this.mossOverlay[i] = 1;
        }
      }
    }
    this.recomputeMetrics();
  }

  public isTileWalkable(
    tx: number,
    ty: number,
    habitat: HabitatType,
    pontoonMask?: Set<number>
  ): boolean {
    if (tx < 1 || ty < 1 || tx >= this.cols - 1 || ty >= this.rows - 1) return false;
    const kind = this.getTile(tx, ty);
    if (kind === 'pillar' || kind === 'sluice_closed') {
      return habitat === 'hover';
    }
    if (habitat === 'hover' || habitat === 'amphibious') return true;
    if (habitat === 'water') return this.isWaterKind(kind);
    if (!this.isWaterKind(kind)) return true;
    return Boolean(pontoonMask && pontoonMask.has(this.idx(tx, ty)));
  }

  public hasClearLine(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    habitat: HabitatType,
    pontoonMask?: Set<number>
  ): boolean {
    if (habitat === 'hover') return true;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.ceil(dist / 7));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sx = x0 + (x1 - x0) * t;
      const sy = y0 + (y1 - y0) * t;
      const tx = Math.floor(sx / TILE_SIZE);
      const ty = Math.floor(sy / TILE_SIZE);
      if (!this.isTileWalkable(tx, ty, habitat, pontoonMask)) {
        return false;
      }
    }
    return true;
  }

  public findPathStep(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    habitat: HabitatType,
    pontoonCoords?: Array<{ x: number; y: number }>
  ): { x: number; y: number; reachable: boolean } {
    if (habitat === 'hover') {
      return { x: toX, y: toY, reachable: true };
    }

    let pontoonMask: Set<number> | undefined;
    if (habitat === 'land' && pontoonCoords && pontoonCoords.length > 0) {
      pontoonMask = new Set<number>();
      for (const p of pontoonCoords) {
        const ptx = Math.floor(p.x / TILE_SIZE);
        const pty = Math.floor(p.y / TILE_SIZE);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (this.inBounds(ptx + dx, pty + dy)) {
              pontoonMask.add(this.idx(ptx + dx, pty + dy));
            }
          }
        }
      }
    }

    // Fast path: straight unobstructed line!
    if (this.hasClearLine(fromX, fromY, toX, toY, habitat, pontoonMask)) {
      return { x: toX, y: toY, reachable: true };
    }

    let stx = Math.max(1, Math.min(this.cols - 2, Math.floor(fromX / TILE_SIZE)));
    let sty = Math.max(1, Math.min(this.rows - 2, Math.floor(fromY / TILE_SIZE)));
    let gtx = Math.max(1, Math.min(this.cols - 2, Math.floor(toX / TILE_SIZE)));
    let gty = Math.max(1, Math.min(this.rows - 2, Math.floor(toY / TILE_SIZE)));

    // If start tile is momentarily touching an edge, snap to nearest walkable neighbor
    if (!this.isTileWalkable(stx, sty, habitat, pontoonMask)) {
      let snapped = false;
      for (let r = 1; r <= 2 && !snapped; r++) {
        for (let dy = -r; dy <= r && !snapped; dy++) {
          for (let dx = -r; dx <= r && !snapped; dx++) {
            if (this.isTileWalkable(stx + dx, sty + dy, habitat, pontoonMask)) {
              stx += dx;
              sty += dy;
              snapped = true;
            }
          }
        }
      }
      if (!snapped) return { x: toX, y: toY, reachable: false };
    }

    // If goal tile is on water/pillar (e.g. cooling at canal bank or approaching shore-side bot), snap within 1 tile
    if (!this.isTileWalkable(gtx, gty, habitat, pontoonMask)) {
      let bestGx = -1;
      let bestGy = -1;
      let bestD = 999999;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = gtx + dx;
          const ny = gty + dy;
          if (this.isTileWalkable(nx, ny, habitat, pontoonMask)) {
            const cx = (nx + 0.5) * TILE_SIZE;
            const cy = (ny + 0.5) * TILE_SIZE;
            const d = (cx - toX) * (cx - toX) + (cy - toY) * (cy - toY);
            if (d < bestD) {
              bestD = d;
              bestGx = nx;
              bestGy = ny;
            }
          }
        }
      }
      if (bestGx < 0) {
        // Target is deep inside an impassable area (>1 tile away from any walkable bank)
        return { x: toX, y: toY, reachable: false };
      }
      gtx = bestGx;
      gty = bestGy;
    }

    if (stx === gtx && sty === gty) {
      return { x: (gtx + 0.5) * TILE_SIZE, y: (gty + 0.5) * TILE_SIZE, reachable: true };
    }

    this.bfsStamp += 1;
    if (this.bfsStamp > 1_000_000_000) {
      this.bfsVisited.fill(0);
      this.bfsStamp = 1;
    }
    const stamp = this.bfsStamp;
    const startIdx = this.idx(stx, sty);
    const goalIdx = this.idx(gtx, gty);

    let head = 0;
    let tail = 0;
    this.bfsQueue[tail++] = startIdx;
    this.bfsVisited[startIdx] = stamp;
    this.bfsParent[startIdx] = -1;

    let found = false;
    while (head < tail) {
      const cur = this.bfsQueue[head++];
      if (cur === goalIdx) {
        found = true;
        break;
      }
      const cx = cur % this.cols;
      const cy = (cur / this.cols) | 0;

      // 4 cardinal neighbors + 4 safe corner-free diagonals
      const dirs: Array<[number, number]> = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ];
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (!this.isTileWalkable(nx, ny, habitat, pontoonMask)) continue;
        if (dx !== 0 && dy !== 0) {
          // Prevent diagonal corner cutting across water/pillars
          if (
            !this.isTileWalkable(cx + dx, cy, habitat, pontoonMask) ||
            !this.isTileWalkable(cx, cy + dy, habitat, pontoonMask)
          ) {
            continue;
          }
        }
        const nIdx = this.idx(nx, ny);
        if (this.bfsVisited[nIdx] === stamp) continue;
        this.bfsVisited[nIdx] = stamp;
        this.bfsParent[nIdx] = cur;
        this.bfsQueue[tail++] = nIdx;
      }
    }

    if (!found) {
      return { x: toX, y: toY, reachable: false };
    }

    // Reconstruct path from goal back to start and pick furthest visible waypoint up to 4 tiles ahead
    const path: number[] = [];
    let trace = goalIdx;
    while (trace !== -1 && trace !== startIdx) {
      path.push(trace);
      trace = this.bfsParent[trace];
    }
    path.reverse();

    let chosenIdx = path[0];
    const maxLookahead = Math.min(path.length - 1, 4);
    for (let i = maxLookahead; i >= 1; i--) {
      const cand = path[i];
      const wx = ((cand % this.cols) + 0.5) * TILE_SIZE;
      const wy = (((cand / this.cols) | 0) + 0.5) * TILE_SIZE;
      if (this.hasClearLine(fromX, fromY, wx, wy, habitat, pontoonMask)) {
        chosenIdx = cand;
        break;
      }
    }

    return {
      x: ((chosenIdx % this.cols) + 0.5) * TILE_SIZE,
      y: (((chosenIdx / this.cols) | 0) + 0.5) * TILE_SIZE,
      reachable: true,
    };
  }
}
