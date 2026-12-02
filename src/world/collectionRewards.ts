import { SPECIES_LIST, SPECIES_MAP } from '../robots/registry';
import type {
  DiscoveryRecord,
  FacilityInstance,
  RobotInstance,
  SpeciesDefinition,
  TimePhase,
  WeatherEvent,
  WorldObject,
  WorldObjectKind,
} from '../types/simulation';
import { MAX_PER_FACILITY_KIND, MAX_TOTAL_FACILITIES } from './facilities';

export interface CollectionMilestone {
  rank: number;
  targetCount: number;
  title: string;
  rewardShort: string;
  rewardDetail: string;
}

export interface CollectionPerks {
  foundCount: number;
  totalCount: number;
  rank: number;
  rankTitle: string;
  nextMilestone: CollectionMilestone | null;
  maxTotalFacilities: number;
  maxPerFacilityKind: number;
  coreInvokeCooldownSec: number;
  canInviteFound: boolean;
  canInviteLegendary: boolean;
  phenomBonus: number;
  legendaryBonus: number;
  legendaryStaySec: number;
  energySaveFactor: number;
  isComplete: boolean;
}

export interface RelicDefinition {
  kind: Extract<WorldObjectKind, 'relic_astral' | 'relic_harmonic' | 'relic_primordial' | 'relic_phoenix'>;
  spriteSlot: number;
  name: string;
  speciesId: string;
  speciesName: string;
  accent: string;
}

export interface LegendaryConditionItem {
  label: string;
  met: boolean;
}

export const COLLECTION_MILESTONES: CollectionMilestone[] = [
  {
    rank: 1,
    targetCount: 15,
    title: 'Rank I・生態観察員',
    rewardShort: '古代コア再共鳴 10秒→6秒',
    rewardDetail: '中央の古代コアによる現象呼び出し待機時間が短縮され、天候や現象を狙いやすくなる',
  },
  {
    rank: 2,
    targetCount: 26,
    title: 'Rank II・遺跡修復士',
    rewardShort: '施設上限 10基→13基（同種4基）',
    rewardDetail: '箱庭に設置できる古代施設の上限が拡張され、より豊かな生態シナジーを組めるようになる',
  },
  {
    rank: 3,
    targetCount: 34,
    title: 'Rank III・現象調律師',
    rewardShort: '図鑑「来訪を促す」機能解放',
    rewardDetail: '発見済みの好きな機械生命体（極小〜現象種）を図鑑から直接箱庭へ呼び寄せられるようになる',
  },
  {
    rank: 4,
    targetCount: 42,
    title: 'Rank IV・生態系設計者',
    rewardShort: '施設上限16基＆希少来訪率UP',
    rewardDetail: '施設上限が16基へ拡張され、現象連動種・真の希少種が箱庭へ訪れる確率が大きく高まる',
  },
  {
    rank: 5,
    targetCount: 48,
    title: 'Rank V・真理の観測者',
    rewardShort: '希少種滞在延長＆全機省エネ',
    rewardDetail: '降臨した真の希少種の滞在時間が大幅に延び、箱庭全体の機体の電力消費も穏やかになる',
  },
  {
    rank: 6,
    targetCount: 52,
    title: 'Master・遺跡箱庭の守護者',
    rewardShort: '全種招致解放＆黄金コア紋章',
    rewardDetail: '全52種コンプリート達成！真の希少種4種も図鑑から再訪招致可能になり、古代コアに黄金の紋章が宿る',
  },
];

export const RELIC_DEFINITIONS: RelicDefinition[] = [
  {
    kind: 'relic_astral',
    spriteSlot: 9,
    name: '星辰の残響結晶',
    speciesId: 'l01_astral_observer',
    speciesName: '星読み観測機',
    accent: '#9be7ff',
  },
  {
    kind: 'relic_harmonic',
    spriteSlot: 10,
    name: '調律の琥珀結晶',
    speciesId: 'l02_crystal_tuner',
    speciesName: '古代結晶の調律機',
    accent: '#ffd166',
  },
  {
    kind: 'relic_primordial',
    spriteSlot: 11,
    name: '原初の翠結晶',
    speciesId: 'l03_primordial_warden',
    speciesName: '苔むした原初の番人',
    accent: '#7de8b2',
  },
  {
    kind: 'relic_phoenix',
    spriteSlot: 12,
    name: '不死鳥の陽炎結晶',
    speciesId: 'l04_chrono_phoenix',
    speciesName: '時詠みの不死鳥機',
    accent: '#ff9666',
  },
];

export function countDiscoveredSpecies(discovered: Record<string, DiscoveryRecord>): number {
  let count = 0;
  for (const sp of SPECIES_LIST) {
    if (discovered[sp.id]) count++;
  }
  return count;
}

