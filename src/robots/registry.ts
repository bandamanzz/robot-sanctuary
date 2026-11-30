import type { SpeciesDefinition } from '../types/simulation';
import { t01MarchAnt } from './species/t01_march_ant';
import { t02StriderSkater } from './species/t02_strider_skater';
import { t03LumenFirefly } from './species/t03_lumen_firefly';
import { t04CrumbSweeper } from './species/t04_crumb_sweeper';
import { t05SpringFlea } from './species/t05_spring_flea';
import { t06PillRoller } from './species/t06_pill_roller';
import { t07SporePuff } from './species/t07_spore_puff';
import { t08SparkMite } from './species/t08_spark_mite';
import { t09DewTadpole } from './species/t09_dew_tadpole';
import { t10EchoCricket } from './species/t10_echo_cricket';
import { t11PrismSnail } from './species/t11_prism_snail';
import { t12LeafGlider } from './species/t12_leaf_glider';
import { t13MagnetTwins } from './species/t13_magnet_twins';

import { m01MossRoller } from './species/m01_moss_roller';
import { m02CairnBuilder } from './species/m02_cairn_builder';
import { m03PulseCharger } from './species/m03_pulse_charger';
import { m04CanalWheel } from './species/m04_canal_wheel';
import { m05MendWrench } from './species/m05_mend_wrench';
import { m06PrismBasker } from './species/m06_prism_basker';
import { m07WaterPitcher } from './species/m07_water_pitcher';
import { m08LanternGuide } from './species/m08_lantern_guide';
import { m09StoneCarver } from './species/m09_stone_carver';
import { m10BridgePontoon } from './species/m10_bridge_pontoon';
import { m11ChimneyCooler } from './species/m11_chimney_cooler';
import { m12CrystalMiner } from './species/m12_crystal_miner';
import { m13VineTrimmer } from './species/m13_vine_trimmer';
import { m14BellChorus } from './species/m14_bell_chorus';
import { m15SandHourglass } from './species/m15_sand_hourglass';
import { m16OrigamiCrane } from './species/m16_origami_crane';
import { m17AlchemyPot } from './species/m17_alchemy_pot';

import { g01ArkCarrier } from './species/g01_ark_carrier';
import { g02FloraSower } from './species/g02_flora_sower';
import { g03PillarMimic } from './species/g03_pillar_mimic';
import { g04BeaconTower } from './species/g04_beacon_tower';
import { g05ReefWhale } from './species/g05_reef_whale';
import { g06ForgeFoundry } from './species/g06_forge_foundry';
import { g07CanopyBanyan } from './species/g07_canopy_banyan';
import { g08ChronoPendulum } from './species/g08_chrono_pendulum';
import { g09SunChariot } from './species/g09_sun_chariot';
import { g10ReefManta } from './species/g10_reef_manta';
import { g11LabyrinthSphinx } from './species/g11_labyrinth_sphinx';

import { p01RainParasol } from './species/p01_rain_parasol';
import { p02StormRod } from './species/p02_storm_rod';
import { p03MistGondola } from './species/p03_mist_gondola';
import { p04DawnDewcatcher } from './species/p04_dawn_dewcatcher';
import { p05StarSweeper } from './species/p05_star_sweeper';
import { p06AuroraJelly } from './species/p06_aurora_jelly';
import { p07PollenDancer } from './species/p07_pollen_dancer';

import { l01AstralObserver } from './species/l01_astral_observer';
import { l02CrystalTuner } from './species/l02_crystal_tuner';
import { l03PrimordialWarden } from './species/l03_primordial_warden';
import { l04ChronoPhoenix } from './species/l04_chrono_phoenix';

const ORDERED_SPECIES: SpeciesDefinition[] = [
  // 1..13: Tiny Swarm (13 species)
  t01MarchAnt,
  t02StriderSkater,
  t03LumenFirefly,
  t04CrumbSweeper,
  t05SpringFlea,
  t06PillRoller,
  t07SporePuff,
  t08SparkMite,
  t09DewTadpole,
  t10EchoCricket,
  t11PrismSnail,
  t12LeafGlider,
  t13MagnetTwins,
  // 14..30: Medium Worker & Symbiont (17 species)
  m01MossRoller,
  m02CairnBuilder,
  m03PulseCharger,
  m04CanalWheel,
  m05MendWrench,
  m06PrismBasker,
  m07WaterPitcher,
  m08LanternGuide,
  m09StoneCarver,
  m10BridgePontoon,
  m11ChimneyCooler,
  m12CrystalMiner,
  m13VineTrimmer,
  m14BellChorus,
  m15SandHourglass,
  m16OrigamiCrane,
  m17AlchemyPot,
  // 31..41: Large Sovereign (11 species)
  g01ArkCarrier,
  g02FloraSower,
  g03PillarMimic,
  g04BeaconTower,
  g05ReefWhale,
  g06ForgeFoundry,
  g07CanopyBanyan,
  g08ChronoPendulum,
  g09SunChariot,
  g10ReefManta,
  g11LabyrinthSphinx,
  // 42..48: Phenomenon Visitors (7 species)
  p01RainParasol,
  p02StormRod,
  p03MistGondola,
  p04DawnDewcatcher,
  p05StarSweeper,
  p06AuroraJelly,
  p07PollenDancer,
  // 49..52: True Legendaries (4 species)
  l01AstralObserver,
  l02CrystalTuner,
  l03PrimordialWarden,
  l04ChronoPhoenix,
];

// Assign contiguous Encyclopedia numbers No.01..No.52 cleanly
export const SPECIES_LIST: SpeciesDefinition[] = ORDERED_SPECIES.map((sp, idx) => ({
  ...sp,
  dexNumber: idx + 1,
}));

export const SPECIES_MAP = new Map<string, SpeciesDefinition>(
  SPECIES_LIST.map((sp) => [sp.id, sp])
);

export const TIER_LABELS: Record<SpeciesDefinition['tier'], string> = {
  tiny: '極小・群れ型',
  medium: '中型・作業＆共生型',
  large: '大型・生態の主',
  phenomenon: '現象連動種',
  legendary: '真の希少種',
};
