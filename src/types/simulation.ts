export type SpeciesTier = 'tiny' | 'medium' | 'large' | 'phenomenon' | 'legendary';

export type HabitatType = 'land' | 'water' | 'amphibious' | 'hover';

export type TileKind =
  | 'stone'
  | 'plaza'
  | 'dry_canal'
  | 'moss'
  | 'canal_water'
  | 'basin_water'
  | 'bridge_h'
  | 'bridge_v'
  | 'pillar'
  | 'sluice_closed'
  | 'sluice_open'
  | 'core';

export type TimePhase = 'dawn' | 'day' | 'dusk' | 'night';

export type WeatherEvent =
  | 'clear'
  | 'rain'
  | 'fog'
  | 'meteor_shower'
  | 'magnetic_storm'
  | 'high_water'
  | 'part_fall'
  | 'aurora_night'
  | 'pollen_wind'
  | 'solar_halo'
  | 'ancient_resonance'
  | 'crystal_bloom';

export type ToolMode = 'observe' | 'sluice' | 'crystal' | 'part' | 'facility';

export type DrawerMode = 'none' | 'encyclopedia' | 'diary' | 'stats';

export type FacilityKind =
  | 'solar_pylon'
  | 'cooling_fountain'
  | 'tinker_workshop'
  | 'star_observatory'
  | 'chime_belfry'
  | 'moss_nursery';

export interface FacilityInstance {
  id: string;
  kind: FacilityKind;
  x: number;
  y: number;
  activeTimer: number; // >0 renders illuminated/active frame
  pulseTimer: number;
  charge: number; // 0..100 internal energy/activity
  interactions: number; // cumulative creature synergy count
  lastSynergyLabel: string;
  builtDay: number;
}

export interface FacilityDefinition {
  kind: FacilityKind;
  spriteIndex: number; // 0..5 -> frame slot is spriteIndex*2 (+1 when active)
  name: string;
  shortName: string;
  roleSummary: string;
  synergyText: string;
  synergySpecies: string[];
  attractedSpecies: string[];
  radius: number;
  nightGlowColor?: string;
  nightGlowRadius?: number;
}

export type WorldObjectKind =
  | 'energy_crystal'
  | 'player_crystal'
  | 'ancient_part_gear'
  | 'ancient_part_stone'
  | 'stone_tower'
  | 'moss_ball'
  | 'glow_herb'
  | 'relic_astral'
  | 'relic_harmonic'
  | 'relic_primordial'
  | 'relic_phoenix';

export interface WorldObject {
  id: string;
  kind: WorldObjectKind;
  x: number;
  y: number;
  energy: number;
  stage: number; // e.g. 1..3 for stone_tower, growth for moss_ball
  ttl: number; // remaining seconds (-1 for persistent until consumed)
  playerPlaced?: boolean;
  label?: string;
}

export type RobotEmote = 'none' | 'zzz' | 'greet' | 'spark' | 'heart' | 'rain_hide' | 'note' | 'curious' | 'steam';

export interface RobotInstance {
  id: string;
  uid: string; // Display code e.g. "ANT-04"
  speciesId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  energy: number; // 0..100
  heat: number; // 0..100
  ageDays: number;
  maxAgeDays: number;
  statusText: string;
  animFrame: number; // 0..3
  animTimer: number;
  hopZ: number; // vertical pixel offset above shadow
  emote: RobotEmote;
  emoteTimer: number;
  carrierId: string | null; // non-null if riding a g01_ark_carrier
  deckSlot: number;
  targetX: number | null;
  targetY: number | null;
  targetObjId: string | null;
  targetBotId: string | null;
  actionTimer: number;
  sleepTimer: number;
  greetCooldown: number;
  stayRemaining?: number; // used by phenomenon/legendary visitors
  memory: Record<string, number | string | boolean>;
}

export interface SluiceGate {
  id: string;
  name: string;
  tx: number;
  ty: number;
  isOpen: boolean;
  zoneId: number; // 1, 2, or 3
}

export type EggKind = 'egg_tiny' | 'egg_medium' | 'egg_water' | 'egg_large';

export interface MechanicalEgg {
  id: string;
  kind: EggKind;
  speciesId: string;
  x: number;
  y: number;
  progress: number; // 0..1
  incubationSec: number; // total base seconds to hatch
  nurturedCount: number; // incremented when bots/player warm it
  originText: string; // narrative origin story displayed on inspect
  wobblePhase: number;
  createdDay: number;
  playerWarmedAt?: number;
}

export interface FloatingEffect {
  x: number;
  y: number;
  kind:
    | 'ripple'
    | 'pulse_gold'
    | 'pulse_cyan'
    | 'spark'
    | 'note'
    | 'steam'
    | 'star_ring'
    | 'astral_ring'
    | 'harmonic_wave'
    | 'verdant_bloom'
    | 'phoenix_burst'
    | 'predation_burst'
    | 'egg_hatch';
  age: number;
  maxAge: number;
  radius: number;
  color: string;
}

