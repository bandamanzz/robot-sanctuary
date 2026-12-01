import { SPECIES_MAP } from '../robots/registry';
import type { FacilityInstance, SimulationContext } from '../types/simulation';
import { FACILITY_MAP } from '../world/facilities';

export function updateFacilities(
  facilities: FacilityInstance[],
  ctx: SimulationContext,
  openGateCount: number
): void {
  const dt = ctx.dt;

  for (const fac of facilities) {
    const def = FACILITY_MAP.get(fac.kind);
    if (!def) continue;

    if (fac.activeTimer > 0) {
      fac.activeTimer = Math.max(0, fac.activeTimer - dt);
    }
    fac.pulseTimer -= dt;

    // Gather robots within synergy radius
    const nearbyBots = ctx.robots.filter(
      (r) => Math.hypot(r.x - fac.x, r.y - fac.y) <= def.radius
    );
    const synergyBots = nearbyBots.filter((r) => def.synergySpecies.includes(r.speciesId));

    if (synergyBots.length > 0) {
      fac.activeTimer = Math.max(fac.activeTimer, 1.8);
      fac.charge = Math.min(100, fac.charge + dt * (5 + synergyBots.length * 3));
      const leadSp = SPECIES_MAP.get(synergyBots[0].speciesId);
      if (leadSp) {
        fac.lastSynergyLabel = `${leadSp.name}と連携中`;
      }
    } else {
      fac.charge = Math.max(10, Math.min(100, fac.charge + dt * 1.4));
    }

    // Facility-specific ecological roles & creature interactions
    switch (fac.kind) {
      case 'solar_pylon': {
        const hasSolarBooster = synergyBots.some(
          (r) => r.speciesId === 'm06_prism_basker' || r.speciesId === 'g09_sun_chariot'
        );
        const effRange = hasSolarBooster ? 96 : def.radius;
        const chargeRate = (ctx.timePhase === 'day' ? 12 : 7.5) * (hasSolarBooster ? 1.5 : 1.0);

        let helped = 0;
        for (const r of ctx.robots) {
          if (Math.hypot(r.x - fac.x, r.y - fac.y) <= effRange && r.energy < 95) {
            r.energy = Math.min(100, r.energy + dt * chargeRate);
            helped++;
          }
        }
        if (helped > 0) {
          fac.activeTimer = Math.max(fac.activeTimer, 1.2);
        }
        if (fac.pulseTimer <= 0) {
          fac.pulseTimer = hasSolarBooster ? 3.8 : 6.2;
          if (helped > 0 || hasSolarBooster) {
            fac.interactions += helped + (hasSolarBooster ? 1 : 0);
            ctx.emitEffect({
              x: fac.x,
              y: fac.y - 8,
              kind: 'pulse_gold',
              maxAge: 1.0,
              radius: hasSolarBooster ? 46 : 30,
              color: 'rgba(255, 212, 92, 0.58)',
            });
            if (hasSolarBooster) {
              ctx.logDiary(
                '集光充電塔と太陽系ロボットが光共鳴を起こし、辺りの機体たちへ温かな電力の輪が広がっている。',
                { dedupeKey: 'fac_solar_synergy' }
              );
            }
          }
        }
        break;
      }

      case 'cooling_fountain': {
        const waterBoost = 1 + openGateCount * 0.35;
        let cooled = 0;
        for (const r of nearbyBots) {
          if (r.heat > 12) {
            r.heat = Math.max(6, r.heat - dt * 18 * waterBoost);
            cooled++;
          }
          // Instant tank refill for Water Pitcher!
          if (r.speciesId === 'm07_water_pitcher') {
            const tank = typeof r.memory.waterTank === 'number' ? r.memory.waterTank : 0;
            if (tank < 90) {
              r.memory.waterTank = 100;
              fac.interactions += 1;
              fac.lastSynergyLabel = '水汲み散水機へ給水中';
              ctx.logDiary(
                '水汲み散水機が冷却ミスト噴水のほとりへ立ち寄り、涼やかな水をたっぷりタンクへ汲み上げた。',
                { dedupeKey: 'fac_fountain_pitcher' }
              );
            }
          }
          // Steam/Forge heavy heat relief
          if (r.speciesId === 'g06_forge_foundry' || r.speciesId === 'm11_chimney_cooler') {
            r.emote = 'steam';
            r.emoteTimer = 0.6;
          }
          // Rain Parasol enjoys fountain mist and lingers a little longer
          if (r.speciesId === 'p01_rain_parasol' && r.stayRemaining !== undefined) {
            r.stayRemaining = Math.min(34, r.stayRemaining + dt * 0.4);
          }
        }

        if (fac.pulseTimer <= 0) {
          fac.pulseTimer = 4.6;
          fac.activeTimer = Math.max(fac.activeTimer, 1.5);
          if (cooled > 0) fac.interactions += cooled;
          ctx.emitEffect({
            x: fac.x,
            y: fac.y - 4,
            kind: 'ripple',
            maxAge: 1.0,
            radius: 26 + openGateCount * 4,
            color: 'rgba(138, 224, 240, 0.5)',
          });
          // Gently nurture surrounding moss if mist is active and moss isn't crowded
          if (ctx.mossRatio < 0.28 && ctx.rng() < 0.35) {
            const ang = ctx.rng() * Math.PI * 2;
            const d = 18 + ctx.rng() * 22;
            ctx.setMossAtPixel(fac.x + Math.cos(ang) * d, fac.y + Math.sin(ang) * d);
          }
        }
        break;
      }

      case 'tinker_workshop': {
        const hasMechanic = synergyBots.some((r) => r.speciesId === 'm05_mend_wrench');
        const hasSweeper = synergyBots.some((r) => r.speciesId === 't04_crumb_sweeper');
        const repairPower = hasMechanic ? 2.6 : 1.0;

        let repairedAny = false;
        for (const r of nearbyBots) {
          if (r.ageDays > r.maxAgeDays * 0.35) {
            r.ageDays = Math.max(0, r.ageDays - dt * 0.45 * repairPower);
            r.energy = Math.min(100, r.energy + dt * 6);
            repairedAny = true;
          }
        }
        if (repairedAny) {
          fac.activeTimer = Math.max(fac.activeTimer, 1.6);
        }

        if (fac.pulseTimer <= 0) {
          fac.pulseTimer = hasSweeper ? 12 : 20;
          if (repairedAny) {
            fac.interactions += 1;
            ctx.emitEffect({
              x: fac.x,
              y: fac.y - 6,
              kind: 'spark',
              maxAge: 0.75,
              radius: 18,
              color: 'rgba(255, 214, 118, 0.75)',
            });
            if (hasMechanic) {
              ctx.logDiary(
                '古代パーツ工房の作業台で巡回整備機が腕を振るい、訪れた仲間の関節を新品のように整えた。',
                { dedupeKey: 'fac_workshop_repair' }
              );
            }
          }
          // Craft a tidy spare gear or stone part if parts on map are low (< 5)
          const partCount = ctx.objects.filter(
            (o) => o.kind === 'ancient_part_gear' || o.kind === 'ancient_part_stone'
          ).length;
          if (partCount < 5 && fac.charge >= 40) {
            const ang = ctx.rng() * Math.PI * 2;
            const px = fac.x + Math.cos(ang) * 20;
            const py = fac.y + Math.sin(ang) * 16;
            if (ctx.isWalkableFor(px, py, 'land')) {
              ctx.spawnObject({
                kind: ctx.rng() < 0.55 ? 'ancient_part_gear' : 'ancient_part_stone',
                x: px,
                y: py,
                energy: 40,
                stage: 1,
                ttl: 220,
              });
              fac.charge = 15;
              fac.interactions += 1;
              fac.activeTimer = 2.0;
              ctx.logDiary(
                '古代パーツ工房の歯車が軽快に回り、建築機や整備機のための真新しい予備パーツが整えられた。',
                { dedupeKey: 'fac_workshop_craft' }
              );
            }
          }
        }
        break;
      }

      case 'star_observatory': {
        const celestialActive =
          ctx.timePhase === 'night' ||
          ctx.weather === 'meteor_shower' ||
          ctx.weather === 'aurora_night' ||
          ctx.weather === 'solar_halo' ||
          ctx.weather === 'magnetic_storm';
        if (celestialActive) {
          fac.activeTimer = Math.max(fac.activeTimer, 1.5);
        }

        const hasChrono = synergyBots.some(
          (r) => r.speciesId === 'm15_sand_hourglass' || r.speciesId === 'g08_chrono_pendulum'
        );

        if (fac.pulseTimer <= 0) {
          fac.pulseTimer = 7.5;
          if (celestialActive || hasChrono) {
            fac.interactions += 1;
            ctx.emitEffect({
              x: fac.x + 6,
              y: fac.y - 10,
              kind: 'star_ring',
              maxAge: 1.2,
              radius: 34,
              color: 'rgba(162, 232, 250, 0.58)',
            });
            // Preserve nearby stone towers & glow herbs when synchronized with timekeeper bots
            if (hasChrono) {
              for (const obj of ctx.objects) {
                if (obj.ttl > 0 && Math.hypot(obj.x - fac.x, obj.y - fac.y) < 120) {
                  obj.ttl = Math.min(300, obj.ttl + 30);
                }
              }
              ctx.logDiary(
                '天体観測ドームの望遠鏡に合わせて砂時計系ロボットが時を同期させ、箱庭の天体記録を刻んでいる。',
                { dedupeKey: 'fac_obs_chrono' }
              );
            }
          }
        }
        break;
      }

      case 'chime_belfry': {
        const musicians = synergyBots.filter(
          (r) => r.speciesId === 'm14_bell_chorus' || r.speciesId === 't10_echo_cricket'
        );
        const hasEnsemble = musicians.length > 0;

        if (fac.pulseTimer <= 0) {
          fac.pulseTimer = hasEnsemble ? 4.4 : 8.0;
          fac.activeTimer = 2.0;
          const waveR = hasEnsemble ? 105 : 68;
          ctx.emitEffect({
            x: fac.x,
            y: fac.y - 8,
            kind: 'pulse_gold',
            maxAge: 1.15,
            radius: hasEnsemble ? 54 : 34,
            color: 'rgba(255, 224, 128, 0.6)',
          });

          let cheered = 0;
          for (const r of ctx.robots) {
            if (Math.hypot(r.x - fac.x, r.y - fac.y) <= waveR) {
              r.energy = Math.min(100, r.energy + (hasEnsemble ? 7 : 3));
              if (r.sleepTimer <= 0 && ctx.rng() < 0.6) {
                r.emote = 'note';
                r.emoteTimer = 1.2;
              }
              cheered++;
            }
          }
          if (cheered > 0) fac.interactions += cheered;

          if (hasEnsemble) {
            ctx.playGreetingSound();
            ctx.logDiary(
              '共鳴鐘楼の鐘の音に合わせて音楽系ロボットたちが澄んだ合奏を奏で、周囲の機体たちが嬉しそうに揺れている。',
              { dedupeKey: 'fac_belfry_ensemble' }
            );
          }
        }
        break;
      }

      case 'moss_nursery': {
        const hasGardener = synergyBots.some(
          (r) =>
            r.speciesId === 'g02_flora_sower' ||
            r.speciesId === 'm13_vine_trimmer' ||
            r.speciesId === 't07_spore_puff'
        );
        const hasAlchemist = synergyBots.find((r) => r.speciesId === 'm17_alchemy_pot');

        if (fac.pulseTimer <= 0) {
          fac.pulseTimer = hasGardener ? 11 : 18;
          fac.activeTimer = 1.8;

          // Nurture moss tile gently around the greenhouse
          if (ctx.mossRatio < 0.30) {
            const ang = ctx.rng() * Math.PI * 2;
            const d = 16 + ctx.rng() * 24;
            ctx.setMossAtPixel(fac.x + Math.cos(ang) * d, fac.y + Math.sin(ang) * d);
          }

          // Sprout a glowing herb if count < 14
          const herbCount = ctx.objects.filter((o) => o.kind === 'glow_herb').length;
          if (herbCount < 14) {
            const ang = ctx.rng() * Math.PI * 2;
            const hx = fac.x + Math.cos(ang) * 24;
            const hy = fac.y + Math.sin(ang) * 20;
            if (ctx.isWalkableFor(hx, hy, 'land')) {
              ctx.spawnObject({
                kind: 'glow_herb',
                x: hx,
                y: hy,
                energy: 55,
                stage: 1,
                ttl: 170,
              });
              fac.interactions += 1;
              ctx.emitEffect({
                x: hx,
                y: hy,
                kind: 'pulse_cyan',
                maxAge: 0.9,
                radius: 18,
                color: 'rgba(176, 250, 214, 0.65)',
              });
              if (hasGardener) {
                ctx.logDiary(
                  '発光草の苗床で庭師機たちの手入れが実を結び、ガラスの外にも柔らかな光を宿す発光草が芽吹いた。',
                  { dedupeKey: 'fac_nursery_bloom' }
                );
              }
            }
          }

          // Direct resource loop with Alchemy Pot: brew a fresh crystal right beside the nursery!
          if (hasAlchemist && ctx.objects.filter((o) => o.kind === 'energy_crystal').length < 9) {
            const cx = hasAlchemist.x + hasAlchemist.facing * 10;
            const cy = hasAlchemist.y;
            if (ctx.isWalkableFor(cx, cy, 'land')) {
              ctx.spawnObject({
                kind: 'energy_crystal',
                x: cx,
                y: cy,
                energy: 115,
                stage: 2,
                ttl: 200,
              });
              fac.interactions += 2;
              fac.lastSynergyLabel = '錬金ツボ機と結晶調合';
              ctx.logDiary(
                '発光草の苗床から瑞々しい胞子を受け取った錬金ツボ機が、その場で美しいエネルギー結晶を調合した。',
                { dedupeKey: 'fac_nursery_alchemy' }
              );
            }
          }
        }
        break;
      }
    }
  }
}
