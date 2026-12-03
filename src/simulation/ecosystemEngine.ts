import { AmbientAudioEngine } from '../audio/ambientAudio';
import { SPECIES_LIST, SPECIES_MAP } from '../robots/registry';
import type {
  DiscoveryRecord,
  EventBannerState,
  EventVisualActor,
  FacilityInstance,
  FacilityKind,
  FloatingEffect,
  HabitatType,
  MechanicalEgg,
  PopulationSnapshot,
  RobotInstance,
  SavedSanctuaryState,
  ScreenFlashState,
  ScreenShakeState,
  SimulationContext,
  SpeciesDefinition,
  TimePhase,
  WeatherEvent,
  WorldObject,
} from '../types/simulation';
import {
  countDiscoveredSpecies,
  getCollectionPerks,
  getMilestoneForCount,
  type CollectionPerks,
} from '../world/collectionRewards';
import { FACILITY_MAP } from '../world/facilities';
import { CORE_X, CORE_Y, SanctuaryMap, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from '../world/sanctuaryMap';
import {
  DAY_DURATION_SEC,
  getTimePhase,
  rollNextWeather,
  WEATHER_EVENT_META,
  WEATHER_LABELS,
} from '../world/weatherAndTime';
import { ObservationDiary } from './diary';
import {
  EGG_META,
  getEggKindForSpecies,
  pickNaturalOriginStory,
  updateMechanicalEggs,
} from './eggSystem';
import { updateFacilities } from './facilitySystem';
import { clearSanctuaryState, loadSanctuaryState, saveSanctuaryState } from './persistence';
import { createPredationEffect, processPredationForRobot } from './predationSystem';

export class EcosystemEngine {
  public readonly map = new SanctuaryMap();
  public readonly diary = new ObservationDiary();
  public readonly audio = new AmbientAudioEngine();

  public day = 1;
  public dayProgress = 0.22; // Start in crisp morning light
  public timePhase: TimePhase = 'day';
  public weather: WeatherEvent = 'clear';
  public weatherTimer = 34;

  public speedMultiplier: 0 | 1 | 2 | 5 = 1;
  public trackedRobotId: string | null = null;
  public selectedFacilityId: string | null = null;
  public selectedEggId: string | null = null;

  public robots: RobotInstance[] = [];
  public objects: WorldObject[] = [];
  public facilities: FacilityInstance[] = [];
  public eggs: MechanicalEgg[] = [];
  public effects: FloatingEffect[] = [];
  public eventActors: EventVisualActor[] = [];
  public screenShake: ScreenShakeState | null = null;
  public screenFlash: ScreenFlashState | null = null;
  public activeEventBanner: EventBannerState | null = null;
  public discovered: Record<string, DiscoveryRecord> = {};
  public collectedRelics: Record<string, boolean> = {};
  public history: PopulationSnapshot[] = [];
  public inviteCooldown = 0;
  public predationCount = 0;
  public hatchedCount = 0;

  private uidCounters: Record<string, number> = {};
  private objSeq = 1;
  private botSeq = 1;
  private facSeq = 1;
  private eggSeq = 1;
  private eventActorSeq = 1;
  private eventBannerSeq = 1;
  private eventBeatTimer = 0;
  private isSeedingInitial = false;
  private ecologyCheckTimer = 2.0;
  private legendaryCheckTimer = 3.0;
  private autoSaveTimer = 6.0;
  private snapshotLastDay = 0;

  public onDiaryUpdated?: () => void;
  public onDiscoveryUpdated?: (species: SpeciesDefinition) => void;
  public onEventBannerUpdated?: () => void;

  constructor() {
    const saved = loadSanctuaryState();
    if (saved) {
      this.restoreFromSave(saved);
    } else {
      this.seedFreshSanctuary();
    }
  }

  public getCollectionPerks(): CollectionPerks {
    return getCollectionPerks(this.discovered);
  }

  public get maxTotalFacilities(): number {
    return this.getCollectionPerks().maxTotalFacilities;
  }

  public get maxPerFacilityKind(): number {
    return this.getCollectionPerks().maxPerFacilityKind;
  }

  public getActiveLegendaryBots(): RobotInstance[] {
    return this.robots.filter((r) => SPECIES_MAP.get(r.speciesId)?.tier === 'legendary');
  }

  private rng = (): number => Math.random();

  public seedFreshSanctuary(): void {
    this.isSeedingInitial = true;
    this.day = 1;
    this.dayProgress = 0.22;
    this.timePhase = getTimePhase(this.dayProgress);
    this.weather = 'clear';
    this.weatherTimer = 32;
    this.robots = [];
    this.objects = [];
    this.facilities = [];
    this.eggs = [];
    this.effects = [];
    this.eventActors = [];
    this.screenShake = null;
    this.screenFlash = null;
    this.activeEventBanner = null;
    this.discovered = {};
    this.collectedRelics = {};
    this.history = [];
    this.uidCounters = {};
    this.trackedRobotId = null;
    this.selectedFacilityId = null;
    this.selectedEggId = null;
    this.predationCount = 0;
    this.hatchedCount = 0;

    // Reset map sluice gates (North & West open, East closed so player can experiment)
    this.map.sluiceGates[0].isOpen = true;
    this.map.sluiceGates[1].isOpen = true;
    this.map.sluiceGates[2].isOpen = false;
    this.map.setHighWaterOverride(false);
    this.map.recomputeMetrics();

    // Seed natural crystals & ancient parts across the expanded 1536x1024 sanctuary
    const crystalSpots: Array<[number, number]> = [
      [CORE_X - 90, CORE_Y - 64],
      [CORE_X + 90, CORE_Y + 52],
      [288, 368], // NW Garden Isle
      [288, 632], // SW Observatory Isle
      [1232, 480], // East Star-Altar Island
      [480, 144],
      [1056, 144],
      [420, 896],
      [1110, 896],
    ];
    for (const [cx, cy] of crystalSpots) {
      this.spawnObjectInternal({
        kind: 'energy_crystal',
        x: cx,
        y: cy,
        energy: 95,
        stage: 2,
        ttl: -1,
      });
    }

    const partSpots: Array<[number, number, 'ancient_part_gear' | 'ancient_part_stone']> = [
      [CORE_X - 50, CORE_Y + 46, 'ancient_part_stone'],
      [CORE_X + 55, CORE_Y - 54, 'ancient_part_gear'],
      [CORE_X - 135, CORE_Y - 10, 'ancient_part_stone'],
      [304, 384, 'ancient_part_gear'],
      [1216, 512, 'ancient_part_stone'],
    ];
    for (const [px, py, kind] of partSpots) {
      this.spawnObjectInternal({
        kind,
        x: px,
        y: py,
        energy: 30,
        stage: 1,
        ttl: 240,
      });
    }

    // Seed 2 starter ancient facilities nestled beside the central courtyard
    this.seedStarterFacilities();

    // Seed vibrant balanced initial population for the expanded sanctuary
    const tinySpecies = SPECIES_LIST.filter((s) => s.tier === 'tiny');
    const mediumSpecies = SPECIES_LIST.filter((s) => s.tier === 'medium');
    const largeSpecies = SPECIES_LIST.filter((s) => s.tier === 'large');

    // ~24 tiny bots across registered tiny species
    for (let i = 0; i < 24; i++) {
      const sp = tinySpecies[i % tinySpecies.length];
      if (sp) this.spawnRobotNearHabitat(sp);
    }

    // ~15 medium bots across registered medium species
    for (let i = 0; i < 15; i++) {
      const sp = mediumSpecies[i % mediumSpecies.length];
      if (sp) this.spawnRobotNearHabitat(sp);
    }

    // 2 initial flagship large bots so scale contrast & food chain are immediately visible!
    if (largeSpecies.length > 0) {
      this.spawnRobotAt(largeSpecies[0].id, CORE_X, CORE_Y - 72);
    }
    const forgeSp = SPECIES_MAP.get('g06_forge_foundry');
    if (forgeSp) {
      this.spawnRobotAt(forgeSp.id, CORE_X + 185, CORE_Y - 88);
    }

    // Seed 3 starter Mechanical Eggs near the courtyard & canal so players witness incubation & hatching right away
    this.spawnEgg(
      't03_lumen_firefly',
      CORE_X - 38,
      CORE_Y + 46,
      '石畳の隙間に落ちた星屑の欠片が、古代コアの鼓動を受けて小さな種繭を結んだ。',
      0.52
    );
    this.spawnEgg(
      'm05_mend_wrench',
      CORE_X + 68,
      CORE_Y - 40,
      '工房のそばに集まった古代歯車どうしが共鳴し、真鍮の歯車繭の中で新たな命を紡いでいる。',
      0.34
    );
    this.spawnEgg(
      't09_dew_tadpole',
      CORE_X + 48,
      344, // North ring canal water (tx 51, ty 21)
      '澄んだ水路の底で揺らめく泡が真珠の殻に包まれ、水面へふわりと浮かび上がった。',
      0.58
    );

    this.diary.entries = [];
    this.diary.record(
      1,
      this.timePhase,
      '広大な遺跡の中庭で観察記録を開始した。集光充電塔と工房の傍らでは機械生命の繭が脈打ち、水路や島々を自律機たちが巡っている。'
    );
    this.recordPopulationSnapshot();
    this.isSeedingInitial = false;
  }

  private seedStarterFacilities(): void {
    this.facilities.push(
      {
        id: `fac_init_${this.facSeq++}`,
        kind: 'solar_pylon',
        x: CORE_X - 56,
        y: CORE_Y - 56,
        activeTimer: 1.5,
        pulseTimer: 4,
        charge: 65,
        interactions: 0,
        lastSynergyLabel: '集光待機中',
        builtDay: this.day,
      },
      {
        id: `fac_init_${this.facSeq++}`,
        kind: 'tinker_workshop',
        x: CORE_X + 56,
        y: CORE_Y + 54,
        activeTimer: 1.2,
        pulseTimer: 12,
        charge: 40,
        interactions: 0,
        lastSynergyLabel: '整備待機中',
        builtDay: this.day,
      }
    );
  }

  public resetSanctuary(): void {
    clearSanctuaryState();
    const FreshMap = new SanctuaryMap();
    this.map.restoreState(
      { north_gate: true, west_gate: true, east_gate: false },
      FreshMap.serializeMoss()
    );
    this.seedFreshSanctuary();
    this.onDiaryUpdated?.();
  }

  private restoreFromSave(saved: SavedSanctuaryState): void {
    this.isSeedingInitial = true;
    const isLegacyV1 = (saved.version ?? 1) < 2;
    const dx = isLegacyV1 ? CORE_X - 480 : 0; // +288px (+18 tiles)
    const dy = isLegacyV1 ? CORE_Y - 304 : 0; // +208px (+13 tiles)
    const dtx = Math.round(dx / TILE_SIZE);
    const dty = Math.round(dy / TILE_SIZE);

    this.day = saved.day || 1;
    this.dayProgress = saved.dayProgress ?? 0.22;
    this.timePhase = getTimePhase(this.dayProgress);
    this.weather = saved.weather || 'clear';
    this.weatherTimer = saved.weatherTimer || 25;

    let restoredMoss = (saved.mossCoords || []).map(([tx, ty]) => [tx + dtx, ty + dty] as [number, number]);
    if (isLegacyV1) {
      // Blend fresh outer-terrace moss from the expanded 96x64 map with migrated inner moss
      const freshOuter = new SanctuaryMap().serializeMoss();
      restoredMoss = [...restoredMoss, ...freshOuter];
    }
    this.map.restoreState(saved.sluiceStates || {}, restoredMoss);
    this.map.setHighWaterOverride(this.weather === 'high_water');

    this.robots = (saved.robots || [])
      .filter((r) => SPECIES_MAP.has(r.speciesId))
      .map((r) => (isLegacyV1 ? { ...r, x: r.x + dx, y: r.y + dy } : r));
    this.objects = (saved.objects || []).map((o) => (isLegacyV1 ? { ...o, x: o.x + dx, y: o.y + dy } : o));
    if (Array.isArray(saved.facilities)) {
      this.facilities = saved.facilities
        .filter((f) => FACILITY_MAP.has(f.kind))
        .map((f) => (isLegacyV1 ? { ...f, x: f.x + dx, y: f.y + dy } : f));
    } else {
      this.facilities = [];
      this.seedStarterFacilities();
    }
    this.eggs = Array.isArray(saved.eggs)
      ? saved.eggs
          .filter((e) => SPECIES_MAP.has(e.speciesId))
          .map((e) => (isLegacyV1 ? { ...e, x: e.x + dx, y: e.y + dy } : e))
      : [];
    this.predationCount = saved.predationCount ?? 0;
    this.hatchedCount = saved.hatchedCount ?? 0;
    this.discovered = saved.discovered || {};
    this.collectedRelics = { ...(saved.collectedRelics || {}) };
    for (const o of this.objects) {
      if (o.kind.startsWith('relic_')) {
        this.collectedRelics[o.kind] = true;
      }
    }
    this.diary.restore(saved.diary || []);
    this.history = saved.history || [];
    this.snapshotLastDay = this.day;

    if (this.robots.length < 16) {
      this.replenishFoundationalPopulation();
    }
    if (this.eggs.length === 0) {
      this.spawnEgg(
        't03_lumen_firefly',
        CORE_X - 38,
        CORE_Y + 46,
        '石畳の隙間に落ちた星屑の欠片が、古代コアの鼓動を受けて小さな種繭を結んだ。',
        0.45
      );
      this.spawnEgg(
        'm05_mend_wrench',
        CORE_X + 68,
        CORE_Y - 40,
        '工房のそばに集まった古代歯車どうしが共鳴し、真鍮の歯車繭の中で新たな命を紡いでいる。',
        0.25
      );
    }
    this.isSeedingInitial = false;
  }

  public saveNow(): void {
    const sluiceStates: Record<string, boolean> = {};
    for (const g of this.map.sluiceGates) {
      sluiceStates[g.id] = g.isOpen;
    }
    const payload: SavedSanctuaryState = {
      version: 2,
      day: this.day,
      dayProgress: this.dayProgress,
      weather: this.weather,
      weatherTimer: this.weatherTimer,
      sluiceStates,
      mossCoords: this.map.serializeMoss(),
      robots: this.robots,
      objects: this.objects,
      facilities: this.facilities,
      eggs: this.eggs,
      predationCount: this.predationCount,
      hatchedCount: this.hatchedCount,
      collectedRelics: this.collectedRelics,
      discovered: this.discovered,
      diary: this.diary.entries,
      history: this.history,
    };
    saveSanctuaryState(payload);
  }

  private registerDiscovery(sp: SpeciesDefinition, x?: number, y?: number): void {
    const existing = this.discovered[sp.id];
    if (!existing) {
      this.discovered[sp.id] = { discoveredDay: this.day, seenCount: 1 };
      this.onDiscoveryUpdated?.(sp);

      if (!this.isSeedingInitial) {
        const foundCount = countDiscoveredSpecies(this.discovered);
        const totalCount = SPECIES_LIST.length;
        const milestone = getMilestoneForCount(foundCount);

        if (x !== undefined && y !== undefined) {
          this.effects.push({
            x,
            y,
            kind: 'star_ring',
            age: 0,
            maxAge: 1.5,
            radius: 44,
            color: sp.tier === 'legendary' ? 'rgba(255, 224, 128, 0.95)' : 'rgba(138, 244, 210, 0.9)',
          });
        }

        if (milestone) {
          this.audio.playDiscoveryChime(true);
          this.triggerScreenFlash('rgba(255, 228, 138, 1)', 0.22, 0.55);
          this.activeEventBanner = {
            id: this.eventBannerSeq++,
            kind: 'milestone',
            tag: `図鑑 ${foundCount}/${totalCount} 達成`,
            title: `${milestone.title} に昇格！`,
            subtitle: `新種『${sp.name}』登録｜特典解放：${milestone.rewardShort}`,
            accent: '#ffd166',
            elapsed: 0,
            duration: 6.8,
          };
          this.onEventBannerUpdated?.();
          this.logDiaryInternal(
            `【図鑑報酬解放】新種『${sp.name}』を確認し発見数が${foundCount}種に到達！${milestone.title}へ昇格し「${milestone.rewardShort}」が解放された。`,
            { isLegendary: true, speciesId: sp.id }
          );
        } else if (sp.tier !== 'legendary') {
          this.audio.playDiscoveryChime(false);
          // Avoid overwriting an active legendary or milestone banner
          if (!this.activeEventBanner || (this.activeEventBanner.kind !== 'legendary' && this.activeEventBanner.kind !== 'milestone')) {
            this.activeEventBanner = {
              id: this.eventBannerSeq++,
              kind: 'discovery',
              tag: `新種発見 ${foundCount}/${totalCount}`,
              title: `No.${String(sp.dexNumber).padStart(2, '0')} ${sp.name}`,
              subtitle: `${sp.subtitle} を図鑑に新規登録した`,
              accent: '#76e8c8',
              elapsed: 0,
              duration: 4.8,
            };
            this.onEventBannerUpdated?.();
          }
        }
      }
    } else {
      existing.seenCount += 1;
    }
  }

  private findSpawnPointForHabitat(habitat: HabitatType): { x: number; y: number } {
    for (let i = 0; i < 45; i++) {
      const x = 48 + this.rng() * (WORLD_WIDTH - 96);
      const y = 48 + this.rng() * (WORLD_HEIGHT - 96);
      if (this.map.isWalkableFor(x, y, habitat)) {
        return { x, y };
      }
    }
    // Fallback to eternal spring for water or central plaza for land
    return habitat === 'water' ? { x: CORE_X, y: 96 } : { x: CORE_X, y: CORE_Y };
  }

  public spawnRobotNearHabitat(sp: SpeciesDefinition): RobotInstance | null {
    const pt = this.findSpawnPointForHabitat(sp.habitat);
    return this.spawnRobotAt(sp.id, pt.x, pt.y);
  }

  public spawnEgg(
    speciesId: string,
    x: number,
    y: number,
    originText?: string,
    initialProgress = 0
  ): MechanicalEgg | null {
    const sp = SPECIES_MAP.get(speciesId);
    if (!sp || sp.tier === 'legendary' || sp.tier === 'phenomenon') return null;
    if (this.eggs.length >= 12) return null;

    const kind = getEggKindForSpecies(speciesId);
    const meta = EGG_META[kind];
    let ex = Math.max(32, Math.min(WORLD_WIDTH - 32, x));
    let ey = Math.max(32, Math.min(WORLD_HEIGHT - 32, y));

    // Snap egg onto an appropriate tile (water for egg_water, dry walkable tile for land/hover eggs)
    if (kind === 'egg_water') {
      if (!this.map.isWalkableFor(ex, ey, 'water')) {
        const nearW = this.map.findNearestTile(ex, ey, (k) => this.map.isWaterKind(k), 10);
        if (nearW) {
          ex = nearW.x;
          ey = nearW.y;
        } else {
          const fallback = this.findSpawnPointForHabitat('water');
          ex = fallback.x;
          ey = fallback.y;
        }
      }
    } else if (!this.map.isWalkableFor(ex, ey, 'land') || Math.hypot(ex - CORE_X, ey - CORE_Y) < 28) {
      const nearL = this.map.findNearestTile(
        ex,
        ey,
        (k) => k === 'stone' || k === 'plaza' || k === 'moss',
        8
      );
      if (nearL) {
        ex = nearL.x;
        ey = nearL.y;
      } else {
        const fallback = this.pickVisibleCourtyardLandPoint();
        ex = fallback.x;
        ey = fallback.y;
      }
    }

    const egg: MechanicalEgg = {
      id: `egg_${Date.now()}_${this.eggSeq++}`,
      kind,
      speciesId,
      x: ex,
      y: ey,
      progress: Math.max(0, Math.min(0.95, initialProgress)),
      incubationSec: meta.baseSec * (0.88 + this.rng() * 0.24),
      nurturedCount: 0,
      originText: originText ?? pickNaturalOriginStory(kind, this.rng),
      wobblePhase: this.rng() * Math.PI * 2,
      createdDay: this.day,
    };
    this.eggs.push(egg);
    if (!this.isSeedingInitial) {
      this.effects.push({
        x: ex,
        y: ey - 4,
        kind: kind === 'egg_water' ? 'pulse_cyan' : 'pulse_gold',
        age: 0,
        maxAge: 0.9,
        radius: 22,
        color: meta.glowColor,
      });
    }
    return egg;
  }

  public findEggAtPixel(worldX: number, worldY: number, hitRadius = 20): MechanicalEgg | null {
    let best: MechanicalEgg | null = null;
    let bestD = Math.max(20, hitRadius);
    for (const egg of this.eggs) {
      const d = Math.hypot(egg.x - worldX, egg.y - 6 - worldY);
      if (d <= bestD) {
        best = egg;
        bestD = d;
      }
    }
    return best;
  }

  public playerWarmEgg(eggId: string): { ok: boolean; hatched?: boolean; message?: string } {
    const egg = this.eggs.find((e) => e.id === eggId);
    if (!egg) return { ok: false, message: 'すでに孵化したか、見つかりませんでした' };
    const meta = EGG_META[egg.kind];
    egg.nurturedCount += 1;
    egg.progress = Math.min(1.0, egg.progress + 0.26);
    egg.playerWarmedAt = Date.now();
    this.effects.push({
      x: egg.x,
      y: egg.y - 5,
      kind: egg.kind === 'egg_water' ? 'pulse_cyan' : 'pulse_gold',
      age: 0,
      maxAge: 0.9,
      radius: 28,
      color: meta.hatchColor,
    });
    this.audio.playInterventionTone('crystal');
    if (egg.progress >= 1.0) {
      const idx = this.eggs.findIndex((e) => e.id === egg.id);
      if (idx >= 0) this.eggs.splice(idx, 1);
      this.hatchMechanicalEgg(egg);
      return { ok: true, hatched: true, message: `${meta.name}が温められて殻を破った！` };
    }
    return { ok: true, hatched: false, message: `${meta.name}をそっと温めた（孵化進行度 ${Math.round(egg.progress * 100)}%）` };
  }

  private hatchMechanicalEgg(egg: MechanicalEgg): void {
    const sp = SPECIES_MAP.get(egg.speciesId);
    if (!sp) return;
    const meta = EGG_META[egg.kind];
    const bot = this.spawnRobotAt(sp.id, egg.x, egg.y);
    if (!bot) return;

    this.hatchedCount += 1;
    bot.hopZ = 9;
    bot.emote = 'heart';
    bot.emoteTimer = 1.8;
    bot.statusText = '殻を破って目を覚ましたばかり';

    if (this.selectedEggId === egg.id) {
      this.selectedEggId = null;
      this.trackedRobotId = bot.id;
    }

    this.effects.push(
      {
        x: egg.x,
        y: egg.y - 4,
        kind: 'egg_hatch',
        age: 0,
        maxAge: 1.15,
        radius: egg.kind === 'egg_large' ? 46 : 30,
        color: meta.hatchColor,
      },
      {
        x: egg.x,
        y: egg.y,
        kind: 'star_ring',
        age: 0,
        maxAge: 1.0,
        radius: egg.kind === 'egg_large' ? 54 : 32,
        color: meta.glowColor,
      }
    );
    if (egg.kind === 'egg_large') {
      this.triggerScreenShake(2.2, 0.32);
    }
    this.audio.playHatchChime(egg.kind === 'egg_large');
    this.logDiaryInternal(
      `${meta.name}の殻が光とともに弾け、生まれたての『${sp.name}（${bot.uid}）』が箱庭へ最初の一歩を踏み出した！`,
      { speciesId: sp.id, dedupeKey: `hatch_${sp.id}`, cooldownSec: 8 }
    );
  }

  public spawnRobotAt(speciesId: string, x: number, y: number): RobotInstance | null {
    const sp = SPECIES_MAP.get(speciesId);
    if (!sp) return null;

    const count = (this.uidCounters[sp.codePrefix] || 0) + 1;
    this.uidCounters[sp.codePrefix] = count;
    const uid = `${sp.codePrefix}-${String(count % 100).padStart(2, '0')}`;

    const [minAge, maxAge] = sp.maxAgeDays;
    const maxAgeDays = minAge + this.rng() * (maxAge - minAge);
    const perks = this.getCollectionPerks();

    const bot: RobotInstance = {
      id: `bot_${Date.now()}_${this.botSeq++}`,
      uid,
      speciesId: sp.id,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: this.rng() < 0.5 ? 1 : -1,
      energy: 78 + this.rng() * 22,
      heat: 12 + this.rng() * 14,
      ageDays: 0,
      maxAgeDays,
      statusText: '箱庭の空気を確かめ中',
      animFrame: 0,
      animTimer: this.rng() * 5,
      hopZ: 0,
      emote: 'none',
      emoteTimer: 0,
      carrierId: null,
      deckSlot: 0,
      targetX: null,
      targetY: null,
      targetObjId: null,
      targetBotId: null,
      actionTimer: sp.tier === 'legendary' ? 1.4 : 1 + this.rng() * 4,
      sleepTimer: 0,
      greetCooldown: 2 + this.rng() * 4,
      stayRemaining:
        sp.tier === 'legendary' ? perks.legendaryStaySec : sp.tier === 'phenomenon' ? 34 : undefined,
      memory: {},
    };

    this.robots.push(bot);
    this.registerDiscovery(sp, x, y);
    return bot;
  }

  private spawnObjectInternal(partial: Omit<WorldObject, 'id'>): WorldObject | null {
    const isRelic = partial.kind.startsWith('relic_');
    if (isRelic) {
      this.collectedRelics[partial.kind] = true;
      const existingRelic = this.objects.find((o) => o.kind === partial.kind);
      if (existingRelic) {
        existingRelic.x = partial.x;
        existingRelic.y = partial.y;
        existingRelic.energy = partial.energy;
        return existingRelic;
      }
    }
    if (this.objects.length >= 88) {
      if (!isRelic) return null;
      const evictIdx = this.objects.findIndex((o) => !o.kind.startsWith('relic_'));
      if (evictIdx >= 0) this.objects.splice(evictIdx, 1);
    }
    const obj: WorldObject = {
      ...partial,
      id: `obj_${Date.now()}_${this.objSeq++}`,
    };
    this.objects.push(obj);
    return obj;
  }

  private coreInvokeCooldown = 0;

  // Player Interventions
  public playerInvokeAncientCoreAt(worldX: number, worldY: number, hitRadius = 26): boolean {
    if (Math.hypot(worldX - CORE_X, worldY - CORE_Y) > Math.max(26, hitRadius)) {
      return false;
    }
    if (this.coreInvokeCooldown > 0) {
      return true;
    }
    this.coreInvokeCooldown = this.getCollectionPerks().coreInvokeCooldownSec;
    const next = rollNextWeather(this.timePhase, this.rng);
    this.triggerWeatherEvent(
      next.weather,
      next.durationSec,
      `中央の古代コアにそっと触れると淡い波動が空へ昇った。${next.diaryNote}`
    );

    this.eventActors.push({
      id: `eva_${this.eventActorSeq++}`,
      kind: 'core_beam',
      x: CORE_X,
      y: CORE_Y,
      age: 0,
      maxAge: 1.5,
      seed: this.rng() * 100,
      color: '#9bf0ff',
      scale: 0.9,
    });
    this.effects.push({
      x: CORE_X,
      y: CORE_Y,
      kind: 'star_ring',
      age: 0,
      maxAge: 1.3,
      radius: 72,
      color: 'rgba(155, 234, 250, 0.9)',
    });
    return true;
  }

  public playerInviteSpecies(speciesId: string): { ok: boolean; reason?: string; bot?: RobotInstance } {
    const sp = SPECIES_MAP.get(speciesId);
    if (!sp) return { ok: false, reason: '不明な種別です' };
    if (!this.discovered[sp.id]) {
      return { ok: false, reason: '未発見の種は来訪を促せません' };
    }
    const perks = this.getCollectionPerks();
    if (sp.tier === 'legendary' && !perks.canInviteLegendary) {
      return { ok: false, reason: '真の希少種の再訪招致は全52種コンプリートで解放されます' };
    }
    if (sp.tier !== 'legendary' && !perks.canInviteFound) {
      return { ok: false, reason: '図鑑34種達成（Rank III・現象調律師）で解放されます' };
    }
    if (this.inviteCooldown > 0) {
      return { ok: false, reason: `古代コアの共鳴準備中です（あと${Math.ceil(this.inviteCooldown)}秒）` };
    }
    if (sp.tier === 'legendary' && this.robots.some((r) => r.speciesId === sp.id)) {
      return { ok: false, reason: `${sp.name}はすでに箱庭に滞在中です` };
    }

    const pt =
      sp.habitat === 'water'
        ? this.findSpawnPointForHabitat('water')
        : sp.tier === 'legendary'
          ? { x: CORE_X, y: CORE_Y - 26 }
          : this.pickVisibleCourtyardLandPoint();

    const bot = this.spawnRobotAt(sp.id, pt.x, pt.y);
    if (!bot) return { ok: false, reason: '呼び出しに失敗しました' };

    this.inviteCooldown = 12;
    this.trackedRobotId = bot.id;
    this.selectedFacilityId = null;
    this.selectedEggId = null;

    if (sp.tier === 'legendary') {
      this.spawnLegendaryArrivalChoreography(sp, bot.x, bot.y);
      this.audio.playLegendaryChime();
    } else {
      this.eventActors.push({
        id: `eva_${this.eventActorSeq++}`,
        kind: 'core_beam',
        x: bot.x,
        y: bot.y,
        age: 0,
        maxAge: 1.4,
        seed: this.rng() * 1000,
        color: '#76e8c8',
        scale: 0.78,
      });
      this.effects.push({
        x: bot.x,
        y: bot.y,
        kind: 'star_ring',
        age: 0,
        maxAge: 1.25,
        radius: 44,
        color: 'rgba(130, 242, 208, 0.9)',
      });
      this.audio.playDiscoveryChime(false);
    }

    this.logDiaryInternal(
      `図鑑の記録を古代コアへ共鳴させ、お気に入りの『${sp.name}（${bot.uid}）』を箱庭へ迎え入れた。`,
      { isLegendary: sp.tier === 'legendary', speciesId: sp.id, dedupeKey: `invite_${sp.id}`, cooldownSec: 4 }
    );
    return { ok: true, bot };
  }

  public playerToggleSluiceAt(worldX: number, worldY: number, hitRadius = 34): boolean {
    const gate = this.map.findSluiceNearPixel(worldX, worldY, Math.max(34, hitRadius));
    if (!gate) return false;
    this.map.toggleSluiceGate(gate.id);
    this.audio.playInterventionTone('sluice');
    const waterPct = Math.round(this.map.waterRatio * 100);
    const stateStr = gate.isOpen ? '開放' : '閉鎖';
    this.logDiaryInternal(
      `${gate.name}を${stateStr}した。水路の水位が変化し、箱庭の水面積は現在およそ${waterPct}%になっている。`,
      { dedupeKey: `sluice_${gate.id}_${stateStr}`, cooldownSec: 2 }
    );
    return true;
  }

  public playerDropCrystal(worldX: number, worldY: number): boolean {
    let tx = worldX;
    let ty = worldY;
    if (!this.map.isWalkableFor(tx, ty, 'amphibious')) {
      const near = this.map.findNearestTile(tx, ty, (k) => k !== 'pillar' && k !== 'sluice_closed', 3);
      if (!near) return false;
      tx = near.x;
      ty = near.y;
    }
    this.spawnObjectInternal({
      kind: 'player_crystal',
      x: tx,
      y: ty,
      energy: 140,
      stage: 3,
      ttl: 150,
      playerPlaced: true,
    });
    this.effects.push({
      x: tx,
      y: ty,
      kind: 'pulse_gold',
      age: 0,
      maxAge: 1.0,
      radius: 38,
      color: 'rgba(255, 214, 92, 0.75)',
    });
    this.audio.playInterventionTone('crystal');
    this.logDiaryInternal(
      '箱庭に温かな光のエネルギー結晶をそっと落とした。周囲のロボットたちが興味深そうに顔を向けている。',
      { dedupeKey: 'drop_crystal', cooldownSec: 5 }
    );
    return true;
  }

  public playerPlaceAncientPart(worldX: number, worldY: number): boolean {
    let tx = worldX;
    let ty = worldY;
    if (!this.map.isWalkableFor(tx, ty, 'land')) {
      const near = this.map.findNearestTile(
        tx,
        ty,
        (k) => k === 'stone' || k === 'plaza' || k === 'moss' || k === 'dry_canal' || k === 'bridge_h' || k === 'bridge_v',
        3
      );
      if (!near) return false;
      tx = near.x;
      ty = near.y;
    }
    const kind = this.rng() < 0.5 ? 'ancient_part_gear' : 'ancient_part_stone';
    this.spawnObjectInternal({
      kind,
      x: tx,
      y: ty,
      energy: 40,
      stage: 1,
      ttl: 240,
      playerPlaced: true,
    });
    this.effects.push({
      x: tx,
      y: ty,
      kind: 'spark',
      age: 0,
      maxAge: 0.65,
      radius: 16,
      color: 'rgba(235, 200, 130, 0.7)',
    });
    this.audio.playInterventionTone('part');
    this.logDiaryInternal(
      kind === 'ancient_part_gear'
        ? '石畳の上に古びた真鍮の歯車パーツを置いた。整備機や建築機が見つけたら喜びそうだ。'
        : '石畳の上に整えられた古代の石材を置いた。石塔づくりの良い足がかりになるだろう。',
      { dedupeKey: 'place_part', cooldownSec: 5 }
    );
    return true;
  }

  public findFacilityAtPixel(worldX: number, worldY: number, hitRadius = 22): FacilityInstance | null {
    let best: FacilityInstance | null = null;
    let bestD = Math.max(22, hitRadius);
    for (const f of this.facilities) {
      const d = Math.hypot(f.x - worldX, f.y - 6 - worldY);
      if (d <= bestD) {
        best = f;
        bestD = d;
      }
    }
    return best;
  }

  public playerRemoveFacility(id: string): boolean {
    const idx = this.facilities.findIndex((f) => f.id === id);
    if (idx < 0) return false;
    const removed = this.facilities[idx];
    const def = FACILITY_MAP.get(removed.kind);
    this.facilities.splice(idx, 1);
    if (this.selectedFacilityId === id) {
      this.selectedFacilityId = null;
    }
    this.audio.playInterventionTone('part');
    if (def) {
      this.logDiaryInternal(
        `箱庭の景観を整えるため、設置していた『${def.name}』を静かに撤去した。`,
        { dedupeKey: `rm_fac_${def.kind}`, cooldownSec: 3 }
      );
    }
    this.saveNow();
    return true;
  }

  public playerPlaceFacility(
    kind: FacilityKind,
    worldX: number,
    worldY: number
  ): { ok: boolean; reason?: string; facility?: FacilityInstance } {
    const def = FACILITY_MAP.get(kind);
    if (!def) return { ok: false, reason: '不明な施設です' };

    // Dynamic facility caps expanded by Encyclopedia Research Rank!
    const maxTotal = this.maxTotalFacilities;
    const maxPerKind = this.maxPerFacilityKind;
    if (this.facilities.length >= maxTotal) {
      return { ok: false, reason: `施設は最大${maxTotal}基まで設置できます（既存施設をタップで撤去・図鑑ランクで上限拡張）` };
    }
    const sameKindCount = this.facilities.filter((f) => f.kind === kind).length;
    if (sameKindCount >= maxPerKind) {
      return { ok: false, reason: `${def.name}は最大${maxPerKind}基まで設置できます` };
    }

    // Snap cleanly to nearest dry buildable tile center (avoiding water, bridges, core, pillars, sluices)
    const isBuildableTile = (k: ReturnType<SanctuaryMap['getTile']>) =>
      k === 'stone' || k === 'plaza' || k === 'moss';

    let tx = Math.floor(worldX / TILE_SIZE);
    let ty = Math.floor(worldY / TILE_SIZE);
    let px = (tx + 0.5) * TILE_SIZE;
    let py = (ty + 0.5) * TILE_SIZE;

    if (!isBuildableTile(this.map.getTile(tx, ty))) {
      const near = this.map.findNearestTile(worldX, worldY, isBuildableTile, 3);
      if (!near) {
        return { ok: false, reason: '水路や橋の上には設置できません。石畳や苔の上を選んでください' };
      }
      px = near.x;
      py = near.y;
    }

    // Prevent placing right on top of the Central Ancient Core or overlapping another facility
    if (Math.hypot(px - CORE_X, py - CORE_Y) < 34) {
      return { ok: false, reason: '中央の古代コアの真上には設置できません' };
    }
    if (this.facilities.some((f) => Math.hypot(f.x - px, f.y - py) < 34)) {
      return { ok: false, reason: '他の施設に近すぎます。少し離して設置してください' };
    }

    const fac: FacilityInstance = {
      id: `fac_${Date.now()}_${this.facSeq++}`,
      kind,
      x: px,
      y: py,
      activeTimer: 2.2,
      pulseTimer: 2.0,
      charge: 50,
      interactions: 0,
      lastSynergyLabel: '稼働準備完了',
      builtDay: this.day,
    };
    this.facilities.push(fac);

    this.effects.push({
      x: px,
      y: py - 4,
      kind: 'pulse_cyan',
      age: 0,
      maxAge: 1.0,
      radius: 32,
      color: 'rgba(155, 232, 248, 0.78)',
    });
    this.audio.playInterventionTone('sluice');
    this.logDiaryInternal(
      `遺跡の一角に新しい施設『${def.name}』を据え付けた。${def.roleSummary}。`,
      { dedupeKey: `build_fac_${kind}`, cooldownSec: 3 }
    );
    this.saveNow();
    return { ok: true, facility: fac };
  }

  public findRobotAtPixel(worldX: number, worldY: number, minHitRadius = 16): RobotInstance | null {
    let best: RobotInstance | null = null;
    let bestDist = Math.max(28, minHitRadius + 8);
    for (const bot of this.robots) {
      const sp = SPECIES_MAP.get(bot.speciesId);
      const centerY = bot.y - (sp ? sp.frameHeight * 0.38 : 8) - bot.hopZ;
      const hitR = Math.max(minHitRadius, sp ? sp.frameWidth * 0.56 : 16);
      const d = Math.hypot(bot.x - worldX, centerY - worldY);
      if (d <= hitR && d < bestDist) {
        best = bot;
        bestDist = d;
      }
    }
    return best;
  }

  private logDiaryInternal(
    text: string,
    options?: { isLegendary?: boolean; speciesId?: string; dedupeKey?: string; cooldownSec?: number }
  ): void {
    const entry = this.diary.record(this.day, this.timePhase, text, options);
    if (entry) {
      this.onDiaryUpdated?.();
    }
  }

  public triggerScreenShake(intensity: number, duration = 0.42): void {
    if (!this.screenShake || intensity >= this.screenShake.intensity) {
      this.screenShake = { intensity, duration, elapsed: 0 };
    }
  }

  public triggerScreenFlash(color: string, maxAlpha = 0.34, duration = 0.4): void {
    this.screenFlash = { color, maxAlpha, duration, elapsed: 0 };
  }

  public showWeatherBanner(weather: WeatherEvent = this.weather): void {
    const meta = WEATHER_EVENT_META[weather];
    this.activeEventBanner = {
      id: this.eventBannerSeq++,
      kind: weather,
      tag: meta.tag,
      title: WEATHER_LABELS[weather],
      subtitle: meta.subtitle,
      accent: meta.accent,
      elapsed: 0,
      duration: 5.8,
    };
    this.onEventBannerUpdated?.();
  }

  public triggerWeatherEvent(
    weather: WeatherEvent,
    durationSec?: number,
    customDiaryNote?: string
  ): void {
    this.weather = weather;
    this.weatherTimer = durationSec ?? 26 + this.rng() * 12;
    this.eventBeatTimer = 3.6 + this.rng() * 1.8;
    this.map.setHighWaterOverride(this.weather === 'high_water');
    if (weather !== 'clear') {
      this.showWeatherBanner(weather);
      this.audio.playEventCue(weather);
      this.applyWeatherOnsetEffects();
      const note = customDiaryNote ?? `${WEATHER_LABELS[weather]}が発生した。${WEATHER_EVENT_META[weather].subtitle}。`;
      this.logDiaryInternal(note, { dedupeKey: `weather_${weather}`, cooldownSec: 4 });
    }
  }

  private pickVisibleCourtyardLandPoint(): { x: number; y: number } {
    for (let i = 0; i < 20; i++) {
      const rx = CORE_X - 165 + this.rng() * 330;
      const ry = CORE_Y - 135 + this.rng() * 270;
      const k = this.map.getTileAtPixel(rx, ry);
      if (k === 'stone' || k === 'plaza' || k === 'moss') {
        if (Math.hypot(rx - CORE_X, ry - CORE_Y) > 36) {
          return { x: rx, y: ry };
        }
      }
    }
    return this.findSpawnPointForHabitat('land');
  }

  private spawnLightningStrike(delay = 0): void {
    const pt = this.pickVisibleCourtyardLandPoint();
    this.eventActors.push({
      id: `eva_${this.eventActorSeq++}`,
      kind: 'lightning_bolt',
      x: pt.x,
      y: pt.y,
      age: -delay,
      maxAge: 0.72,
      seed: this.rng() * 1000,
      color: '#b8f3ff',
      impacted: false,
    });
  }

  private spawnFallingPart(
    payloadKind?: 'ancient_part_gear' | 'ancient_part_stone',
    delay = 0
  ): void {
    const pt = this.pickVisibleCourtyardLandPoint();
    const kind = payloadKind ?? (this.rng() < 0.5 ? 'ancient_part_gear' : 'ancient_part_stone');
    this.eventActors.push({
      id: `eva_${this.eventActorSeq++}`,
      kind: 'falling_part',
      x: pt.x,
      y: pt.y,
      age: -delay,
      maxAge: 1.05,
      seed: this.rng() * 1000,
      color: '#f2b85c',
      payloadKind: kind,
      impacted: false,
    });
  }

  private spawnCrystalEruption(delay = 0): void {
    const pt = this.pickVisibleCourtyardLandPoint();
    this.eventActors.push({
      id: `eva_${this.eventActorSeq++}`,
      kind: 'crystal_eruption',
      x: pt.x,
      y: pt.y,
      age: -delay,
      maxAge: 1.35,
      seed: this.rng() * 1000,
      color: '#8cf4ff',
      payloadKind: 'energy_crystal',
      impacted: false,
    });
  }

  private spawnCoreResonancePulse(isOnset = false): void {
    this.eventActors.push({
      id: `eva_${this.eventActorSeq++}`,
      kind: 'core_beam',
      x: CORE_X,
      y: CORE_Y,
      age: 0,
      maxAge: isOnset ? 2.2 : 1.45,
      seed: this.rng() * 1000,
      color: '#7be8ff',
      scale: isOnset ? 1.2 : 0.85,
    });
    this.triggerScreenShake(isOnset ? 3.2 : 1.5, isOnset ? 0.48 : 0.28);
    this.triggerScreenFlash('rgba(140, 236, 255, 1)', isOnset ? 0.24 : 0.11, 0.45);
    this.effects.push(
      {
        x: CORE_X,
        y: CORE_Y,
        kind: 'pulse_cyan',
        age: 0,
        maxAge: 1.5,
        radius: 135,
        color: 'rgba(140, 236, 255, 0.85)',
      },
      {
        x: CORE_X,
        y: CORE_Y,
        kind: 'star_ring',
        age: 0,
        maxAge: 2.1,
        radius: 225,
        color: 'rgba(180, 245, 255, 0.65)',
      }
    );
  }

  private spawnSluiceSurges(isOnset = false): void {
    for (const gate of this.map.sluiceGates) {
      const gx = (gate.tx + 0.5) * TILE_SIZE;
      const gy = (gate.ty + 0.5) * TILE_SIZE;
      this.eventActors.push({
        id: `eva_${this.eventActorSeq++}`,
        kind: 'sluice_surge',
        x: gx,
        y: gy,
        age: 0,
        maxAge: 1.45,
        seed: this.rng() * 1000,
        color: '#6ec4e8',
      });
      this.effects.push({
        x: gx,
        y: gy,
        kind: 'ripple',
        age: 0,
        maxAge: 1.4,
        radius: 54,
        color: 'rgba(128, 218, 244, 0.82)',
      });
    }
    if (isOnset) {
      this.triggerScreenShake(2.4, 0.42);
      this.triggerScreenFlash('rgba(100, 198, 235, 1)', 0.18, 0.45);
    }
  }

  private spawnMeteorSplash(delay = 0): void {
    const pt = this.pickVisibleCourtyardLandPoint();
    this.eventActors.push({
      id: `eva_${this.eventActorSeq++}`,
      kind: 'meteor_splash',
      x: pt.x,
      y: pt.y,
      age: -delay,
      maxAge: 1.1,
      seed: this.rng() * 1000,
      color: '#ffe484',
      impacted: false,
    });
  }

  private spawnHerbBloom(delay = 0): void {
    const pt = this.pickVisibleCourtyardLandPoint();
    this.eventActors.push({
      id: `eva_${this.eventActorSeq++}`,
      kind: 'herb_bloom',
      x: pt.x,
      y: pt.y,
      age: -delay,
      maxAge: 1.2,
      seed: this.rng() * 1000,
      color: '#ffb4c4',
      payloadKind: 'glow_herb',
      impacted: false,
    });
  }

  private spawnSolarFlare(): void {
    const px = CORE_X + (this.rng() - 0.5) * 140;
    const py = CORE_Y + (this.rng() - 0.5) * 110;
    const tile = this.map.getTileAtPixel(px, py);
    const pt =
      tile === 'stone' || tile === 'plaza' || tile === 'moss'
        ? { x: px, y: py }
        : this.pickVisibleCourtyardLandPoint();
    this.eventActors.push({
      id: `eva_${this.eventActorSeq++}`,
      kind: 'solar_flare',
      x: pt.x,
      y: pt.y,
      age: 0,
      maxAge: 1.4,
      seed: this.rng() * 1000,
      color: '#ffd86b',
      payloadKind: 'energy_crystal',
      impacted: false,
    });
  }

  private spawnLegendaryArrivalChoreography(sp: SpeciesDefinition, x: number, y: number): void {
    this.eventActors.push({
      id: `eva_${this.eventActorSeq++}`,
      kind: 'core_beam',
      x,
      y,
      age: 0,
      maxAge: 2.8,
      seed: this.rng() * 1000,
      color: '#ffd166',
      scale: 1.35,
    });
    this.effects.push(
      {
        x,
        y,
        kind: 'star_ring',
        age: 0,
        maxAge: 2.0,
        radius: 96,
        color: 'rgba(255, 224, 128, 0.92)',
      },
      {
        x,
        y,
        kind: 'pulse_gold',
        age: 0,
        maxAge: 1.4,
        radius: 56,
        color: 'rgba(255, 240, 185, 0.9)',
      }
    );
    this.triggerScreenShake(2.6, 0.46);
    this.triggerScreenFlash('rgba(255, 228, 138, 1)', 0.28, 0.55);
    this.activeEventBanner = {
      id: this.eventBannerSeq++,
      kind: 'legendary',
      tag: '希少個体 降臨',
      title: `${sp.name} が姿を現した！`,
      subtitle: '箱庭の気象と環境が共鳴し、極めて稀な機械生命体が舞い降りた',
      accent: '#ffd166',
      elapsed: 0,
      duration: 6.5,
    };
    this.onEventBannerUpdated?.();
  }

  private updateEventChoreography(realDt: number): void {
    if (this.inviteCooldown > 0) {
      this.inviteCooldown = Math.max(0, this.inviteCooldown - realDt);
    }
    if (this.screenShake) {
      this.screenShake.elapsed += realDt;
      if (this.screenShake.elapsed >= this.screenShake.duration) {
        this.screenShake = null;
      }
    }
    if (this.screenFlash) {
      this.screenFlash.elapsed += realDt;
      if (this.screenFlash.elapsed >= this.screenFlash.duration) {
        this.screenFlash = null;
      }
    }
    if (this.activeEventBanner) {
      this.activeEventBanner.elapsed += realDt;
      if (this.activeEventBanner.elapsed >= this.activeEventBanner.duration) {
        this.activeEventBanner = null;
        this.onEventBannerUpdated?.();
      }
    }

    // Advance event visual actors in human-readable real time (mild speed-up at 5x)
    const actorDt = this.speedMultiplier === 0 ? 0 : realDt * (this.speedMultiplier >= 5 ? 1.45 : 1.0);
    if (actorDt <= 0) return;

    for (let i = this.eventActors.length - 1; i >= 0; i--) {
      const a = this.eventActors[i];
      a.age += actorDt;
      if (a.age < 0) continue;

      const prog = a.age / Math.max(0.01, a.maxAge);

      if (a.kind === 'lightning_bolt' && !a.impacted && prog >= 0.02) {
        a.impacted = true;
        this.triggerScreenShake(4.2, 0.36);
        this.triggerScreenFlash('rgba(195, 240, 255, 1)', 0.38, 0.26);
        this.audio.playThunderCrack();
        this.effects.push(
          {
            x: a.x,
            y: a.y,
            kind: 'pulse_cyan',
            age: 0,
            maxAge: 0.9,
            radius: 46,
            color: 'rgba(175, 242, 255, 0.92)',
          },
          {
            x: a.x,
            y: a.y,
            kind: 'spark',
            age: 0,
            maxAge: 0.55,
            radius: 26,
            color: 'rgba(255, 244, 180, 0.95)',
          }
        );
        for (const bot of this.robots) {
          if (Math.hypot(bot.x - a.x, bot.y - a.y) < 110) {
            bot.emote = 'spark';
            bot.emoteTimer = 1.5;
            bot.energy = Math.min(100, bot.energy + 6);
          }
        }
      } else if (a.kind === 'falling_part' && !a.impacted && prog >= 0.68) {
        a.impacted = true;
        this.triggerScreenShake(2.1, 0.22);
        this.audio.playPartImpact();
        this.spawnObjectInternal({
          kind: a.payloadKind ?? 'ancient_part_gear',
          x: a.x,
          y: a.y,
          energy: 35,
          stage: 1,
          ttl: 200,
        });
        this.effects.push(
          {
            x: a.x,
            y: a.y,
            kind: 'pulse_gold',
            age: 0,
            maxAge: 0.75,
            radius: 30,
            color: 'rgba(245, 200, 118, 0.88)',
          },
          {
            x: a.x,
            y: a.y,
            kind: 'ripple',
            age: 0,
            maxAge: 0.65,
            radius: 22,
            color: 'rgba(215, 224, 232, 0.75)',
          }
        );
      } else if (a.kind === 'crystal_eruption' && !a.impacted && prog >= 0.52) {
        a.impacted = true;
        this.triggerScreenShake(2.4, 0.28);
        this.audio.playCrystalErupt();
        this.spawnObjectInternal({
          kind: 'energy_crystal',
          x: a.x,
          y: a.y,
          energy: 110,
          stage: 2,
          ttl: 210,
        });
        this.effects.push({
          x: a.x,
          y: a.y,
          kind: 'pulse_cyan',
          age: 0,
          maxAge: 1.0,
          radius: 42,
          color: 'rgba(155, 246, 255, 0.9)',
        });
      } else if (a.kind === 'herb_bloom' && !a.impacted && prog >= 0.58) {
        a.impacted = true;
        this.spawnObjectInternal({
          kind: 'glow_herb',
          x: a.x,
          y: a.y,
          energy: 50,
          stage: 1,
          ttl: 160,
        });
        this.effects.push({
          x: a.x,
          y: a.y,
          kind: 'pulse_gold',
          age: 0,
          maxAge: 0.9,
          radius: 30,
          color: 'rgba(255, 196, 208, 0.85)',
        });
      } else if (a.kind === 'solar_flare' && !a.impacted && prog >= 0.55) {
        a.impacted = true;
        this.spawnObjectInternal({
          kind: 'energy_crystal',
          x: a.x,
          y: a.y,
          energy: 120,
          stage: 3,
          ttl: 200,
        });
        this.effects.push({
          x: a.x,
          y: a.y,
          kind: 'star_ring',
          age: 0,
          maxAge: 1.1,
          radius: 48,
          color: 'rgba(255, 224, 120, 0.92)',
        });
      } else if (a.kind === 'meteor_splash' && !a.impacted && prog >= 0.54) {
        a.impacted = true;
        this.triggerScreenShake(1.4, 0.18);
        this.effects.push({
          x: a.x,
          y: a.y,
          kind: 'star_ring',
          age: 0,
          maxAge: 1.0,
          radius: 38,
          color: 'rgba(255, 236, 150, 0.88)',
        });
      }

      if (a.age >= a.maxAge) {
        this.eventActors.splice(i, 1);
      }
    }
  }

  public step(realDt: number): void {
    const clampedRealDt = Math.min(realDt, 0.08);
    this.audio.updateAmbience(this.weather, this.map.waterRatio, this.speedMultiplier === 0);
    this.updateEventChoreography(clampedRealDt);
    if (this.speedMultiplier === 0) return;

    // Sub-step when running at 2x or 5x so movement & collision never tunnel across walls/canals
    const totalSimDt = clampedRealDt * this.speedMultiplier;
    const steps = this.speedMultiplier >= 5 ? 3 : this.speedMultiplier >= 2 ? 2 : 1;
    const subDt = totalSimDt / steps;

    for (let s = 0; s < steps; s++) {
      this.stepSub(subDt);
    }

    this.autoSaveTimer -= clampedRealDt;
    if (this.autoSaveTimer <= 0) {
      this.autoSaveTimer = 8.0;
      this.saveNow();
    }
  }

  private applyWeatherOnsetEffects(): void {
    if (this.weather === 'rain') {
      if (this.map.mossRatio < 0.30) this.map.growRandomMoss(this.rng, 2);
      this.triggerScreenFlash('rgba(130, 190, 225, 1)', 0.16, 0.5);
    } else if (this.weather === 'fog') {
      this.triggerScreenFlash('rgba(204, 222, 234, 1)', 0.2, 0.7);
    } else if (this.weather === 'magnetic_storm') {
      this.spawnLightningStrike(0);
      this.spawnLightningStrike(0.42);
    } else if (this.weather === 'part_fall') {
      this.triggerScreenFlash('rgba(245, 200, 120, 1)', 0.14, 0.35);
      this.spawnFallingPart('ancient_part_gear', 0.0);
      this.spawnFallingPart('ancient_part_stone', 0.28);
      this.spawnFallingPart('ancient_part_gear', 0.56);
    } else if (this.weather === 'crystal_bloom') {
      this.triggerScreenShake(2.8, 0.45);
      this.triggerScreenFlash('rgba(155, 245, 255, 1)', 0.22, 0.45);
      this.spawnCrystalEruption(0.0);
      this.spawnCrystalEruption(0.3);
      this.spawnCrystalEruption(0.6);
    } else if (this.weather === 'pollen_wind') {
      if (this.map.mossRatio < 0.30) this.map.growRandomMoss(this.rng, 2);
      this.triggerScreenFlash('rgba(255, 212, 198, 1)', 0.16, 0.55);
      this.spawnHerbBloom(0.1);
      this.spawnHerbBloom(0.45);
    } else if (this.weather === 'solar_halo') {
      this.triggerScreenFlash('rgba(255, 226, 130, 1)', 0.24, 0.65);
      this.spawnSolarFlare();
    } else if (this.weather === 'ancient_resonance') {
      this.spawnCoreResonancePulse(true);
    } else if (this.weather === 'high_water') {
      this.spawnSluiceSurges(true);
    } else if (this.weather === 'meteor_shower') {
      this.triggerScreenFlash('rgba(255, 238, 175, 1)', 0.18, 0.5);
      this.spawnMeteorSplash(0.12);
      this.spawnMeteorSplash(0.55);
    } else if (this.weather === 'aurora_night') {
      this.triggerScreenFlash('rgba(120, 238, 205, 1)', 0.2, 0.7);
      this.effects.push({
        x: CORE_X,
        y: CORE_Y - 44,
        kind: 'star_ring',
        age: 0,
        maxAge: 1.8,
        radius: 130,
        color: 'rgba(130, 242, 210, 0.68)',
      });
    }
  }

  private stepSub(dt: number): void {
    this.diary.tickCooldowns(dt);
    if (this.coreInvokeCooldown > 0) {
      this.coreInvokeCooldown = Math.max(0, this.coreInvokeCooldown - dt);
    }

    // 1. Advance Day & Time-of-Day clock
    this.dayProgress += dt / DAY_DURATION_SEC;
    if (this.dayProgress >= 1.0) {
      this.dayProgress -= 1.0;
      this.day += 1;
      this.recordPopulationSnapshot();
    }
    this.timePhase = getTimePhase(this.dayProgress);

    // 2. Advance Weather & Phenomenon lifecycle
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      if (this.weather !== 'clear') {
        this.weather = 'clear';
        this.weatherTimer = 22 + this.rng() * 14;
        this.map.setHighWaterOverride(false);
      } else {
        const next = rollNextWeather(this.timePhase, this.rng);
        this.triggerWeatherEvent(next.weather, next.durationSec, next.diaryNote);
      }
    }

    // 2b. Ongoing dramatic beats during active phenomena so every event feels alive!
    if (this.weather !== 'clear') {
      this.eventBeatTimer -= dt;
      if (this.eventBeatTimer <= 0) {
        if (this.weather === 'magnetic_storm') {
          this.eventBeatTimer = 3.2 + this.rng() * 2.4;
          this.spawnLightningStrike(0);
        } else if (this.weather === 'ancient_resonance') {
          this.eventBeatTimer = 4.2 + this.rng() * 1.6;
          this.spawnCoreResonancePulse(false);
        } else if (this.weather === 'part_fall') {
          this.eventBeatTimer = 5.4 + this.rng() * 2.2;
          this.spawnFallingPart(undefined, 0);
        } else if (this.weather === 'crystal_bloom') {
          this.eventBeatTimer = 6.2 + this.rng() * 2.5;
          this.spawnCrystalEruption(0);
        } else if (this.weather === 'high_water') {
          this.eventBeatTimer = 4.4 + this.rng() * 2.0;
          this.spawnSluiceSurges(false);
        } else if (this.weather === 'meteor_shower') {
          this.eventBeatTimer = 3.2 + this.rng() * 2.0;
          this.spawnMeteorSplash(0);
        } else {
          this.eventBeatTimer = 5.5;
        }
      }
    }

    // Gather active pontoon ferry positions once per sub-step for BFS bridge pathfinding
    const activePontoons: Array<{ x: number; y: number }> = [];
    for (const b of this.robots) {
      if (b.speciesId === 'm10_bridge_pontoon' && b.memory.ferrying === true) {
        activePontoons.push({ x: b.x, y: b.y });
      }
    }

    // 3. Build shared SimulationContext
    const ctx: SimulationContext = {
      dt,
      day: this.day,
      dayProgress: this.dayProgress,
      timePhase: this.timePhase,
      weather: this.weather,
      waterRatio: this.map.waterRatio,
      mossRatio: this.map.mossRatio,
      worldWidth: WORLD_WIDTH,
      worldHeight: WORLD_HEIGHT,
      robots: this.robots,
      objects: this.objects,
      facilities: this.facilities,
      eggs: this.eggs,
      isWalkableFor: (x, y, hab) => this.map.isWalkableFor(x, y, hab),
      findPathStep: (fx, fy, tx, ty, hab) => this.map.findPathStep(fx, fy, tx, ty, hab, activePontoons),
      getTileAtPixel: (x, y) => this.map.getTileAtPixel(x, y),
      setMossAtPixel: (x, y) => this.map.setMossAtPixel(x, y),
      trimMossAtPixel: (x, y) => this.map.trimMossAtPixel(x, y),
      findNearestTile: (x, y, pred, maxR) => this.map.findNearestTile(x, y, pred, maxR),
      findNearestObject: (x, y, pred, maxDist = 280) => {
        let best: WorldObject | null = null;
        let bestD = maxDist;
        for (const o of this.objects) {
          if (!pred(o)) continue;
          const d = Math.hypot(o.x - x, o.y - y);
          if (d < bestD) {
            best = o;
            bestD = d;
          }
        }
        return best;
      },
      findNearestFacility: (x, y, pred, maxDist = 300) => {
        let best: FacilityInstance | null = null;
        let bestD = maxDist;
        for (const f of this.facilities) {
          if (!pred(f)) continue;
          const d = Math.hypot(f.x - x, f.y - y);
          if (d < bestD) {
            best = f;
            bestD = d;
          }
        }
        return best;
      },
      findNearestRobot: (selfId, x, y, pred, maxDist = 230) => {
        let best: RobotInstance | null = null;
        let bestD = maxDist;
        for (const r of this.robots) {
          if (r.id === selfId || !pred(r)) continue;
          const d = Math.hypot(r.x - x, r.y - y);
          if (d < bestD) {
            best = r;
            bestD = d;
          }
        }
        return best;
      },
      spawnObject: (partial) => this.spawnObjectInternal(partial),
      removeObject: (id) => {
        const idx = this.objects.findIndex((o) => o.id === id);
        if (idx >= 0) this.objects.splice(idx, 1);
      },
      spawnRobot: (speciesId, x, y) => this.spawnRobotAt(speciesId, x, y),
      spawnEgg: (speciesId, x, y, originText) => this.spawnEgg(speciesId, x, y, originText),
      emitEffect: (fx) => {
        if (this.effects.length < 110) {
          this.effects.push({ ...fx, age: 0 });
        }
      },
      logDiary: (text, opts) => this.logDiaryInternal(text, opts),
      playGreetingSound: () => this.audio.playGreetingBeep(),
      rng: this.rng,
    };

    // 4. Update all robots (including mechanical predation food chain)
    const toRemoveIds = new Set<string>();
    const speciesCounts = new Map<string, number>();
    for (const r of this.robots) {
      speciesCounts.set(r.speciesId, (speciesCounts.get(r.speciesId) ?? 0) + 1);
    }

    for (const bot of this.robots) {
      if (toRemoveIds.has(bot.id)) continue;
      const sp = SPECIES_MAP.get(bot.speciesId);
      if (!sp) {
        toRemoveIds.add(bot.id);
        continue;
      }

      bot.ageDays += dt / DAY_DURATION_SEC;
      if (bot.emoteTimer > 0) {
        bot.emoteTimer -= dt;
        if (bot.emoteTimer <= 0) bot.emote = 'none';
      }
      if (bot.greetCooldown > 0) {
        bot.greetCooldown -= dt;
      }
      if (typeof bot.memory.rideCooldown === 'number' && bot.memory.rideCooldown > 0) {
        bot.memory.rideCooldown -= dt;
      }
      if (typeof bot.memory.ignoredTimer === 'number' && bot.memory.ignoredTimer > 0) {
        bot.memory.ignoredTimer -= dt;
      }

      // Magnetic storm synchronous antenna blink
      if (this.weather === 'magnetic_storm' && Math.floor(this.dayProgress * 240) % 5 === 0) {
        bot.emote = 'spark';
        bot.emoteTimer = 0.25;
      }

      // Phenomenon & Legendary stay timer
      if (bot.stayRemaining !== undefined) {
        bot.stayRemaining -= dt;
        if (bot.stayRemaining <= 0) {
          sp.onDepart?.(bot, ctx);
          toRemoveIds.add(bot.id);
          continue;
        }
      }

      // Baseline metabolism + rich weather bonuses + Rank V collection energy blessing
      const baseDrain = sp.tier === 'tiny' ? 0.65 : sp.tier === 'medium' ? 0.55 : sp.tier === 'large' ? 0.28 : 0.1;
      const drainRate = baseDrain * this.getCollectionPerks().energySaveFactor;
      let envBonus = this.timePhase === 'day' ? 0.36 : this.timePhase === 'dawn' ? 0.2 : 0;
      if (this.weather === 'solar_halo') envBonus += 0.95;
      else if (this.weather === 'aurora_night' || this.weather === 'ancient_resonance') envBonus += 0.55;
      else if (this.weather === 'pollen_wind') envBonus += 0.35;

      bot.energy = Math.max(0, Math.min(100, bot.energy - (drainRate - envBonus) * dt));

      const coolFactor = this.weather === 'rain' ? -2.8 : this.timePhase === 'night' ? -0.8 : 0.55;
      bot.heat = Math.max(4, Math.min(100, bot.heat + coolFactor * dt));

      // Ambient Glow Herb & Relic Crystal aura nourishment
      for (const o of this.objects) {
        if (
          o.kind === 'glow_herb' ||
          o.kind.startsWith('relic_') ||
          o.kind === 'player_crystal'
        ) {
          const d = Math.hypot(o.x - bot.x, o.y - bot.y);
          if (d < 52) {
            bot.energy = Math.min(100, bot.energy + dt * (o.kind === 'glow_herb' ? 2.2 : 5.5));
          }
        }
      }

      // Cute passing antenna greeting between two calm robots
      if (
        bot.greetCooldown <= 0 &&
        bot.sleepTimer <= 0 &&
        bot.carrierId === null &&
        typeof bot.memory.huntTargetId !== 'string' &&
        typeof bot.memory.fleeFromId !== 'string' &&
        this.rng() < dt * 0.45
      ) {
        const neighbor = ctx.findNearestRobot(
          bot.id,
          bot.x,
          bot.y,
          (other) => other.greetCooldown <= 0 && other.sleepTimer <= 0 && other.carrierId === null,
          20
        );
        if (neighbor) {
          bot.greetCooldown = 14 + this.rng() * 10;
          neighbor.greetCooldown = 14 + this.rng() * 10;
          bot.emote = 'greet';
          bot.emoteTimer = 1.0;
          neighbor.emote = 'greet';
          neighbor.emoteTimer = 1.0;
          this.audio.playGreetingBeep();
        }
      }

      // Mechanical Predation / Escape check before regular behavior
      const handledByPredation = processPredationForRobot(bot, {
        ctx,
        robots: this.robots,
        facilities: this.facilities,
        trackedRobotId: this.trackedRobotId,
        speciesCounts,
        onCapture: (predator, prey, profile) => {
          if (toRemoveIds.has(prey.id)) return;
          toRemoveIds.add(prey.id);
          speciesCounts.set(prey.speciesId, Math.max(0, (speciesCounts.get(prey.speciesId) ?? 1) - 1));
          this.predationCount += 1;
          ctx.emitEffect(createPredationEffect(prey.x, prey.y - 4));
          this.audio.playPredationCue();
          this.spawnObjectInternal({
            kind: profile.dropKind,
            x: prey.x,
            y: prey.y,
            energy: profile.dropKind === 'energy_crystal' ? 85 : 35,
            stage: profile.dropKind === 'energy_crystal' ? 2 : 1,
            ttl: 180,
          });
          const predSp = SPECIES_MAP.get(predator.speciesId);
          const preySp = SPECIES_MAP.get(prey.speciesId);
          this.logDiaryInternal(
            `【食物連鎖】${predSp?.name ?? predator.uid}（${predator.uid}）が${preySp?.name ?? prey.uid}を${profile.captureVerb}。`,
            { speciesId: predator.speciesId, dedupeKey: `pred_${predator.speciesId}`, cooldownSec: 12 }
          );
        },
        spawnEgg: (speciesId, x, y, originText) => this.spawnEgg(speciesId, x, y, originText),
      });

      // Execute species-specific AI behavior when not actively hunting/fleeing
      if (!handledByPredation) {
        sp.updateBehavior(bot, ctx);
      }

      // Keep coordinates safely clamped within world bounds
      bot.x = Math.max(14, Math.min(WORLD_WIDTH - 14, bot.x));
      bot.y = Math.max(14, Math.min(WORLD_HEIGHT - 14, bot.y));

      // Automatic Stuck-Bot Watchdog: unstick any robot unintentionally stalled against corners/banks
      const intentionallyStill =
        bot.sleepTimer > 0 ||
        bot.carrierId !== null ||
        bot.animFrame === 3 ||
        bot.memory.ferrying === true ||
        (bot.speciesId === 'm04_canal_wheel' && this.map.isWaterKind(this.map.getTileAtPixel(bot.x, bot.y))) ||
        (bot.speciesId === 'm06_prism_basker' && this.timePhase === 'day') ||
        (bot.speciesId === 'g11_labyrinth_sphinx' && (typeof bot.memory.guardTimer === 'number' ? bot.memory.guardTimer : 0) > 0) ||
        (bot.speciesId === 't10_echo_cricket' && (this.timePhase === 'dusk' || this.timePhase === 'night'));

      if (!intentionallyStill) {
        const wTimer = (typeof bot.memory.watchTimer === 'number' ? bot.memory.watchTimer : 2.6) - dt;
        if (wTimer <= 0) {
          const lastX = typeof bot.memory.watchX === 'number' ? bot.memory.watchX : -999;
          const lastY = typeof bot.memory.watchY === 'number' ? bot.memory.watchY : -999;
          if (Math.hypot(bot.x - lastX, bot.y - lastY) < 3.0) {
            bot.targetX = null;
            bot.targetY = null;
            bot.memory.wpTimer = 0;
            bot.memory.unreachable = true;
            // Nudge onto nearest walkable tile center if grazing a blocked border
            if (!this.map.isWalkableFor(bot.x, bot.y, sp.habitat) && sp.habitat !== 'hover') {
              const safe = this.map.findNearestTile(
                bot.x,
                bot.y,
                (k) => (sp.habitat === 'water' ? this.map.isWaterKind(k) : !this.map.isWaterKind(k) && k !== 'pillar' && k !== 'sluice_closed'),
                5
              );
              if (safe) {
                bot.x = safe.x;
                bot.y = safe.y;
              }
            }
          }
          bot.memory.watchX = bot.x;
          bot.memory.watchY = bot.y;
          bot.memory.watchTimer = 2.6;
        } else {
          bot.memory.watchTimer = wTimer;
        }
      }

      // End-of-lifespan dormancy & part recycling (foundational & large tiers)
      if ((bot.ageDays >= bot.maxAgeDays || bot.energy <= 0.1) && bot.stayRemaining === undefined) {
        sp.onDepart?.(bot, ctx);
        if (this.map.isWalkableFor(bot.x, bot.y, 'land')) {
          this.spawnObjectInternal({
            kind: this.rng() < 0.5 ? 'ancient_part_gear' : 'ancient_part_stone',
            x: bot.x,
            y: bot.y,
            energy: 35,
            stage: 1,
            ttl: 200,
          });
        }
        if (sp.tier === 'large' || this.rng() < 0.28) {
          this.logDiaryInternal(
            `長い稼働を終えた${sp.name}（${bot.uid}）が静かに休眠へ入り、次世代のための古代パーツへと還った。`,
            { dedupeKey: 'bot_recycle', cooldownSec: 28 }
          );
        }
        toRemoveIds.add(bot.id);
      }
    }

    if (toRemoveIds.size > 0) {
      this.robots = this.robots.filter((r) => !toRemoveIds.has(r.id));
      if (this.trackedRobotId && toRemoveIds.has(this.trackedRobotId)) {
        this.trackedRobotId = null;
      }
    }

    // 5. Update World Objects (TTL & crystal depletion)
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const o = this.objects[i];
      if (o.ttl > 0) {
        o.ttl -= dt;
        if (o.ttl <= 0) {
          this.objects.splice(i, 1);
          continue;
        }
      }
      if ((o.kind === 'energy_crystal' || o.kind === 'player_crystal') && o.energy <= 0) {
        this.objects.splice(i, 1);
      }
    }

    // 5b. Update Ancient Ruin Facilities & Creature Synergies
    updateFacilities(this.facilities, ctx, this.map.openGateCount);

    // 5c. Update Mechanical Eggs (incubation, nurturing, cracking & hatching)
    updateMechanicalEggs(this.eggs, {
      dt,
      day: this.day,
      robots: this.robots,
      facilities: this.facilities,
      emitEffect: ctx.emitEffect,
      onHatch: (egg) => this.hatchMechanicalEgg(egg),
      rng: this.rng,
    });

    // 6. Update Visual Effects
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.age += dt;
      if (fx.age >= fx.maxAge) {
        this.effects.splice(i, 1);
      }
    }

    // 7. Ecological Equilibrium, Reproduction & Ancient Core Safety Valve
    this.ecologyCheckTimer -= dt;
    if (this.ecologyCheckTimer <= 0) {
      this.ecologyCheckTimer = 2.8;
      this.maintainEcosystemEquilibrium(ctx);
    }

    // 8. Phenomenon & True Legendary Spawning Checks
    this.legendaryCheckTimer -= dt;
    if (this.legendaryCheckTimer <= 0) {
      this.legendaryCheckTimer = 3.2;
      this.checkPhenomenonAndLegendaryVisitors();
    }
  }

  private replenishFoundationalPopulation(): void {
    const tinySpecies = SPECIES_LIST.filter((s) => s.tier === 'tiny');
    const mediumSpecies = SPECIES_LIST.filter((s) => s.tier === 'medium');
    for (let i = 0; i < 6; i++) {
      const sp = tinySpecies[Math.floor(this.rng() * tinySpecies.length)];
      if (sp) this.spawnRobotNearHabitat(sp);
    }
    for (let i = 0; i < 4; i++) {
      const sp = mediumSpecies[Math.floor(this.rng() * mediumSpecies.length)];
      if (sp) this.spawnRobotNearHabitat(sp);
    }
  }

  private pickWeightedSpecies(candidates: SpeciesDefinition[]): SpeciesDefinition | null {
    if (candidates.length === 0) return null;
    const water = this.map.waterRatio;
    const moss = this.map.mossRatio;

    // Collect attracted species from built facilities!
    const facilityAttracted = new Set<string>();
    for (const fac of this.facilities) {
      const def = FACILITY_MAP.get(fac.kind);
      if (def) {
        for (const spId of def.attractedSpecies) {
          facilityAttracted.add(spId);
        }
      }
    }

    const weights = candidates.map((sp) => {
      let w = 1.0;
      if (sp.habitat === 'water') {
        w *= water >= 0.30 ? 2.6 : water <= 0.14 ? 0.35 : 1.15;
      } else if (sp.habitat === 'land') {
        w *= water <= 0.18 ? 1.65 : 1.0;
      }
      if (sp.id.includes('moss') || sp.id.includes('firefly') || sp.id.includes('spore') || sp.id.includes('trimmer')) {
        w *= moss >= 0.14 ? 1.55 : 0.85;
      }
      if (facilityAttracted.has(sp.id)) {
        w *= 1.65;
      }
      // Gently favor species that currently have fewer active individuals so diversity flourishes!
      const activeCount = this.robots.filter((r) => r.speciesId === sp.id).length;
      if (activeCount === 0) w *= 2.4;
      else if (activeCount >= 4) w *= 0.4;
      return w;
    });

    const sum = weights.reduce((a, b) => a + b, 0);
    let roll = this.rng() * sum;
    for (let i = 0; i < candidates.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return candidates[i];
    }
    return candidates[candidates.length - 1];
  }

  private maintainEcosystemEquilibrium(_ctx: SimulationContext): void {
    let tinyCount = 0;
    let mediumCount = 0;
    let largeCount = 0;
    for (const r of this.robots) {
      const sp = SPECIES_MAP.get(r.speciesId);
      if (!sp) continue;
      if (sp.tier === 'tiny') tinyCount++;
      else if (sp.tier === 'medium') mediumCount++;
      else if (sp.tier === 'large') largeCount++;
    }

    // Safety valve: replenish natural energy crystals around Ancient Core if scarce
    const crystalCount = this.objects.filter(
      (o) => o.kind === 'energy_crystal' || o.kind === 'player_crystal'
    ).length;
    if (crystalCount < 6) {
      const pt = this.findSpawnPointForHabitat('land');
      this.spawnObjectInternal({
        kind: 'energy_crystal',
        x: pt.x,
        y: pt.y,
        energy: 90,
        stage: 2,
        ttl: -1,
      });
    }

    // Safety valve: Ancient Core emergency spore release if foundational bots dip too low (< 18)
    if (tinyCount + mediumCount < 18) {
      this.replenishFoundationalPopulation();
      this.effects.push({
        x: CORE_X,
        y: CORE_Y,
        kind: 'pulse_cyan',
        age: 0,
        maxAge: 1.2,
        radius: 46,
        color: 'rgba(150, 226, 240, 0.7)',
      });
      this.logDiaryInternal(
        '中央の古代コアが淡く脈動し、静かになりかけた箱庭へ新たな基礎ロボットの幼体たちを送り出した。',
        { dedupeKey: 'core_safety_valve', cooldownSec: 30 }
      );
      return;
    }

    const playerBoost = this.objects.some((o) => o.kind === 'player_crystal') ? 1.8 : 1.0;

    // Natural reproduction via Mechanical Eggs up to expanded world equilibrium (~32 tiny, ~20 medium, ~6 large)
    if (tinyCount + this.eggs.filter((e) => e.kind === 'egg_tiny' || e.kind === 'egg_water').length < 32 && this.rng() < 0.46 * playerBoost) {
      const sp = this.pickWeightedSpecies(SPECIES_LIST.filter((s) => s.tier === 'tiny'));
      if (sp) {
        const pt = this.findSpawnPointForHabitat(sp.habitat);
        this.spawnEgg(sp.id, pt.x, pt.y);
      }
    }

    if (mediumCount + this.eggs.filter((e) => e.kind === 'egg_medium').length < 20 && this.rng() < 0.36 * playerBoost) {
      const sp = this.pickWeightedSpecies(SPECIES_LIST.filter((s) => s.tier === 'medium'));
      if (sp) {
        const pt = this.findSpawnPointForHabitat(sp.habitat);
        this.spawnEgg(sp.id, pt.x, pt.y);
      }
    }

    // Large Sovereigns emerge via Ancient Monolith Eggs (古代の巨核) when ecosystem thrives!
    const targetLargeMax = crystalCount >= 6 && tinyCount + mediumCount >= 32 ? 6 : 5;
    const largeEggs = this.eggs.filter((e) => e.kind === 'egg_large').length;
    if (largeCount + largeEggs < targetLargeMax && tinyCount + mediumCount >= 22 && this.rng() < 0.25 * playerBoost) {
      const sp = this.pickWeightedSpecies(SPECIES_LIST.filter((s) => s.tier === 'large'));
      if (sp) {
        const pt = this.findSpawnPointForHabitat(sp.habitat);
        const egg = this.spawnEgg(sp.id, pt.x, pt.y);
        if (egg) {
          this.logDiaryInternal(
            `生態系が豊かに安定した気配に応えて、遺跡の一角に巨大な『古代の巨核』が静かに姿を現した。`,
            { dedupeKey: `spawn_large_egg_${sp.id}`, cooldownSec: 45 }
          );
        }
      }
    }
  }

  private checkPhenomenonAndLegendaryVisitors(): void {
    const perks = this.getCollectionPerks();
    const hasObservatory = this.facilities.some((f) => f.kind === 'star_observatory');
    const hasBelfry = this.facilities.some((f) => f.kind === 'chime_belfry');
    const hasNursery = this.facilities.some((f) => f.kind === 'moss_nursery');

    // 1. Phenomenon Visitors (linked to active weather OR pre-dawn)
    const phenomCandidates = SPECIES_LIST.filter((sp) => {
      if (sp.tier !== 'phenomenon') return false;
      const alreadyHere = this.robots.some((r) => r.speciesId === sp.id);
      if (alreadyHere) return false;
      if (sp.id === 'p04_dawn_dewcatcher') {
        return this.timePhase === 'dawn';
      }
      return Boolean(sp.preferredWeather && sp.preferredWeather.includes(this.weather));
    });

    const phenomChance = Math.min(0.95, (hasObservatory ? 0.72 : 0.58) + perks.phenomBonus);
    for (const sp of phenomCandidates) {
      if (this.rng() < phenomChance) {
        const bot = this.spawnRobotNearHabitat(sp);
        if (bot) {
          const reason = sp.id === 'p04_dawn_dewcatcher' ? '朝明けの薄明かり' : WEATHER_LABELS[this.weather];
          this.logDiaryInternal(
            `${reason}に誘われるように、珍しい『${sp.name}』が箱庭へふわりと姿を現した。`,
            { dedupeKey: `phenom_${sp.id}`, cooldownSec: 40 }
          );
        }
      }
    }

    // 2. True Legendary Species (Compound player environment + phenomenon + facility + rank synergy boost)
    // Legendary #1: l01_astral_observer -> Max Water (all 3 sluice gates open) + Meteor Shower Night
    if (
      SPECIES_MAP.has('l01_astral_observer') &&
      !this.robots.some((r) => r.speciesId === 'l01_astral_observer') &&
      this.map.openGateCount === 3 &&
      this.weather === 'meteor_shower' &&
      this.timePhase === 'night' &&
      this.rng() < Math.min(0.95, (hasObservatory ? 0.58 : 0.38) + perks.legendaryBonus)
    ) {
      const bot = this.spawnRobotAt('l01_astral_observer', CORE_X + 15, CORE_Y - 14);
      if (bot) {
        const sp = SPECIES_MAP.get('l01_astral_observer');
        if (sp) this.spawnLegendaryArrivalChoreography(sp, bot.x, bot.y);
        this.audio.playLegendaryChime();
        this.logDiaryInternal(
          hasObservatory
            ? '【希少個体確認】天体観測ドームの導きと流星群の夜が重なり、満ちた水鏡の向こうへ『星読み観測機』が静かに舞い降りた！'
            : '【希少個体確認】流星群の夜、満ちた水鏡の向こうに純白の天球儀機体『星読み観測機』が静かに舞い降りた！',
          { isLegendary: true, speciesId: 'l01_astral_observer' }
        );
      }
    }

    // Legendary #2: l02_crystal_tuner -> 3+ distinct Large Sovereign species active + Magnetic Storm
    if (SPECIES_MAP.has('l02_crystal_tuner') && !this.robots.some((r) => r.speciesId === 'l02_crystal_tuner')) {
      const distinctLarge = new Set(
        this.robots
          .map((r) => SPECIES_MAP.get(r.speciesId))
          .filter((sp): sp is SpeciesDefinition => Boolean(sp && sp.tier === 'large'))
          .map((sp) => sp.id)
      );
      if (
        distinctLarge.size >= 3 &&
        this.weather === 'magnetic_storm' &&
        this.rng() < Math.min(0.95, (hasBelfry ? 0.58 : 0.38) + perks.legendaryBonus)
      ) {
        const bot = this.spawnRobotAt('l02_crystal_tuner', CORE_X, CORE_Y - 14);
        if (bot) {
          const sp = SPECIES_MAP.get('l02_crystal_tuner');
          if (sp) this.spawnLegendaryArrivalChoreography(sp, bot.x, bot.y);
          this.audio.playLegendaryChime();
          this.logDiaryInternal(
            hasBelfry
              ? '【希少個体確認】共鳴鐘楼の和音と大型機たちの波、磁気嵐が響き合い、黄金の音叉『古代結晶の調律機』が顕現した！'
              : '【希少個体確認】大型機たちの共鳴と磁気嵐が重なり、黄金の音叉を纏う『古代結晶の調律機』が中央広場へ顕現した！',
            { isLegendary: true, speciesId: 'l02_crystal_tuner' }
          );
        }
      }
    }

    // Legendary #3: l03_primordial_warden -> Day 30+ long-term stability + Rain
    if (
      SPECIES_MAP.has('l03_primordial_warden') &&
      !this.robots.some((r) => r.speciesId === 'l03_primordial_warden') &&
      this.day >= 30 &&
      this.robots.length >= 20 &&
      this.weather === 'rain' &&
      this.rng() < Math.min(0.95, (hasNursery ? 0.56 : 0.36) + perks.legendaryBonus)
    ) {
      const bot = this.spawnRobotAt('l03_primordial_warden', CORE_X, CORE_Y - 44);
      if (bot) {
        const sp = SPECIES_MAP.get('l03_primordial_warden');
        if (sp) this.spawnLegendaryArrivalChoreography(sp, bot.x, bot.y);
        this.audio.playLegendaryChime();
        this.logDiaryInternal(
          hasNursery
            ? '【希少個体確認】発光草の苗床が育む緑とにわか雨に導かれ、花を冠した巨躯『苔むした原初の番人』が静かに歩み出た！'
            : '【希少個体確認】永く穏やかに保たれた箱庭のにわか雨の中、花を冠した巨躯『苔むした原初の番人』が静かに歩み出た！',
          { isLegendary: true, speciesId: 'l03_primordial_warden' }
        );
      }
    }

    // Legendary #4: l04_chrono_phoenix -> (4+ Stone Towers OR 2+ Relic Crystals) + (Aurora Night OR Solar Halo)
    if (
      SPECIES_MAP.has('l04_chrono_phoenix') &&
      !this.robots.some((r) => r.speciesId === 'l04_chrono_phoenix') &&
      (this.weather === 'aurora_night' || this.weather === 'solar_halo')
    ) {
      const towerCount = this.objects.filter((o) => o.kind === 'stone_tower').length;
      const relicCount = this.objects.filter((o) => o.kind.startsWith('relic_')).length;
      if (
        (towerCount >= 4 || relicCount >= 2) &&
        this.rng() < Math.min(0.95, (hasObservatory ? 0.58 : 0.38) + perks.legendaryBonus)
      ) {
        const bot = this.spawnRobotAt('l04_chrono_phoenix', CORE_X, CORE_Y - 54);
        if (bot) {
          const sp = SPECIES_MAP.get('l04_chrono_phoenix');
          if (sp) this.spawnLegendaryArrivalChoreography(sp, bot.x, bot.y);
          this.audio.playLegendaryChime();
          this.logDiaryInternal(
            '【希少個体確認】輝く空の極光と石塔の祈りが重なり、紅蓮と黄金の翼『時詠みの不死鳥機』が天から舞い降りた！',
            { isLegendary: true, speciesId: 'l04_chrono_phoenix' }
          );
        }
      }
    }
  }

  private recordPopulationSnapshot(): void {
    if (this.snapshotLastDay === this.day) return;
    this.snapshotLastDay = this.day;
    let tiny = 0, medium = 0, large = 0, special = 0;
    for (const r of this.robots) {
      const sp = SPECIES_MAP.get(r.speciesId);
      if (!sp) continue;
      if (sp.tier === 'tiny') tiny++;
      else if (sp.tier === 'medium') medium++;
      else if (sp.tier === 'large') large++;
      else special++;
    }
    this.history.push({
      day: this.day,
      tiny,
      medium,
      large,
      special,
      waterPct: Math.round(this.map.waterRatio * 100),
    });
    if (this.history.length > 60) {
      this.history.shift();
    }
  }

  public get cellTileSize(): number {
    return TILE_SIZE;
  }
}