export function getCollectionPerks(discovered: Record<string, DiscoveryRecord>): CollectionPerks {
  const totalCount = SPECIES_LIST.length;
  const foundCount = countDiscoveredSpecies(discovered);

  let rank = 0;
  let rankTitle = 'Rank 0・見習い観察者';
  let nextMilestone: CollectionMilestone | null = null;

  for (const m of COLLECTION_MILESTONES) {
    if (foundCount >= m.targetCount) {
      rank = m.rank;
      rankTitle = m.title;
    } else if (!nextMilestone) {
      nextMilestone = m;
    }
  }

  return {
    foundCount,
    totalCount,
    rank,
    rankTitle,
    nextMilestone,
    maxTotalFacilities:
      foundCount >= 42 ? MAX_TOTAL_FACILITIES + 6 : foundCount >= 26 ? MAX_TOTAL_FACILITIES + 3 : MAX_TOTAL_FACILITIES,
    maxPerFacilityKind: foundCount >= 26 ? MAX_PER_FACILITY_KIND + 1 : MAX_PER_FACILITY_KIND,
    coreInvokeCooldownSec: foundCount >= 15 ? 6 : 10,
    canInviteFound: foundCount >= 34,
    canInviteLegendary: foundCount >= totalCount,
    phenomBonus: foundCount >= 42 ? 0.18 : 0,
    legendaryBonus: foundCount >= 42 ? 0.2 : 0,
    legendaryStaySec: foundCount >= 48 ? 68 : 48,
    energySaveFactor: foundCount >= 48 ? 0.84 : 1.0,
    isComplete: foundCount >= totalCount,
  };
}

export function getMilestoneForCount(foundCount: number): CollectionMilestone | null {
  return COLLECTION_MILESTONES.find((m) => m.targetCount === foundCount) ?? null;
}

export function getLegendaryConditionChecks(
  speciesId: string,
  state: {
    day: number;
    timePhase: TimePhase;
    weather: WeatherEvent;
    openGateCount: number;
    robots: RobotInstance[];
    objects: WorldObject[];
    facilities: FacilityInstance[];
  }
): LegendaryConditionItem[] {
  if (speciesId === 'l01_astral_observer') {
    const hasObs = state.facilities.some((f) => f.kind === 'star_observatory');
    return [
      { label: `水門すべて開放 (${state.openGateCount}/3)`, met: state.openGateCount === 3 },
      { label: `静夜＋流星群`, met: state.timePhase === 'night' && state.weather === 'meteor_shower' },
      { label: `天体観測ドーム(確率UP)`, met: hasObs },
    ];
  }
  if (speciesId === 'l02_crystal_tuner') {
    const distinctLarge = new Set(
      state.robots
        .map((r) => SPECIES_MAP.get(r.speciesId))
        .filter((sp): sp is SpeciesDefinition => Boolean(sp && sp.tier === 'large'))
        .map((sp) => sp.id)
    ).size;
    const hasBelfry = state.facilities.some((f) => f.kind === 'chime_belfry');
    return [
      { label: `大型機3種以上稼働 (${distinctLarge}/3種)`, met: distinctLarge >= 3 },
      { label: `磁気嵐の発生`, met: state.weather === 'magnetic_storm' },
      { label: `共鳴鐘楼(確率UP)`, met: hasBelfry },
    ];
  }
  if (speciesId === 'l03_primordial_warden') {
    const hasNursery = state.facilities.some((f) => f.kind === 'moss_nursery');
    return [
      { label: `30日目以降 (${state.day}/30日)`, met: state.day >= 30 },
      { label: `稼働機体20機以上 (${state.robots.length}/20機)`, met: state.robots.length >= 20 },
      { label: `にわか雨の発生`, met: state.weather === 'rain' },
      { label: `発光草の苗床(確率UP)`, met: hasNursery },
    ];
  }
  if (speciesId === 'l04_chrono_phoenix') {
    const towers = state.objects.filter((o) => o.kind === 'stone_tower').length;
    const relics = state.objects.filter((o) => o.kind.startsWith('relic_')).length;
    const hasObs = state.facilities.some((f) => f.kind === 'star_observatory');
    return [
      { label: `石塔4基(${towers}/4) or 希少結晶2個(${relics}/2)`, met: towers >= 4 || relics >= 2 },
      {
        label: `極光オーロラ or 日輪の光環`,
        met: state.weather === 'aurora_night' || state.weather === 'solar_halo',
      },
      { label: `天体観測ドーム(確率UP)`, met: hasObs },
    ];
  }
  return [];
}