export type EventVisualActorKind =
  | 'lightning_bolt'
  | 'falling_part'
  | 'crystal_eruption'
  | 'sluice_surge'
  | 'core_beam'
  | 'herb_bloom'
  | 'meteor_splash'
  | 'solar_flare';

export interface EventVisualActor {
  id: string;
  kind: EventVisualActorKind;
  x: number;
  y: number;
  age: number;
  maxAge: number;
  seed: number;
  color: string;
  payloadKind?: WorldObjectKind;
  impacted?: boolean;
  scale?: number;
}

export interface ScreenShakeState {
  intensity: number;
  duration: number;
  elapsed: number;
}

export interface ScreenFlashState {
  color: string;
  maxAlpha: number;
  duration: number;
  elapsed: number;
}

export interface EventBannerState {
  id: number;
  kind: WeatherEvent | 'legendary' | 'discovery' | 'milestone';
  tag: string;
  title: string;
  subtitle: string;
  accent: string;
  elapsed: number;
  duration: number;
}

export interface DiaryEntry {
  id: string;
  day: number;
  phaseLabel: string;
  text: string;
  isLegendary?: boolean;
  speciesId?: string;
}

export interface PopulationSnapshot {
  day: number;
  tiny: number;
  medium: number;
  large: number;
  special: number;
  waterPct: number;
}

export interface DiscoveryRecord {
  discoveredDay: number;
  seenCount: number;
}

export interface SimulationContext {
  readonly dt: number;
  readonly day: number;
  readonly dayProgress: number; // 0..1 within current day
  readonly timePhase: TimePhase;
  readonly weather: WeatherEvent;
  readonly waterRatio: number;
  readonly mossRatio: number;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly robots: RobotInstance[];
  readonly objects: WorldObject[];
  readonly facilities: FacilityInstance[];
  readonly eggs: MechanicalEgg[];
  isWalkableFor: (x: number, y: number, habitat: HabitatType) => boolean;
  findPathStep: (
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    habitat: HabitatType
  ) => { x: number; y: number; reachable: boolean };
  getTileAtPixel: (x: number, y: number) => TileKind;
  setMossAtPixel: (x: number, y: number) => boolean;
  trimMossAtPixel: (x: number, y: number) => boolean;
  findNearestTile: (
    x: number,
    y: number,
    predicate: (tile: TileKind) => boolean,
    maxRadiusTiles?: number
  ) => { x: number; y: number } | null;
  findNearestObject: (
    x: number,
    y: number,
    predicate: (obj: WorldObject) => boolean,
    maxDist?: number
  ) => WorldObject | null;
  findNearestFacility: (
    x: number,
    y: number,
    predicate: (fac: FacilityInstance) => boolean,
    maxDist?: number
  ) => FacilityInstance | null;
  findNearestRobot: (
    selfId: string,
    x: number,
    y: number,
    predicate: (bot: RobotInstance) => boolean,
    maxDist?: number
  ) => RobotInstance | null;
  spawnObject: (partial: Omit<WorldObject, 'id'>) => WorldObject | null;
  removeObject: (id: string) => void;
  spawnRobot: (speciesId: string, x: number, y: number, reason?: string) => RobotInstance | null;
  spawnEgg: (speciesId: string, x: number, y: number, originText: string) => MechanicalEgg | null;
  emitEffect: (fx: Omit<FloatingEffect, 'age'>) => void;
  logDiary: (text: string, options?: { isLegendary?: boolean; speciesId?: string; dedupeKey?: string }) => void;
  playGreetingSound: () => void;
  rng: () => number;
}

export interface SpeciesDefinition {
  id: string;
  codePrefix: string;
  dexNumber: number;
  name: string;
  subtitle: string;
  tier: SpeciesTier;
  habitat: HabitatType;
  frameWidth: number;
  frameHeight: number;
  shadowRx: number;
  shadowRy: number;
  baseSpeed: number;
  maxAgeDays: [number, number];
  nightGlowColor: string;
  preferredWeather?: WeatherEvent[];
  description: string;
  undiscoveredHint: string;
  updateBehavior: (bot: RobotInstance, ctx: SimulationContext) => void;
  onDepart?: (bot: RobotInstance, ctx: SimulationContext) => void;
}

export interface SavedSanctuaryState {
  version: number;
  day: number;
  dayProgress: number;
  weather: WeatherEvent;
  weatherTimer: number;
  sluiceStates: Record<string, boolean>;
  mossCoords: Array<[number, number]>;
  robots: RobotInstance[];
  objects: WorldObject[];
  facilities?: FacilityInstance[];
  eggs?: MechanicalEgg[];
  predationCount?: number;
  hatchedCount?: number;
  collectedRelics?: Record<string, boolean>;
  discovered: Record<string, DiscoveryRecord>;
  diary: DiaryEntry[];
  history: PopulationSnapshot[];
}
