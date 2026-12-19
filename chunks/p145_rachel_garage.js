/* RachelGaragePartsPack v1.1.0 — Real Engines & 14-Slot Parts Swap Catalog, Live Dyno Curve API (5,252 RPM Crossover), Weight/CoG/Rollover/Aero/Burnout Physics, Part Wear & Ship Flooding/Sinking Math, and Interactive Mechanic Repair Procedures.
   100% original commercial-use-safe pure JavaScript (zero external runtime dependencies, browser & Node compatible, 60 fps zero-allocation wear/flooding hot path). */
(function(global){
"use strict";

/* === engines.js === */
// Authentic Named Engines Catalog & Torque Curve Sampler
var LB_TO_KG = 0.45359237;
var KG_TO_LB = 2.2046226218;
var LBFT_TO_NM = 1.3558179483;

var ENGINES = {
  hemi_426_tt: {
    id: 'hemi_426_tt',
    name: 'Twin-Turbo 426 Hemi V8 (1,550 WHP)',
    shortName: 'TT 426 Hemi',
    category: 'muscle',
    layout: '90-deg V8 Hemispherical',
    cylinders: 8,
    displacementL: 7.0,
    weightLbs: 785,
    weightKg: Math.round(785 * LB_TO_KG * 10) / 10,
    peakWhp: 1550,
    maxUpgradeWhp: 2200,
    peakTorqueLbFt: 1380,
    peakTorqueNm: Math.round(1380 * LBFT_TO_NM),
    idleRpm: 950,
    peakTorqueRpm: 5400,
    peakPowerRpm: 6800,
    redlineRpm: 7400,
    coolingLoadKw: 265,
    fuelType: 'e85_race',
    aspiration: 'twin_turbo_built',
    hasRegenBraking: false,
    builtInBoostMult: 1.0,
    torqueCurve: [
      { rpm: 950,  torquePct: 0.34, whpPct: 0.05 },
      { rpm: 2000, torquePct: 0.48, whpPct: 0.14 },
      { rpm: 3200, torquePct: 0.72, whpPct: 0.34 },
      { rpm: 4400, torquePct: 0.94, whpPct: 0.61 },
      { rpm: 5400, torquePct: 1.00, whpPct: 0.80 },
      { rpm: 6400, torquePct: 0.96, whpPct: 0.96 },
      { rpm: 6800, torquePct: 0.91, whpPct: 1.00 },
      { rpm: 7400, torquePct: 0.82, whpPct: 0.94 }
    ],
    soundProfile: {
      baseHz: 56,
      harmonics: [1.0, 1.5, 2.0, 3.0, 4.0],
      firingOrder: '1-8-4-3-6-5-7-2',
      turboWhine: 0.88,
      superchargerWhine: 0.0,
      exhaustNote: 'deep_choppy_bigblock_twin_turbo',
      idleLope: 0.72
    },
    compatibleCategories: ['muscle', 'car', 'truck', 'suv'],
    sandboxSwappable: true,
    description: 'Billet-block 426 Hemi with twin 76mm ball-bearing turbos on E85 — hero 1,550 WHP street/strip monster for the 1970 Plum Crazy Hemi Cuda.'
  },

  hemi_426: {
    id: 'hemi_426',
    name: 'Classic 426 Hemi V8 (425 HP)',
    shortName: '426 Hemi',
    category: 'muscle',
    layout: '90-deg V8 Hemispherical',
    cylinders: 8,
    displacementL: 7.0,
    weightLbs: 690,
    weightKg: Math.round(690 * LB_TO_KG * 10) / 10,
    peakWhp: 425,
    maxUpgradeWhp: 950,
    peakTorqueLbFt: 490,
    peakTorqueNm: Math.round(490 * LBFT_TO_NM),
    idleRpm: 800,
    peakTorqueRpm: 4000,
    peakPowerRpm: 5000,
    redlineRpm: 6200,
    coolingLoadKw: 115,
    fuelType: 'gasoline_93',
    aspiration: 'naturally_aspirated',
    hasRegenBraking: false,
    builtInBoostMult: 1.0,
    torqueCurve: [
      { rpm: 800,  torquePct: 0.52, whpPct: 0.08 },
      { rpm: 1800, torquePct: 0.72, whpPct: 0.25 },
      { rpm: 3000, torquePct: 0.90, whpPct: 0.52 },
      { rpm: 4000, torquePct: 1.00, whpPct: 0.77 },
      { rpm: 5000, torquePct: 0.94, whpPct: 1.00 },
      { rpm: 5800, torquePct: 0.80, whpPct: 0.94 },
      { rpm: 6200, torquePct: 0.70, whpPct: 0.86 }
    ],
    soundProfile: {
      baseHz: 54,
      harmonics: [1.0, 1.5, 2.0, 2.5, 3.5],
      firingOrder: '1-8-4-3-6-5-7-2',
      turboWhine: 0.0,
      superchargerWhine: 0.0,
      exhaustNote: 'classic_elephant_v8_rumble',
      idleLope: 0.55
    },
    compatibleCategories: ['muscle', 'car', 'truck', 'suv'],
    sandboxSwappable: true,
    description: 'Iconic dual-quad 426 cubic-inch Street Hemi V8 with thunderous mid-range torque and unmistakable big-block rumble.'
  },

  '2jz_gte': {
    id: '2jz_gte',
    name: '2JZ-GTE 3.0L Twin-Turbo Inline-6',
    shortName: '2JZ-GTE I6',
    category: 'tuner',
    layout: 'Inline-6 DOHC',
    cylinders: 6,
    displacementL: 3.0,
    weightLbs: 505,
    weightKg: Math.round(505 * LB_TO_KG * 10) / 10,
    peakWhp: 320,
    maxUpgradeWhp: 1150,
    peakTorqueLbFt: 325,
    peakTorqueNm: Math.round(325 * LBFT_TO_NM),
    idleRpm: 750,
    peakTorqueRpm: 4200,
    peakPowerRpm: 6200,
    redlineRpm: 7600,
    coolingLoadKw: 95,
    fuelType: 'gasoline_93',
    aspiration: 'sequential_twin_turbo',
    hasRegenBraking: false,
    builtInBoostMult: 1.0,
    forcedInductionScaling: {
      na_stock: 1.0,
      single_turbo: 2.15,
      twin_turbo_race: 3.25,
      supercharger_roots: 1.75,
      compound_diesel_turbo: 2.40
    },
    torqueCurve: [
      { rpm: 750,  torquePct: 0.36, whpPct: 0.05 },
      { rpm: 2000, torquePct: 0.54, whpPct: 0.19 },
      { rpm: 3200, torquePct: 0.85, whpPct: 0.48 },
      { rpm: 4200, torquePct: 1.00, whpPct: 0.75 },
      { rpm: 5600, torquePct: 0.95, whpPct: 0.94 },
      { rpm: 6200, torquePct: 0.91, whpPct: 1.00 },
      { rpm: 7200, torquePct: 0.82, whpPct: 0.97 },
      { rpm: 7600, torquePct: 0.74, whpPct: 0.92 }
    ],
    soundProfile: {
      baseHz: 74,
      harmonics: [1.0, 2.0, 3.0, 4.0, 6.0],
      firingOrder: '1-5-3-6-2-4',
      turboWhine: 0.82,
      superchargerWhine: 0.0,
      exhaustNote: 'silky_high_rev_inline6_spool',
      idleLope: 0.12
    },
    compatibleCategories: ['car', 'muscle', 'suv', 'truck'],
    sandboxSwappable: true,
    description: 'Bulletproof cast-iron-block 3.0L inline-6 that makes 320 HP stock and scales cleanly past 1,000 WHP with upgraded turbos — a favorite swap for cars, SUVs, and trucks.'
  },

  ls_v8: {
    id: 'ls_v8',
    name: '6.2L LS3/LS V8',
    shortName: '6.2L LS V8',
    category: 'muscle',
    layout: '90-deg V8 OHV Aluminum',
    cylinders: 8,
    displacementL: 6.2,
    weightLbs: 460,
    weightKg: Math.round(460 * LB_TO_KG * 10) / 10,
    peakWhp: 460,
    maxUpgradeWhp: 980,
    peakTorqueLbFt: 465,
    peakTorqueNm: Math.round(465 * LBFT_TO_NM),
    idleRpm: 700,
    peakTorqueRpm: 4600,
    peakPowerRpm: 6000,
    redlineRpm: 6700,
    coolingLoadKw: 110,
    fuelType: 'gasoline_93',
    aspiration: 'naturally_aspirated',
    hasRegenBraking: false,
    builtInBoostMult: 1.0,
    forcedInductionScaling: {
      na_stock: 1.0,
      single_turbo: 1.65,
      twin_turbo_race: 2.05,
      supercharger_roots: 1.68,
      compound_diesel_turbo: 1.75
    },
    torqueCurve: [
      { rpm: 700,  torquePct: 0.50, whpPct: 0.06 },
      { rpm: 1800, torquePct: 0.76, whpPct: 0.25 },
      { rpm: 3200, torquePct: 0.90, whpPct: 0.53 },
      { rpm: 4600, torquePct: 1.00, whpPct: 0.84 },
      { rpm: 6000, torquePct: 0.90, whpPct: 1.00 },
      { rpm: 6700, torquePct: 0.78, whpPct: 0.94 }
    ],
    soundProfile: {
      baseHz: 58,
      harmonics: [1.0, 1.5, 2.0, 3.0],
      firingOrder: '1-8-7-2-6-5-4-3',
      turboWhine: 0.0,
      superchargerWhine: 0.0,
      exhaustNote: 'crisp_american_pushrod_v8',
      idleLope: 0.30
    },
    compatibleCategories: ['car', 'muscle', 'suv', 'truck'],
    sandboxSwappable: true,
    description: 'Compact, lightweight all-aluminum 6.2L pushrod V8 that fits almost any engine bay and scales easily from 460 HP to 900+ WHP.'
  },

  coyote_v8: {
    id: 'coyote_v8',
    name: '5.0L DOHC Coyote V8',
    shortName: '5.0L Coyote',
    category: 'muscle',
    layout: '90-deg V8 DOHC 32-Valve',
    cylinders: 8,
    displacementL: 5.0,
    weightLbs: 445,
    weightKg: Math.round(445 * LB_TO_KG * 10) / 10,
    peakWhp: 480,
    maxUpgradeWhp: 950,
    peakTorqueLbFt: 420,
    peakTorqueNm: Math.round(420 * LBFT_TO_NM),
    idleRpm: 720,
    peakTorqueRpm: 4900,
    peakPowerRpm: 7000,
    redlineRpm: 7500,
    coolingLoadKw: 112,
    fuelType: 'gasoline_93',
    aspiration: 'naturally_aspirated',
    hasRegenBraking: false,
    builtInBoostMult: 1.0,
    torqueCurve: [
      { rpm: 720,  torquePct: 0.42, whpPct: 0.05 },
      { rpm: 2200, torquePct: 0.68, whpPct: 0.25 },
      { rpm: 3800, torquePct: 0.88, whpPct: 0.56 },
      { rpm: 4900, torquePct: 1.00, whpPct: 0.81 },
      { rpm: 6200, torquePct: 0.94, whpPct: 0.96 },
      { rpm: 7000, torquePct: 0.87, whpPct: 1.00 },
      { rpm: 7500, torquePct: 0.80, whpPct: 0.98 }
    ],
    soundProfile: {
      baseHz: 64,
      harmonics: [1.0, 2.0, 2.5, 3.5, 5.0],
      firingOrder: '1-5-4-8-6-3-7-2',
      turboWhine: 0.0,
      superchargerWhine: 0.0,
      exhaustNote: 'high_revving_dohc_v8_howl',
      idleLope: 0.16
    },
    compatibleCategories: ['car', 'muscle', 'truck', 'suv'],
    sandboxSwappable: true,
    description: 'High-revving 32-valve 5.0L DOHC V8 with variable cam timing and a screaming 7,500 RPM redline.'
  },

  diesel_i6: {
    id: 'diesel_i6',
    name: '15L Big-Rig Turbo-Diesel Inline-6',
    shortName: '15L Rig Diesel',
    category: 'heavy',
    layout: 'Inline-6 Heavy Turbo-Diesel',
    cylinders: 6,
    displacementL: 15.0,
    weightLbs: 2950,
    weightKg: Math.round(2950 * LB_TO_KG * 10) / 10,
    peakWhp: 600,
    maxUpgradeWhp: 1100,
    peakTorqueLbFt: 2050,
    peakTorqueNm: Math.round(2050 * LBFT_TO_NM),
    idleRpm: 600,
    peakTorqueRpm: 1200,
    peakPowerRpm: 1800,
    redlineRpm: 2100,
    coolingLoadKw: 240,
    fuelType: 'diesel',
    aspiration: 'heavy_vgt_turbo',
    hasRegenBraking: false,
    builtInBoostMult: 1.0,
    torqueCurve: [
      { rpm: 600,  torquePct: 0.62, whpPct: 0.24 },
      { rpm: 1000, torquePct: 0.94, whpPct: 0.61 },
      { rpm: 1200, torquePct: 1.00, whpPct: 0.78 },
      { rpm: 1500, torquePct: 0.96, whpPct: 0.93 },
      { rpm: 1800, torquePct: 0.86, whpPct: 1.00 },
      { rpm: 2100, torquePct: 0.68, whpPct: 0.92 }
    ],
    soundProfile: {
      baseHz: 34,
      harmonics: [1.0, 1.5, 2.0, 3.0],
      firingOrder: '1-5-3-6-2-4',
      turboWhine: 0.75,
      superchargerWhine: 0.0,
      exhaustNote: 'thunderous_diesel_jake_brake_stack',
      idleLope: 0.45
    },
    compatibleCategories: ['semi', 'heavy', 'truck'],
    sandboxSwappable: true,
    description: 'Massive 15-liter Class-8 highway tractor inline-6 diesel delivering 2,050 lb-ft of stump-pulling torque at 1,200 RPM.'
  },

  rotary_13b: {
    id: 'rotary_13b',
    name: '13B-REW Twin-Rotor Turbo',
    shortName: '13B Rotary',
    category: 'tuner',
    layout: 'Twin-Rotor Wankel',
    cylinders: 2,
    displacementL: 1.3,
    weightLbs: 285,
    weightKg: Math.round(285 * LB_TO_KG * 10) / 10,
    peakWhp: 280,
    maxUpgradeWhp: 680,
    peakTorqueLbFt: 230,
    peakTorqueNm: Math.round(230 * LBFT_TO_NM),
    idleRpm: 1100,
    peakTorqueRpm: 5500,
    peakPowerRpm: 7800,
    redlineRpm: 9000,
    coolingLoadKw: 125,
    fuelType: 'gasoline_93',
    aspiration: 'sequential_twin_turbo',
    hasRegenBraking: false,
    builtInBoostMult: 1.0,
    forcedInductionScaling: {
      na_stock: 1.0,
      single_turbo: 1.85,
      twin_turbo_race: 2.35,
      supercharger_roots: 1.55,
      compound_diesel_turbo: 1.90
    },
    torqueCurve: [
      { rpm: 1100, torquePct: 0.28, whpPct: 0.04 },
      { rpm: 2500, torquePct: 0.46, whpPct: 0.16 },
      { rpm: 4000, torquePct: 0.78, whpPct: 0.44 },
      { rpm: 5500, torquePct: 1.00, whpPct: 0.77 },
      { rpm: 7000, torquePct: 0.94, whpPct: 0.93 },
      { rpm: 7800, torquePct: 0.90, whpPct: 1.00 },
      { rpm: 9000, torquePct: 0.80, whpPct: 0.97 }
    ],
    soundProfile: {
      baseHz: 118,
      harmonics: [1.0, 2.0, 3.0, 5.0, 7.0],
      firingOrder: '1-2-rotors',
      turboWhine: 0.78,
      superchargerWhine: 0.0,
      exhaustNote: 'brap_brap_9000rpm_rotary_scream',
      idleLope: 0.65
    },
    compatibleCategories: ['car', 'muscle', 'moto', 'pwc'],
    sandboxSwappable: true,
    description: 'Featherweight 285-lb twin-rotor Wankel turbo with a distinctive brap idle and a 9,000 RPM scream — runs hot, so upgrade cooling!'
  },

  ev_dual: {
    id: 'ev_dual',
    name: 'Dual-Motor Performance EV Powertrain',
    shortName: 'Dual-Motor EV',
    category: 'electric',
    layout: 'Dual Permanent-Magnet AC Motors + Pack',
    cylinders: 0,
    displacementL: 0.0,
    weightLbs: 980,
    weightKg: Math.round(980 * LB_TO_KG * 10) / 10,
    peakWhp: 1020,
    maxUpgradeWhp: 1350,
    peakTorqueLbFt: 1050,
    peakTorqueNm: Math.round(1050 * LBFT_TO_NM),
    idleRpm: 0,
    peakTorqueRpm: 0,
    peakPowerRpm: 8500,
    redlineRpm: 18000,
    coolingLoadKw: 85,
    fuelType: 'electric',
    aspiration: 'electric',
    hasRegenBraking: true,
    builtInBoostMult: 1.0,
    torqueCurve: [
      { rpm: 0,     torquePct: 1.00, whpPct: 0.00 },
      { rpm: 1500,  torquePct: 1.00, whpPct: 0.28 },
      { rpm: 4000,  torquePct: 1.00, whpPct: 0.74 },
      { rpm: 6500,  torquePct: 0.88, whpPct: 0.96 },
      { rpm: 8500,  torquePct: 0.72, whpPct: 1.00 },
      { rpm: 13000, torquePct: 0.48, whpPct: 0.95 },
      { rpm: 18000, torquePct: 0.34, whpPct: 0.88 }
    ],
    soundProfile: {
      baseHz: 240,
      harmonics: [1.0, 2.0, 4.0],
      firingOrder: '3-phase-inverter',
      turboWhine: 0.0,
      superchargerWhine: 0.42,
      exhaustNote: 'futuristic_electric_inverter_whine',
      idleLope: 0.0
    },
    compatibleCategories: ['car', 'suv', 'truck', 'muscle'],
    sandboxSwappable: true,
    description: '1,020 HP dual-motor EV drive unit with 100% instant torque from 0 RPM, low center-of-gravity battery ballast, and regenerative braking.'
  },

  marine_v8_57: {
    id: 'marine_v8_57',
    name: 'Marine 5.7L V8 Inboard/Sterndrive',
    shortName: 'Marine 5.7 V8',
    category: 'marine',
    layout: '90-deg V8 Raw-Water Cooled',
    cylinders: 8,
    displacementL: 5.7,
    weightLbs: 860,
    weightKg: Math.round(860 * LB_TO_KG * 10) / 10,
    peakWhp: 350,
    maxUpgradeWhp: 620,
    peakTorqueLbFt: 410,
    peakTorqueNm: Math.round(410 * LBFT_TO_NM),
    idleRpm: 650,
    peakTorqueRpm: 3800,
    peakPowerRpm: 5000,
    redlineRpm: 5400,
    coolingLoadKw: 105,
    fuelType: 'marine_gas',
    aspiration: 'naturally_aspirated',
    hasRegenBraking: false,
    builtInBoostMult: 1.0,
    torqueCurve: [
      { rpm: 650,  torquePct: 0.56, whpPct: 0.09 },
      { rpm: 1800, torquePct: 0.80, whpPct: 0.36 },
      { rpm: 3000, torquePct: 0.94, whpPct: 0.70 },
      { rpm: 3800, torquePct: 1.00, whpPct: 0.90 },
      { rpm: 5000, torquePct: 0.88, whpPct: 1.00 },
      { rpm: 5400, torquePct: 0.78, whpPct: 0.94 }
    ],
    soundProfile: {
      baseHz: 52,
      harmonics: [1.0, 1.5, 2.0, 3.0],
      firingOrder: '1-8-4-3-6-5-7-2',
      turboWhine: 0.0,
      superchargerWhine: 0.0,
      exhaustNote: 'wet_thru_hull_marine_v8_burble',
      idleLope: 0.28
    },
    compatibleCategories: ['boat', 'pwc'],
    sandboxSwappable: true,
    description: 'Corrosion-resistant 5.7L marine V8 with water-jacketed exhaust manifolds and continuous-duty torque for speedboats and cruisers.'
  },

  marine_diesel_v12: {
    id: 'marine_diesel_v12',
    name: 'Heavy Marine V12 Twin-Turbo Diesel',
    shortName: 'Marine V12 Diesel',
    category: 'marine_heavy',
    layout: '60-deg V12 Twin-Turbo Diesel',
    cylinders: 12,
    displacementL: 32.0,
    weightLbs: 6850,
    weightKg: Math.round(6850 * LB_TO_KG * 10) / 10,
    peakWhp: 2400,
    maxUpgradeWhp: 3400,
    peakTorqueLbFt: 6200,
    peakTorqueNm: Math.round(6200 * LBFT_TO_NM),
    idleRpm: 500,
    peakTorqueRpm: 1400,
    peakPowerRpm: 2100,
    redlineRpm: 2350,
    coolingLoadKw: 580,
    fuelType: 'marine_diesel',
    aspiration: 'twin_turbo_aftercooled',
    hasRegenBraking: false,
    builtInBoostMult: 1.0,
    torqueCurve: [
      { rpm: 500,  torquePct: 0.58, whpPct: 0.14 },
      { rpm: 1000, torquePct: 0.88, whpPct: 0.43 },
      { rpm: 1400, torquePct: 1.00, whpPct: 0.69 },
      { rpm: 1800, torquePct: 0.96, whpPct: 0.88 },
      { rpm: 2100, torquePct: 0.90, whpPct: 1.00 },
      { rpm: 2350, torquePct: 0.78, whpPct: 0.94 }
    ],
    soundProfile: {
      baseHz: 28,
      harmonics: [1.0, 1.5, 2.0, 2.5, 3.0],
      firingOrder: 'V12-balanced',
      turboWhine: 0.68,
      superchargerWhine: 0.0,
      exhaustNote: 'deep_ocean_ship_engine_room_thrum',
      idleLope: 0.22
    },
    compatibleCategories: ['ship', 'boat'],
    sandboxSwappable: true,
    description: '32-liter commercial marine V12 twin-turbo diesel pushing 2,400 HP and 6,200 lb-ft continuously for yachts, trawlers, and ships.'
  },

  jet_turbine_tf: {
    id: 'jet_turbine_tf',
    name: 'High-Bypass Jet Turbine / Turboshaft',
    shortName: 'Jet Turbine',
    category: 'aviation',
    layout: 'Axial-Flow Gas Turbine',
    cylinders: 0,
    displacementL: 0.0,
    weightLbs: 920,
    weightKg: Math.round(920 * LB_TO_KG * 10) / 10,
    peakWhp: 3800,
    maxUpgradeWhp: 5200,
    peakTorqueLbFt: 1480,
    peakTorqueNm: Math.round(1480 * LBFT_TO_NM),
    idleRpm: 5200,
    peakTorqueRpm: 11500,
    peakPowerRpm: 14200,
    redlineRpm: 15500,
    coolingLoadKw: 340,
    fuelType: 'jet_a',
    aspiration: 'axial_compressor',
    hasRegenBraking: false,
    builtInBoostMult: 1.0,
    torqueCurve: [
      { rpm: 5200,  torquePct: 0.28, whpPct: 0.10 },
      { rpm: 8000,  torquePct: 0.56, whpPct: 0.31 },
      { rpm: 10000, torquePct: 0.85, whpPct: 0.59 },
      { rpm: 11500, torquePct: 1.00, whpPct: 0.80 },
      { rpm: 13200, torquePct: 0.96, whpPct: 0.94 },
      { rpm: 14200, torquePct: 0.93, whpPct: 1.00 },
      { rpm: 15500, torquePct: 0.86, whpPct: 0.98 }
    ],
    soundProfile: {
      baseHz: 420,
      harmonics: [1.0, 2.0, 3.0, 5.0],
      firingOrder: 'continuous_combustion',
      turboWhine: 1.0,
      superchargerWhine: 0.0,
      exhaustNote: 'jet_turbine_spool_and_afterburner_roar',
      idleLope: 0.0
    },
    compatibleCategories: ['aircraft'],
    sandboxSwappable: true,
    description: '3,800 SHP aviation gas turbine spinning past 15,000 RPM — powers jets and helicopters, or creates absurdly fast Sandbox hydroplanes and cars.'
  }
};

function sampleTorqueCurve(engineId, rpm, boostMult) {
  var eng = ENGINES[engineId] || ENGINES.ls_v8;
  var curve = eng.torqueCurve;
  var mult = (typeof boostMult === 'number' && isFinite(boostMult) && boostMult > 0) ? boostMult : 1.0;
  var r = (typeof rpm === 'number' && isFinite(rpm)) ? rpm : eng.idleRpm;
  if (r < 0) r = 0;

  var torquePct = 0;
  var whpPct = 0;
  if (r <= curve[0].rpm) {
    torquePct = curve[0].torquePct;
    whpPct = curve[0].whpPct;
  } else if (r >= curve[curve.length - 1].rpm) {
    var last = curve[curve.length - 1];
    // Soft rev-limiter roll-off past redline
    var over = (r - last.rpm) / Math.max(500, eng.redlineRpm * 0.1);
    var falloff = Math.max(0.15, 1.0 - over * 0.65);
    torquePct = last.torquePct * falloff;
    whpPct = last.whpPct * falloff;
  } else {
    for (var i = 0; i < curve.length - 1; i++) {
      var a = curve[i];
      var b = curve[i + 1];
      if (r >= a.rpm && r <= b.rpm) {
        var span = Math.max(1, b.rpm - a.rpm);
        var t = (r - a.rpm) / span;
        torquePct = a.torquePct + (b.torquePct - a.torquePct) * t;
        whpPct = a.whpPct + (b.whpPct - a.whpPct) * t;
        break;
      }
    }
  }

  var torqueLbFt = eng.peakTorqueLbFt * torquePct * mult;
  var whp = eng.peakWhp * whpPct * mult;
  return {
    engineId: eng.id,
    rpm: r,
    torquePct: Math.round(torquePct * 1000) / 1000,
    whpPct: Math.round(whpPct * 1000) / 1000,
    torqueLbFt: Math.round(torqueLbFt * 10) / 10,
    torqueNm: Math.round(torqueLbFt * LBFT_TO_NM * 10) / 10,
    whp: Math.round(whp * 10) / 10
  };
}

/* === parts.js === */
// Swappable Parts Catalog & Critical Part Removal Rules
var PARTS = {
  transmission: {
    drag_4spd: {
      id: 'drag_4spd',
      slot: 'transmission',
      name: '4-Speed Built Drag Automatic (TH400/Powerglide)',
      weightLbs: 155,
      weightKg: 70.3,
      gears: 4,
      gearRatios: [2.48, 1.48, 1.00, 0.78],
      finalDrive: 3.73,
      shiftTimeSec: 0.08,
      maxTorqueLbFt: 2000,
      drivetrainLossPct: 0.14,
      launchBonus: 1.18,
      description: 'Transbrake-equipped 4-speed drag automatic built to hold 1,550+ WHP launches.'
    },
    manual_6spd: {
      id: 'manual_6spd',
      slot: 'transmission',
      name: '6-Speed Close-Ratio Manual (Tremec T56)',
      weightLbs: 138,
      weightKg: 62.6,
      gears: 6,
      gearRatios: [2.66, 1.78, 1.30, 1.00, 0.74, 0.50],
      finalDrive: 3.73,
      shiftTimeSec: 0.22,
      maxTorqueLbFt: 1100,
      drivetrainLossPct: 0.12,
      launchBonus: 1.04,
      description: 'Crisp mechanical 6-speed manual for street, drift, and road-course driving.'
    },
    auto_8spd: {
      id: 'auto_8spd',
      slot: 'transmission',
      name: '8-Speed Performance Dual-Clutch / Auto',
      weightLbs: 185,
      weightKg: 83.9,
      gears: 8,
      gearRatios: [4.71, 3.14, 2.11, 1.67, 1.29, 1.00, 0.84, 0.67],
      finalDrive: 3.23,
      shiftTimeSec: 0.06,
      maxTorqueLbFt: 1250,
      drivetrainLossPct: 0.11,
      launchBonus: 1.12,
      description: 'Lightning-fast 8-speed automatic keeping the engine in its powerband.'
    },
    semi_18spd: {
      id: 'semi_18spd',
      slot: 'transmission',
      name: '18-Speed Eaton-Fuller Heavy Commercial',
      weightLbs: 710,
      weightKg: 322.1,
      gears: 18,
      gearRatios: [14.40, 12.29, 8.56, 7.30, 6.05, 5.16, 4.38, 3.74, 3.20, 2.73, 2.29, 1.95, 1.62, 1.38, 1.17, 1.00, 0.86, 0.73],
      finalDrive: 3.55,
      shiftTimeSec: 0.45,
      maxTorqueLbFt: 2450,
      drivetrainLossPct: 0.15,
      launchBonus: 1.00,
      description: 'Heavy-duty 18-speed splitter gearbox engineered for 80,000-lb semi loads and 2,050+ lb-ft diesel torque.'
    },
    ev_direct: {
      id: 'ev_direct',
      slot: 'transmission',
      name: 'Single-Speed Direct-Drive EV Reduction Gear',
      weightLbs: 62,
      weightKg: 28.1,
      gears: 1,
      gearRatios: [9.0],
      finalDrive: 1.0,
      shiftTimeSec: 0.0,
      maxTorqueLbFt: 1600,
      drivetrainLossPct: 0.06,
      launchBonus: 1.22,
      description: 'Zero-shift single-speed helical reduction drive for instant electric torque.'
    },
    marine_drive: {
      id: 'marine_drive',
      slot: 'transmission',
      name: 'Marine Jet-Drive / Reversing Reduction Gear',
      weightLbs: 195,
      weightKg: 88.5,
      gears: 2,
      gearRatios: [1.95, 1.45],
      finalDrive: 1.0,
      shiftTimeSec: 0.35,
      maxTorqueLbFt: 7000,
      drivetrainLossPct: 0.16,
      launchBonus: 1.00,
      description: 'Heavy marine reduction gearbox & impeller/prop drive for boats, jet skis, and ships.'
    }
  },

  forced_induction: {
    na_stock: {
      id: 'na_stock',
      slot: 'forced_induction',
      name: 'Stock / Factory Induction',
      weightLbs: 0,
      weightKg: 0,
      whpMultiplier: 1.0,
      torqueMultiplier: 1.0,
      spoolLagSec: 0.0,
      extraCoolingLoadKw: 0,
      boostPsi: 0,
      description: 'Factory intake or built-in stock engine induction with zero added weight.'
    },
    single_turbo: {
      id: 'single_turbo',
      slot: 'forced_induction',
      name: 'Single Street Ball-Bearing Turbo Kit (18 psi)',
      weightLbs: 58,
      weightKg: 26.3,
      whpMultiplier: 1.48,
      torqueMultiplier: 1.44,
      spoolLagSec: 0.45,
      extraCoolingLoadKw: 48,
      boostPsi: 18,
      description: 'Responsive ball-bearing single turbo + front-mount intercooler for strong street power.'
    },
    twin_turbo_race: {
      id: 'twin_turbo_race',
      slot: 'forced_induction',
      name: 'Twin-Turbo Race Kit + Intercooler (30 psi)',
      weightLbs: 96,
      weightKg: 43.5,
      whpMultiplier: 1.95,
      torqueMultiplier: 1.85,
      spoolLagSec: 0.65,
      extraCoolingLoadKw: 95,
      boostPsi: 30,
      description: 'High-boost twin-turbo race setup pushing 2JZ/LS/Hemi builds into 1,000–2,000+ WHP territory.'
    },
    supercharger_roots: {
      id: 'supercharger_roots',
      slot: 'forced_induction',
      name: 'Roots / Whipple Positive-Displacement Supercharger',
      weightLbs: 84,
      weightKg: 38.1,
      whpMultiplier: 1.52,
      torqueMultiplier: 1.58,
      spoolLagSec: 0.05,
      extraCoolingLoadKw: 62,
      boostPsi: 14,
      description: 'Belt-driven blower with instant throttle response, huge low-end torque, and classic whine.'
    },
    compound_diesel_turbo: {
      id: 'compound_diesel_turbo',
      slot: 'forced_induction',
      name: 'Compound Twin-Stage Heavy Diesel Turbo (55 psi)',
      weightLbs: 145,
      weightKg: 65.8,
      whpMultiplier: 1.65,
      torqueMultiplier: 1.72,
      spoolLagSec: 0.50,
      extraCoolingLoadKw: 110,
      boostPsi: 55,
      description: 'Two-stage compound turbocharging built for big-rig and pulling diesel torque.'
    }
  },

  cooling: {
    rad_stock: {
      id: 'rad_stock',
      slot: 'cooling',
      name: 'Stock OEM Radiator & Fan',
      weightLbs: 28,
      weightKg: 12.7,
      coolingCapacityKw: 135,
      description: 'Factory single-core radiator sized for stock street power.'
    },
    rad_aluminum: {
      id: 'rad_aluminum',
      slot: 'cooling',
      name: 'Dual-Core TIG-Welded Aluminum Radiator',
      weightLbs: 34,
      weightKg: 15.4,
      coolingCapacityKw: 220,
      description: 'High-flow dual-core aluminum radiator with electric fans for upgraded street builds.'
    },
    rad_race_triple: {
      id: 'rad_race_triple',
      slot: 'cooling',
      name: 'Triple-Pass Race Radiator + Oil Cooler',
      weightLbs: 48,
      weightKg: 21.8,
      coolingCapacityKw: 380,
      description: 'Track & 1,550 WHP drag cooling package with external engine & transmission oil coolers.'
    },
    rad_semi_hd: {
      id: 'rad_semi_hd',
      slot: 'cooling',
      name: 'Heavy-Duty Class-8 Semi Cooling Stack',
      weightLbs: 165,
      weightKg: 74.8,
      coolingCapacityKw: 460,
      description: 'Massive commercial charge-air cooler and radiator stack for sustained 80,000-lb hill climbs.'
    },
    rad_marine_hx: {
      id: 'rad_marine_hx',
      slot: 'cooling',
      name: 'Marine Raw-Water Heat Exchanger',
      weightLbs: 64,
      weightKg: 29.0,
      coolingCapacityKw: 650,
      description: 'Closed-loop seawater heat exchanger providing huge continuous marine cooling.'
    },
    none: {
      id: 'none',
      slot: 'cooling',
      name: 'REMOVED (No Radiator)',
      weightLbs: 0,
      weightKg: 0,
      coolingCapacityKw: 8,
      removed: true,
      description: 'Radiator removed! Engine has almost no heat rejection and will rapidly overheat and seize.'
    }
  },

  brakes: {
    brakes_stock: {
      id: 'brakes_stock',
      slot: 'brakes',
      name: 'Stock Iron Disc/Drum Brakes',
      weightLbs: 68,
      weightKg: 30.8,
      brakingG: 0.92,
      fadeResistance: 0.65,
      wearRateMult: 1.0,
      description: 'Standard street iron rotors and organic pads.'
    },
    brakes_slotted: {
      id: 'brakes_slotted',
      slot: 'brakes',
      name: 'Drilled & Slotted 6-Piston Performance Brakes',
      weightLbs: 76,
      weightKg: 34.5,
      brakingG: 1.18,
      fadeResistance: 0.85,
      wearRateMult: 0.85,
      description: 'Bite-heavy multi-piston calipers with slotted rotors for spirited street and track stops.'
    },
    brakes_carbon_ceramic: {
      id: 'brakes_carbon_ceramic',
      slot: 'brakes',
      name: 'Carbon-Ceramic Race Brake Kit',
      weightLbs: 46,
      weightKg: 20.9,
      brakingG: 1.42,
      fadeResistance: 0.98,
      wearRateMult: 0.45,
      description: 'Ultra-light unsprung carbon-ceramic rotors with near-zero fade under extreme braking.'
    },
    brakes_air_semi: {
      id: 'brakes_air_semi',
      slot: 'brakes',
      name: 'Heavy Commercial Air-Brake System + Jake Brake',
      weightLbs: 340,
      weightKg: 154.2,
      brakingG: 0.62,
      fadeResistance: 0.88,
      wearRateMult: 0.70,
      description: 'Fail-safe spring-applied air brakes and engine retarder built for commercial semis.'
    },
    none: {
      id: 'none',
      slot: 'brakes',
      name: 'REMOVED (No Service Brakes)',
      weightLbs: 0,
      weightKg: 0,
      brakingG: 0.06,
      fadeResistance: 0.0,
      wearRateMult: 0.0,
      removed: true,
      description: 'Brakes removed! Zero hydraulic stopping power — only coasting and engine braking remain.'
    }
  },

  suspension: {
    susp_stock: {
      id: 'susp_stock',
      slot: 'suspension',
      name: 'Stock Factory Suspension',
      weightLbs: 95,
      weightKg: 43.1,
      cogDeltaM: 0.0,
      rollStiffnessMult: 1.0,
      offroadCompliance: 0.55,
      launchSquatBonus: 1.0,
      description: 'Balanced factory springs and dampers.'
    },
    susp_coilovers: {
      id: 'susp_coilovers',
      slot: 'suspension',
      name: 'Adjustable Track Coilovers + Sway Bars',
      weightLbs: 78,
      weightKg: 35.4,
      cogDeltaM: -0.065,
      rollStiffnessMult: 1.42,
      offroadCompliance: 0.35,
      launchSquatBonus: 1.04,
      description: 'Lowers center of gravity, sharpens turn-in, and cuts body roll.'
    },
    susp_heavy_duty: {
      id: 'susp_heavy_duty',
      slot: 'suspension',
      name: 'Heavy-Duty Tow / Semi Air-Ride & Leaf Springs',
      weightLbs: 280,
      weightKg: 127.0,
      cogDeltaM: 0.04,
      rollStiffnessMult: 1.15,
      offroadCompliance: 0.65,
      launchSquatBonus: 0.96,
      description: 'Load-leveling commercial suspension rated for heavy trailers and cargo.'
    },
    susp_offroad: {
      id: 'susp_offroad',
      slot: 'suspension',
      name: 'Long-Travel Off-Road Bypass Shocks (+4" Lift)',
      weightLbs: 135,
      weightKg: 61.2,
      cogDeltaM: 0.11,
      rollStiffnessMult: 0.78,
      offroadCompliance: 1.0,
      launchSquatBonus: 0.95,
      description: 'High-clearance desert & trail suspension — soaks up bumps but raises rollover CoG.'
    },
    susp_drag: {
      id: 'susp_drag',
      slot: 'suspension',
      name: '4-Link Drag Launch Suspension + Wheelie Bars',
      weightLbs: 88,
      weightKg: 39.9,
      cogDeltaM: -0.04,
      rollStiffnessMult: 0.92,
      offroadCompliance: 0.25,
      launchSquatBonus: 1.24,
      description: 'Tuned weight transfer to plant the rear tires on hard 1,550 WHP drag launches.'
    }
  },

  tires: {
    tires_street: {
      id: 'tires_street',
      slot: 'tires',
      name: 'All-Season Street Radial Tires',
      weightLbs: 112,
      weightKg: 50.8,
      grip: { dry: 1.00, rain: 0.82, snow: 0.56, gravel: 0.62 },
      wearRateMult: 0.80,
      burnoutSlipThreshold: 0.85,
      description: 'Predictable daily-driver tires with solid wet traction and long tread life.'
    },
    tires_drag_slick: {
      id: 'tires_drag_slick',
      slot: 'tires',
      name: 'Wrinkle-Wall Drag Slicks (315mm)',
      weightLbs: 118,
      weightKg: 53.5,
      grip: { dry: 1.48, rain: 0.34, snow: 0.18, gravel: 0.38 },
      wearRateMult: 2.10,
      burnoutSlipThreshold: 1.15,
      description: 'Sticky soft-compound slicks for maximum dry straight-line hook — treacherous in rain or snow.'
    },
    tires_drift: {
      id: 'tires_drift',
      slot: 'tires',
      name: 'High-Smoke Drift Compound Tires',
      weightLbs: 108,
      weightKg: 49.0,
      grip: { dry: 0.84, rain: 0.68, snow: 0.42, gravel: 0.58 },
      wearRateMult: 1.65,
      burnoutSlipThreshold: 0.62,
      description: 'Progressive breakaway compound designed for effortless donuts, burnouts, and angle slides.'
    },
    tires_offroad: {
      id: 'tires_offroad',
      slot: 'tires',
      name: '35" Mud-Terrain / All-Terrain Knobby Tires',
      weightLbs: 185,
      weightKg: 83.9,
      grip: { dry: 0.86, rain: 0.78, snow: 0.82, gravel: 1.08 },
      wearRateMult: 0.90,
      burnoutSlipThreshold: 0.88,
      description: 'Deep-lug tread built for gravel, mud, and snow at the expense of crisp tarmac cornering.'
    },
    tires_semi: {
      id: 'tires_semi',
      slot: 'tires',
      name: 'Commercial 22.5" Steer & Dual Drive Tires',
      weightLbs: 1120,
      weightKg: 508.0,
      grip: { dry: 0.78, rain: 0.64, snow: 0.48, gravel: 0.56 },
      wearRateMult: 0.45,
      burnoutSlipThreshold: 1.10,
      description: 'Heavy load-rated commercial truck tires built for hundreds of thousands of highway miles.'
    }
  },

  weight_reduction: {
    wr_none: {
      id: 'wr_none',
      slot: 'weight_reduction',
      name: 'Full Factory Interior & Trim',
      weightDeltaLbs: 0,
      weightDeltaKg: 0,
      cogDeltaM: 0,
      crashProtectionMult: 1.0,
      description: 'All factory seats, spare tire, bumpers, and sound deadening intact.'
    },
    wr_remove_spare: {
      id: 'wr_remove_spare',
      slot: 'weight_reduction',
      name: 'Remove Spare Tire & Jack (-45 lbs)',
      weightDeltaLbs: -45,
      weightDeltaKg: -20.4,
      cogDeltaM: -0.005,
      crashProtectionMult: 1.0,
      description: 'Quick 45-lb savings, but leaves you without a spare if you get a flat.'
    },
    wr_remove_rear_seats: {
      id: 'wr_remove_rear_seats',
      slot: 'weight_reduction',
      name: 'Rear Seat & Trunk Carpet Delete (-95 lbs)',
      weightDeltaLbs: -95,
      weightDeltaKg: -43.1,
      cogDeltaM: -0.012,
      crashProtectionMult: 0.98,
      description: 'Strips rear bench and trunk lining for noticeable acceleration gains.'
    },
    wr_remove_bumper: {
      id: 'wr_remove_bumper',
      slot: 'weight_reduction',
      name: 'Front/Rear Bumper & Crash Beam Delete (-120 lbs)',
      weightDeltaLbs: -120,
      weightDeltaKg: -54.4,
      cogDeltaM: -0.010,
      crashProtectionMult: 0.62,
      description: 'Cuts overhang weight for drag racing, but significantly reduces crash impact absorption.'
    },
    wr_carbon_hood: {
      id: 'wr_carbon_hood',
      slot: 'weight_reduction',
      name: 'Carbon-Fiber Hood & Trunk Lid (-65 lbs)',
      weightDeltaLbs: -65,
      weightDeltaKg: -29.5,
      cogDeltaM: -0.022,
      crashProtectionMult: 0.96,
      description: 'Drops high-mounted nose weight, lowering center of gravity while keeping safety intact.'
    },
    wr_full_strip: {
      id: 'wr_full_strip',
      slot: 'weight_reduction',
      name: 'Full Race Strip (Seats, Spare, AC, Sound Deadening, Carbon Hood: -310 lbs)',
      weightDeltaLbs: -310,
      weightDeltaKg: -140.6,
      cogDeltaM: -0.030,
      crashProtectionMult: 0.80,
      description: 'Maximum legal track weight reduction — huge power-to-weight jump with harsher cabin noise.'
    }
  }
};

var PART_REMOVAL_RULES = {
  cooling: {
    slot: 'cooling',
    partName: 'Radiator & Cooling System',
    critical: true,
    confirmTitle: 'Are you sure you want to remove the Radiator?',
    warning: 'Are you sure? Removing the radiator eliminates almost all engine heat rejection. In real life, coolant boils over and the engine will rapidly overheat and seize within 30 to 60 seconds under load.',
    consequences: {
      coolingCapacityPct: 0.06,
      overheatTimeSec: 40,
      engineWearMultiplier: 8.5,
      riskLevel: 'critical'
    },
    recommendedAlternatives: ['rad_aluminum', 'rad_race_triple', 'rad_marine_hx']
  },
  brakes: {
    slot: 'brakes',
    partName: 'Service Brake System',
    critical: true,
    confirmTitle: 'Are you sure you want to remove the Brakes?',
    warning: 'Are you sure? Removing the brakes eliminates hydraulic stopping power completely. You will only be able to slow down by coasting and downshifting (engine braking), making high-speed stops nearly impossible.',
    consequences: {
      brakingG: 0.06,
      stoppingDistanceMultiplier: 14.0,
      riskLevel: 'critical'
    },
    recommendedAlternatives: ['brakes_carbon_ceramic', 'brakes_slotted', 'brakes_stock']
  },
  transmission: {
    slot: 'transmission',
    partName: 'Transmission / Gearbox',
    critical: true,
    confirmTitle: 'Are you sure you want to remove the Transmission?',
    warning: 'Are you sure? Without a transmission, engine power cannot reach the wheels or propeller — the vehicle will rev in place and cannot move under its own power.',
    consequences: {
      propulsionEnabled: false,
      riskLevel: 'critical'
    },
    recommendedAlternatives: ['ev_direct', 'manual_6spd', 'drag_4spd']
  },
  engine: {
    slot: 'engine',
    partName: 'Engine / Powertrain',
    critical: true,
    confirmTitle: 'Are you sure you want to remove the Engine?',
    warning: 'Are you sure? Removing the engine turns the vehicle into an unpowered rolling shell with no propulsion, power steering, or brake vacuum assist.',
    consequences: {
      propulsionEnabled: false,
      riskLevel: 'critical'
    },
    recommendedAlternatives: ['rotary_13b', 'ls_v8', '2jz_gte']
  },
  tires: {
    slot: 'tires',
    partName: 'Tires',
    critical: true,
    confirmTitle: 'Are you sure you want to remove the Tires?',
    warning: 'Are you sure? Driving on bare metal rims destroys traction, sparks violently, ruins the wheels, and makes steering and braking dangerously unpredictable.',
    consequences: {
      gripMultiplier: 0.15,
      suspensionWearMultiplier: 6.0,
      riskLevel: 'critical'
    },
    recommendedAlternatives: ['tires_street', 'tires_drag_slick', 'tires_offroad']
  },
  suspension: {
    slot: 'suspension',
    partName: 'Suspension Springs & Dampers',
    critical: true,
    confirmTitle: 'Are you sure you want to remove the Suspension?',
    warning: 'Are you sure? Without springs and shocks, the chassis slams onto the bump stops, tires bounce off the road over every bump, and handling becomes erratic.',
    consequences: {
      gripMultiplier: 0.55,
      rolloverRiskMultiplier: 1.6,
      riskLevel: 'critical'
    },
    recommendedAlternatives: ['susp_coilovers', 'susp_drag', 'susp_stock']
  },
  forced_induction: {
    slot: 'forced_induction',
    partName: 'Forced Induction (Turbo / Supercharger)',
    critical: false,
    confirmTitle: 'Remove aftermarket turbo or supercharger?',
    warning: 'Are you sure? Returning to naturally aspirated / stock induction lowers peak horsepower and torque, but reduces heat load, cuts weight slightly, and improves engine longevity.',
    consequences: {
      whpMultiplier: 1.0,
      coolingLoadReduction: true,
      riskLevel: 'low'
    },
    recommendedAlternatives: ['na_stock', 'single_turbo', 'supercharger_roots']
  },
  weight_reduction: {
    slot: 'weight_reduction',
    partName: 'Factory Interior / Trim',
    critical: false,
    confirmTitle: 'Strip factory weight-reduction components?',
    warning: 'Are you sure? Removing bumpers reduces crash protection, and removing the spare tire leaves you stranded if you get a flat — though the vehicle accelerates and brakes faster.',
    consequences: {
      crashProtectionMult: 0.80,
      spareTireAvailable: false,
      riskLevel: 'moderate'
    },
    recommendedAlternatives: ['wr_carbon_hood', 'wr_remove_rear_seats', 'wr_none']
  },
  front_bumper: {
    slot: 'front_bumper',
    partName: 'Front Bumper & Crash Beam',
    critical: false,
    confirmTitle: 'Are you sure you want to remove the Front Bumper?',
    warning: 'Are you sure? Removing the bumper and crash beam saves weight, but exposes the radiator directly to frontal impacts and lowers crash safety.',
    consequences: {
      crashProtectionMult: 0.62,
      radiatorExposureMult: 2.2,
      riskLevel: 'moderate'
    },
    recommendedAlternatives: ['wr_carbon_hood', 'wr_none']
  },
  spare_tire: {
    slot: 'spare_tire',
    partName: 'Spare Tire & Jack',
    critical: false,
    confirmTitle: 'Are you sure you want to remove the Spare Tire?',
    warning: 'Are you sure? Removing the spare tire saves ~45 lbs, but you will not be able to swap a flat tire on the roadside without a tow.',
    consequences: {
      spareTireAvailable: false,
      weightDeltaLbs: -45,
      riskLevel: 'low'
    },
    recommendedAlternatives: ['wr_carbon_hood', 'wr_remove_rear_seats']
  }
};

function getPartRemovalRule(slot) {
  return PART_REMOVAL_RULES[slot] || {
    slot: String(slot || 'unknown'),
    partName: String(slot || 'Unknown Part'),
    critical: false,
    confirmTitle: 'Are you sure you want to remove this part?',
    warning: 'Are you sure? Removing vehicle components alters weight balance and real-world behavior.',
    consequences: { riskLevel: 'low' },
    recommendedAlternatives: []
  };
}

/* === parts_v11.js === */
// v1.1.0 Expansion: 7 Additional Real Performance Part Slots (Total: 14 Slots)
PARTS.camshaft = {
  cam_stock: {
    id: 'cam_stock',
    slot: 'camshaft',
    name: 'Stock Factory Camshaft',
    weightLbs: 0,
    weightKg: 0,
    redlineBonusRpm: 0,
    peakShiftRpm: 0,
    lowEndMult: 1.00,
    midRangeMult: 1.00,
    topEndMult: 1.00,
    extraCoolingLoadKw: 0,
    wearRateMult: 1.00,
    idleLopeBonus: 0.0,
    description: 'Factory cam profile tuned for smooth street idle and broad everyday drivability.'
  },
  cam_street: {
    id: 'cam_street',
    slot: 'camshaft',
    name: 'Street Performance Camshaft (+500 RPM)',
    weightLbs: 0,
    weightKg: 0,
    redlineBonusRpm: 500,
    peakShiftRpm: 420,
    lowEndMult: 0.96,
    midRangeMult: 1.06,
    topEndMult: 1.10,
    extraCoolingLoadKw: 12,
    wearRateMult: 1.12,
    idleLopeBonus: 0.22,
    description: 'Modest low-end trade for stronger mid-range and top-end pull, +500 RPM redline, and a crisp lopey idle.'
  },
  cam_race: {
    id: 'cam_race',
    slot: 'camshaft',
    name: 'High-RPM Solid-Roller Race Cam (+1,100 RPM)',
    weightLbs: -2,
    weightKg: -0.9,
    redlineBonusRpm: 1100,
    peakShiftRpm: 880,
    lowEndMult: 0.88,
    midRangeMult: 1.05,
    topEndMult: 1.20,
    extraCoolingLoadKw: 28,
    wearRateMult: 1.35,
    idleLopeBonus: 0.45,
    description: 'Aggressive long-duration race cam shifting torque peak high into the RPM band with +1,100 RPM redline and heavy top-end breathing.'
  }
};

PARTS.intake = {
  intake_stock: {
    id: 'intake_stock',
    slot: 'intake',
    name: 'Stock Factory Airbox & Manifold',
    weightLbs: 0,
    weightKg: 0,
    midMult: 1.00,
    topEndMult: 1.00,
    throttleResponseMult: 1.00,
    description: 'Quiet OEM airbox and intake plenum.'
  },
  intake_cai: {
    id: 'intake_cai',
    slot: 'intake',
    name: 'Cold-Air Intake (CAI)',
    weightLbs: -6,
    weightKg: -2.7,
    midMult: 1.02,
    topEndMult: 1.04,
    throttleResponseMult: 1.08,
    description: 'Low-restriction cold-air ducting for crisper throttle and +4% high-RPM breathing.'
  },
  intake_itb: {
    id: 'intake_itb',
    slot: 'intake',
    name: 'Individual Throttle Bodies (ITBs)',
    weightLbs: -4,
    weightKg: -1.8,
    midMult: 1.04,
    topEndMult: 1.08,
    throttleResponseMult: 1.20,
    description: 'Dedicated butterfly per cylinder for razor-sharp response, +8% top-end breathing, and an iconic induction bark.'
  },
  intake_shaker: {
    id: 'intake_shaker',
    slot: 'intake',
    name: 'Big-Block Shaker Hood Scoop (Ram-Air)',
    weightLbs: 8,
    weightKg: 3.6,
    midMult: 1.05,
    topEndMult: 1.07,
    throttleResponseMult: 1.12,
    description: "Engine-mounted ram-air shaker scoop delivering +7% mid/top-end breathing and iconic 1970 Hemi 'Cuda style."
  }
};

PARTS.exhaust = {
  exhaust_stock: {
    id: 'exhaust_stock',
    slot: 'exhaust',
    name: 'Stock Muffler & Catalytic Converters',
    weightLbs: 0,
    weightKg: 0,
    torqueMult: 1.00,
    topEndMult: 1.00,
    extraCoolingLoadKw: 0,
    wearRateMult: 1.00,
    description: 'Factory emissions-compliant exhaust system.'
  },
  exhaust_catback: {
    id: 'exhaust_catback',
    slot: 'exhaust',
    name: 'Stainless Performance Cat-Back (-18 lbs)',
    weightLbs: -18,
    weightKg: -8.2,
    torqueMult: 1.03,
    topEndMult: 1.04,
    extraCoolingLoadKw: 4,
    wearRateMult: 1.02,
    description: 'Mandrel-bent free-flow cat-back saving 18 lbs and unlocking +4% power.'
  },
  exhaust_headers: {
    id: 'exhaust_headers',
    slot: 'exhaust',
    name: 'Equal-Length Long-Tube Headers (-25 lbs)',
    weightLbs: -25,
    weightKg: -11.3,
    torqueMult: 1.07,
    topEndMult: 1.07,
    extraCoolingLoadKw: 10,
    wearRateMult: 1.06,
    description: 'Tuned long-tube headers improving exhaust scavenging for +7% torque and horsepower.'
  },
  exhaust_ti_straight: {
    id: 'exhaust_ti_straight',
    slot: 'exhaust',
    name: 'Titanium Straight-Pipe Race Exhaust (-48 lbs)',
    weightLbs: -48,
    weightKg: -21.8,
    torqueMult: 1.06,
    topEndMult: 1.10,
    extraCoolingLoadKw: 18,
    wearRateMult: 1.14,
    description: 'Featherweight titanium straight-through race exhaust shedding 48 lbs with +10% top-end flow and deafening race acoustics.'
  },
  none: {
    id: 'none',
    slot: 'exhaust',
    name: 'REMOVED (Open Headers / No Exhaust)',
    weightLbs: -62,
    weightKg: -28.1,
    torqueMult: 1.02,
    topEndMult: 1.06,
    extraCoolingLoadKw: 24,
    wearRateMult: 1.25,
    removed: true,
    description: 'Exhaust system removed! Extreme noise, underbody exhaust heat, and carbon monoxide fumes.'
  }
};

PARTS.fuel_tune = {
  fuel_91: {
    id: 'fuel_91',
    slot: 'fuel_tune',
    name: '91 Octane Pump Gas Tune',
    weightLbs: 0,
    weightKg: 0,
    powerMultNA: 1.00,
    powerMultBoosted: 1.00,
    nitrousWhp: 0,
    nitrousMinRpm: 0,
    extraCoolingLoadKw: 0,
    wearRateMult: 1.00,
    fuelConsumptionMult: 1.00,
    description: 'Baseline street pump-gas calibration.'
  },
  fuel_e85: {
    id: 'fuel_e85',
    slot: 'fuel_tune',
    name: 'E85 Flex-Fuel Performance Tune (+12% Boosted)',
    weightLbs: 0,
    weightKg: 0,
    powerMultNA: 1.05,
    powerMultBoosted: 1.12,
    nitrousWhp: 0,
    nitrousMinRpm: 0,
    extraCoolingLoadKw: -12,
    wearRateMult: 0.96,
    fuelConsumptionMult: 1.28,
    description: 'High-octane ethanol blend delivering cooler combustion, knock resistance, and +12% power on boosted builds.'
  },
  fuel_110_race: {
    id: 'fuel_110_race',
    slot: 'fuel_tune',
    name: '110 Octane Leaded Race Fuel (+18% Boosted)',
    weightLbs: 0,
    weightKg: 0,
    powerMultNA: 1.09,
    powerMultBoosted: 1.18,
    nitrousWhp: 0,
    nitrousMinRpm: 0,
    extraCoolingLoadKw: 22,
    wearRateMult: 1.18,
    fuelConsumptionMult: 1.15,
    description: 'Track-only 110 octane race fuel unlocking aggressive ignition timing and +18% boosted headroom.'
  },
  fuel_nitrous_150: {
    id: 'fuel_nitrous_150',
    slot: 'fuel_tune',
    name: '+150 HP Wet Nitrous Oxide Shot (+28 lbs bottle)',
    weightLbs: 28,
    weightKg: 12.7,
    powerMultNA: 1.00,
    powerMultBoosted: 1.00,
    nitrousWhp: 150,
    nitrousMinRpm: 3200,
    extraCoolingLoadKw: 48,
    wearRateMult: 1.45,
    fuelConsumptionMult: 1.20,
    description: 'Wet nitrous oxide system injecting a flat +150 WHP surge above 3,200 RPM with elevated thermal and engine wear.'
  }
};

PARTS.ecu_boost = {
  ecu_stock: {
    id: 'ecu_stock',
    slot: 'ecu_boost',
    name: 'Stock ECU & Factory Boost Calibration',
    weightLbs: 0,
    weightKg: 0,
    powerMultNA: 1.00,
    powerMultBoosted: 1.00,
    redlineBonusRpm: 0,
    shiftTimeMult: 1.00,
    extraCoolingLoadKw: 0,
    wearRateMult: 1.00,
    description: 'Factory engine control mapping with conservative safety margins.'
  },
  ecu_stage1: {
    id: 'ecu_stage1',
    slot: 'ecu_boost',
    name: 'Stage 1 Street ECU Flash (+8%, +250 RPM)',
    weightLbs: 0,
    weightKg: 0,
    powerMultNA: 1.06,
    powerMultBoosted: 1.08,
    redlineBonusRpm: 250,
    shiftTimeMult: 0.88,
    extraCoolingLoadKw: 15,
    wearRateMult: 1.10,
    description: 'Safe street flash adding +8% power, +250 RPM redline, and sharper shift points.'
  },
  ecu_stage2: {
    id: 'ecu_stage2',
    slot: 'ecu_boost',
    name: 'Stage 2 Aggressive Tune (+16%, +450 RPM)',
    weightLbs: 0,
    weightKg: 0,
    powerMultNA: 1.10,
    powerMultBoosted: 1.16,
    redlineBonusRpm: 450,
    shiftTimeMult: 0.80,
    extraCoolingLoadKw: 35,
    wearRateMult: 1.28,
    description: 'High-boost Stage 2 calibration delivering +16% power and +450 RPM redline — upgraded radiator recommended.'
  },
  ecu_kill_mode: {
    id: 'ecu_kill_mode',
    slot: 'ecu_boost',
    name: 'Kill-Mode High-Boost Race Calibration (+28% Boosted, +700 RPM)',
    weightLbs: 0,
    weightKg: 0,
    powerMultNA: 1.14,
    powerMultBoosted: 1.28,
    redlineBonusRpm: 700,
    shiftTimeMult: 0.72,
    extraCoolingLoadKw: 68,
    wearRateMult: 1.65,
    description: 'Maximum-effort kill-mode boost map (+28% boosted / +14% NA, +700 RPM) with heavy heat load and accelerated engine wear!'
  }
};

PARTS.differential = {
  diff_open: {
    id: 'diff_open',
    slot: 'differential',
    name: 'Stock Open Differential',
    weightLbs: 0,
    weightKg: 0,
    finalDriveOverride: null,
    launchTractionMult: 1.00,
    cornerExitMult: 1.00,
    burnoutBias: 1.00,
    donutBonus: false,
    description: 'Baseline open differential; inside wheel unloads easily under hard throttle.'
  },
  diff_lsd: {
    id: 'diff_lsd',
    slot: 'differential',
    name: '2-Way Mechanical Limited-Slip Diff (LSD)',
    weightLbs: 8,
    weightKg: 3.6,
    finalDriveOverride: null,
    launchTractionMult: 1.12,
    cornerExitMult: 1.12,
    burnoutBias: 1.10,
    donutBonus: true,
    description: 'Clutch-type limited-slip differential locking both drive wheels under power for +12% launch and corner-exit grip.'
  },
  diff_welded_drift: {
    id: 'diff_welded_drift',
    slot: 'differential',
    name: 'Welded Spool Drift Differential',
    weightLbs: 4,
    weightKg: 1.8,
    finalDriveOverride: null,
    launchTractionMult: 1.04,
    cornerExitMult: 0.96,
    burnoutBias: 1.38,
    donutBonus: true,
    description: 'Permanently locked axles for instant twin-tire smoke and effortless donuts, with tight-turn tire scrub.'
  },
  diff_drag_410: {
    id: 'diff_drag_410',
    slot: 'differential',
    name: 'Short 4.10:1 Drag Racing Ring & Pinion + Spool',
    weightLbs: 10,
    weightKg: 4.5,
    finalDriveOverride: 4.10,
    launchTractionMult: 1.18,
    cornerExitMult: 1.05,
    burnoutBias: 1.16,
    donutBonus: true,
    description: 'Short 4.10 final drive multiplying wheel torque for blistering 0–60 and 1/4-mile ETs at the cost of top speed.'
  },
  diff_topspeed_273: {
    id: 'diff_topspeed_273',
    slot: 'differential',
    name: 'Tall 2.73:1 Autobahn Top-Speed Gears',
    weightLbs: 6,
    weightKg: 2.7,
    finalDriveOverride: 2.73,
    launchTractionMult: 0.94,
    cornerExitMult: 1.02,
    burnoutBias: 0.88,
    donutBonus: false,
    description: 'Tall 2.73 final drive stretching every gear for higher top speed and relaxed highway RPMs.'
  }
};

PARTS.aero = {
  aero_stock: {
    id: 'aero_stock',
    slot: 'aero',
    name: 'Stock Factory Body Aero',
    weightLbs: 0,
    weightKg: 0,
    corneringGBonus: 0.00,
    dragCdDelta: 0.00,
    description: 'Clean factory body lines with baseline aerodynamic drag.'
  },
  aero_splitter: {
    id: 'aero_splitter',
    slot: 'aero',
    name: 'Carbon-Fiber Front Splitter (+0.08 G)',
    weightLbs: 12,
    weightKg: 5.4,
    corneringGBonus: 0.08,
    dragCdDelta: 0.02,
    description: 'Chassis-mounted front splitter sharpening high-speed turn-in (+0.08 G) for minimal drag (+0.02 Cd).'
  },
  aero_wing: {
    id: 'aero_wing',
    slot: 'aero',
    name: 'Carbon Rear GT Wing (+0.16 G)',
    weightLbs: 18,
    weightKg: 8.2,
    corneringGBonus: 0.16,
    dragCdDelta: 0.05,
    description: 'Adjustable rear airfoil planting the rear axle at speed (+0.16 G cornering, +0.05 Cd drag).'
  },
  aero_ground_effect: {
    id: 'aero_ground_effect',
    slot: 'aero',
    name: 'Full Ground-Effect Downforce Kit (+0.28 G)',
    weightLbs: 38,
    weightKg: 17.2,
    corneringGBonus: 0.28,
    dragCdDelta: 0.09,
    description: 'Front splitter, underbody Venturi diffuser, and swan-neck rear wing adding +0.28 G cornering grip while trading top speed (+0.09 Cd drag).'
  }
};

// Removal rules for new removable performance slots
PART_REMOVAL_RULES.exhaust = {
  slot: 'exhaust',
  partName: 'Exhaust System',
  critical: false,
  confirmTitle: 'Are you sure you want to remove the Exhaust?',
  warning: 'Are you sure? Running open headers without an exhaust system creates deafening noise, vents scorching exhaust gases and carbon monoxide under the cabin, and increases underbody heat stress.',
  consequences: {
    extraCoolingLoadKw: 24,
    wearRateMult: 1.25,
    riskLevel: 'moderate'
  },
  recommendedAlternatives: ['exhaust_ti_straight', 'exhaust_headers', 'exhaust_catback']
};

PART_REMOVAL_RULES.intake = {
  slot: 'intake',
  partName: 'Intake / Air Filter',
  critical: true,
  confirmTitle: 'Are you sure you want to remove the Air Intake?',
  warning: 'Are you sure? Running without an intake or air filter sucks unfiltered dust and debris straight into the cylinders, rapidly scoring piston rings and ruining the engine.',
  consequences: {
    engineWearMultiplier: 5.0,
    riskLevel: 'critical'
  },
  recommendedAlternatives: ['intake_cai', 'intake_itb', 'intake_shaker']
};

PART_REMOVAL_RULES.aero = {
  slot: 'aero',
  partName: 'Aerodynamic Wing / Splitter',
  critical: false,
  confirmTitle: 'Remove aftermarket aero kit?',
  warning: 'Are you sure? Removing downforce aero reduces high-speed cornering stability, though it lowers drag and slightly improves straight-line top speed.',
  consequences: {
    corneringGBonus: 0.0,
    dragCdDelta: 0.0,
    riskLevel: 'low'
  },
  recommendedAlternatives: ['aero_stock', 'aero_splitter']
};

PART_REMOVAL_RULES.fuel_tune = {
  slot: 'fuel_tune',
  partName: 'Fuel System / Nitrous Bottle',
  critical: false,
  confirmTitle: 'Reset fuel tune to 91 octane pump gas?',
  warning: 'Are you sure? Dropping back to 91 octane pump gas removes nitrous/E85/race-fuel power headroom, so avoid Kill-Mode boost without matching octane.',
  consequences: {
    riskLevel: 'low'
  },
  recommendedAlternatives: ['fuel_91', 'fuel_e85']
};

/* === vehicles.js === */
// Space Explorer Base Vehicles Registry & Swap Compatibility Checker
var VEHICLE_ALIASES = {
  hemi_cuda: 'plum_shaker',
  cuda: 'plum_shaker',
  '1970_cuda': 'plum_shaker',
  plum_cuda: 'plum_shaker',
  suv: 'lux_suv',
  truck: 'pickup',
  semi_truck: 'semi',
  big_rig: 'semi',
  jet_ski: 'jetski',
  pwc: 'jetski',
  container_ship: 'cargo_ship',
  freighter: 'cargo_ship',
  tanker: 'oil_tanker',
  car: 'sedan',
  boat: 'speedboat',
  ship: 'cargo_ship',
  aircraft: 'biz_jet',
  jet: 'biz_jet',
  plane: 'prop_plane',
  helicopter: 'medevac_police_chopper'
};

var BASE_VEHICLES = {
  plum_shaker: {
    id: 'plum_shaker',
    name: "1970 Plum Crazy Hemi 'Cuda (Plum Shaker)",
    category: 'muscle',
    kind: 'car',
    drive: 'RWD',
    chassisWeightKg: 1180,
    trackWidthM: 1.56,
    wheelbaseM: 2.74,
    baseCogHeightM: 0.50,
    dragCd: 0.42,
    frontalAreaM2: 2.12,
    defaultParts: {
      engine: 'hemi_426_tt',
      transmission: 'drag_4spd',
      forced_induction: 'na_stock',
      cooling: 'rad_race_triple',
      brakes: 'brakes_slotted',
      suspension: 'susp_drag',
      tires: 'tires_drag_slick',
      weight_reduction: 'wr_none'
    }
  },
  sedan: {
    id: 'sedan',
    name: 'Family Touring Sedan',
    category: 'car',
    kind: 'car',
    drive: 'FWD',
    chassisWeightKg: 1160,
    trackWidthM: 1.58,
    wheelbaseM: 2.78,
    baseCogHeightM: 0.53,
    dragCd: 0.29,
    frontalAreaM2: 2.25,
    defaultParts: {
      engine: '2jz_gte',
      transmission: 'auto_8spd',
      forced_induction: 'na_stock',
      cooling: 'rad_stock',
      brakes: 'brakes_stock',
      suspension: 'susp_stock',
      tires: 'tires_street',
      weight_reduction: 'wr_none'
    }
  },
  sport_sedan: {
    id: 'sport_sedan',
    name: 'Sport Luxury Sedan',
    category: 'car',
    kind: 'car',
    drive: 'RWD',
    chassisWeightKg: 1310,
    trackWidthM: 1.62,
    wheelbaseM: 2.86,
    baseCogHeightM: 0.51,
    dragCd: 0.28,
    frontalAreaM2: 2.28,
    defaultParts: {
      engine: 'ls_v8',
      transmission: 'auto_8spd',
      forced_induction: 'na_stock',
      cooling: 'rad_aluminum',
      brakes: 'brakes_slotted',
      suspension: 'susp_coilovers',
      tires: 'tires_street',
      weight_reduction: 'wr_none'
    }
  },
  muscle_gt: {
    id: 'muscle_gt',
    name: 'Modern V8 Muscle GT',
    category: 'muscle',
    kind: 'car',
    drive: 'RWD',
    chassisWeightKg: 1270,
    trackWidthM: 1.61,
    wheelbaseM: 2.72,
    baseCogHeightM: 0.50,
    dragCd: 0.34,
    frontalAreaM2: 2.22,
    defaultParts: {
      engine: 'coyote_v8',
      transmission: 'manual_6spd',
      forced_induction: 'na_stock',
      cooling: 'rad_aluminum',
      brakes: 'brakes_slotted',
      suspension: 'susp_coilovers',
      tires: 'tires_street',
      weight_reduction: 'wr_none'
    }
  },
  drift_coupe: {
    id: 'drift_coupe',
    name: 'Twin-Turbo Drift Coupe',
    category: 'car',
    kind: 'car',
    drive: 'RWD',
    chassisWeightKg: 1020,
    trackWidthM: 1.56,
    wheelbaseM: 2.55,
    baseCogHeightM: 0.47,
    dragCd: 0.33,
    frontalAreaM2: 2.02,
    defaultParts: {
      engine: '2jz_gte',
      transmission: 'manual_6spd',
      forced_induction: 'single_turbo',
      cooling: 'rad_aluminum',
      brakes: 'brakes_slotted',
      suspension: 'susp_coilovers',
      tires: 'tires_drift',
      weight_reduction: 'wr_remove_rear_seats'
    }
  },
  tri_ev: {
    id: 'tri_ev',
    name: 'Tri-Motor Performance EV',
    category: 'car',
    kind: 'car',
    drive: 'AWD',
    chassisWeightKg: 1580,
    trackWidthM: 1.68,
    wheelbaseM: 2.96,
    baseCogHeightM: 0.44,
    dragCd: 0.22,
    frontalAreaM2: 2.34,
    defaultParts: {
      engine: 'ev_dual',
      transmission: 'ev_direct',
      forced_induction: 'na_stock',
      cooling: 'rad_aluminum',
      brakes: 'brakes_carbon_ceramic',
      suspension: 'susp_coilovers',
      tires: 'tires_street',
      weight_reduction: 'wr_none'
    }
  },
  lux_suv: {
    id: 'lux_suv',
    name: 'Luxury 4x4 SUV',
    category: 'suv',
    kind: 'car',
    drive: 'AWD',
    chassisWeightKg: 1890,
    trackWidthM: 1.70,
    wheelbaseM: 2.98,
    baseCogHeightM: 0.76,
    dragCd: 0.38,
    frontalAreaM2: 3.10,
    defaultParts: {
      engine: 'ls_v8',
      transmission: 'auto_8spd',
      forced_induction: 'na_stock',
      cooling: 'rad_aluminum',
      brakes: 'brakes_slotted',
      suspension: 'susp_stock',
      tires: 'tires_street',
      weight_reduction: 'wr_none'
    }
  },
  pickup: {
    id: 'pickup',
    name: '4x4 Pickup Truck',
    category: 'truck',
    kind: 'car',
    drive: 'AWD',
    chassisWeightKg: 1820,
    trackWidthM: 1.74,
    wheelbaseM: 3.68,
    baseCogHeightM: 0.80,
    dragCd: 0.46,
    frontalAreaM2: 3.35,
    defaultParts: {
      engine: 'coyote_v8',
      transmission: 'auto_8spd',
      forced_induction: 'na_stock',
      cooling: 'rad_aluminum',
      brakes: 'brakes_stock',
      suspension: 'susp_heavy_duty',
      tires: 'tires_offroad',
      weight_reduction: 'wr_none'
    }
  },
  baja_truck: {
    id: 'baja_truck',
    name: 'Baja Desert Trophy Truck',
    category: 'truck',
    kind: 'car',
    drive: 'AWD',
    chassisWeightKg: 1620,
    trackWidthM: 2.08,
    wheelbaseM: 3.25,
    baseCogHeightM: 0.82,
    dragCd: 0.52,
    frontalAreaM2: 3.15,
    defaultParts: {
      engine: 'ls_v8',
      transmission: 'drag_4spd',
      forced_induction: 'supercharger_roots',
      cooling: 'rad_race_triple',
      brakes: 'brakes_slotted',
      suspension: 'susp_offroad',
      tires: 'tires_offroad',
      weight_reduction: 'wr_full_strip'
    }
  },
  semi: {
    id: 'semi',
    name: 'Highway Semi Tractor (Class-8)',
    category: 'semi',
    kind: 'car',
    drive: 'RWD',
    chassisWeightKg: 6250,
    trackWidthM: 2.18,
    wheelbaseM: 5.80,
    baseCogHeightM: 1.48,
    dragCd: 0.64,
    frontalAreaM2: 8.80,
    defaultParts: {
      engine: 'diesel_i6',
      transmission: 'semi_18spd',
      forced_induction: 'na_stock',
      cooling: 'rad_semi_hd',
      brakes: 'brakes_air_semi',
      suspension: 'susp_heavy_duty',
      tires: 'tires_semi',
      weight_reduction: 'wr_none'
    }
  },
  jetski: {
    id: 'jetski',
    name: 'Ocean Jet Ski (PWC)',
    category: 'pwc',
    kind: 'boat',
    drive: 'RWD',
    chassisWeightKg: 215,
    trackWidthM: 1.18,
    wheelbaseM: 2.40,
    baseCogHeightM: 0.36,
    dragCd: 0.44,
    frontalAreaM2: 1.05,
    defaultParts: {
      engine: 'rotary_13b',
      transmission: 'marine_drive',
      forced_induction: 'na_stock',
      cooling: 'rad_marine_hx',
      brakes: 'brakes_stock',
      suspension: 'susp_stock',
      tires: 'tires_street',
      weight_reduction: 'wr_none'
    }
  },
  speedboat: {
    id: 'speedboat',
    name: 'Offshore Speedboat',
    category: 'boat',
    kind: 'boat',
    drive: 'RWD',
    chassisWeightKg: 1280,
    trackWidthM: 2.45,
    wheelbaseM: 6.40,
    baseCogHeightM: 0.62,
    dragCd: 0.38,
    frontalAreaM2: 2.90,
    defaultParts: {
      engine: 'marine_v8_57',
      transmission: 'marine_drive',
      forced_induction: 'na_stock',
      cooling: 'rad_marine_hx',
      brakes: 'brakes_stock',
      suspension: 'susp_stock',
      tires: 'tires_street',
      weight_reduction: 'wr_none'
    }
  },
  cargo_ship: {
    id: 'cargo_ship',
    name: 'Ocean Container Cargo Ship',
    category: 'ship',
    kind: 'boat',
    drive: 'RWD',
    chassisWeightKg: 18500000,
    trackWidthM: 32.0,
    wheelbaseM: 190.0,
    baseCogHeightM: 9.5,
    dragCd: 0.72,
    frontalAreaM2: 420.0,
    shipSpec: {
      displacementTonnes: 18500,
      reserveBuoyancyM3: 14000,
      beamM: 32.0,
      lengthM: 190.0,
      baseGmM: 2.8,
      freeboardM: 6.5,
      waterplaneAreaM2: 4800,
      bilgePumpCapacityM3s: 1.8
    },
    defaultParts: {
      engine: 'marine_diesel_v12',
      transmission: 'marine_drive',
      forced_induction: 'na_stock',
      cooling: 'rad_marine_hx',
      brakes: 'brakes_air_semi',
      suspension: 'susp_heavy_duty',
      tires: 'tires_semi',
      weight_reduction: 'wr_none'
    }
  },
  cruise_ship: {
    id: 'cruise_ship',
    name: 'Ocean Liner Cruise Ship',
    category: 'ship',
    kind: 'boat',
    drive: 'RWD',
    chassisWeightKg: 42000000,
    trackWidthM: 36.0,
    wheelbaseM: 245.0,
    baseCogHeightM: 14.2,
    dragCd: 0.76,
    frontalAreaM2: 780.0,
    shipSpec: {
      displacementTonnes: 42000,
      reserveBuoyancyM3: 32000,
      beamM: 36.0,
      lengthM: 245.0,
      baseGmM: 2.4,
      freeboardM: 8.0,
      waterplaneAreaM2: 7200,
      bilgePumpCapacityM3s: 3.2
    },
    defaultParts: {
      engine: 'marine_diesel_v12',
      transmission: 'marine_drive',
      forced_induction: 'na_stock',
      cooling: 'rad_marine_hx',
      brakes: 'brakes_air_semi',
      suspension: 'susp_heavy_duty',
      tires: 'tires_semi',
      weight_reduction: 'wr_none'
    }
  },
  oil_tanker: {
    id: 'oil_tanker',
    name: 'Double-Hull Oil Tanker',
    category: 'ship',
    kind: 'boat',
    drive: 'RWD',
    chassisWeightKg: 35000000,
    trackWidthM: 38.0,
    wheelbaseM: 230.0,
    baseCogHeightM: 8.8,
    dragCd: 0.74,
    frontalAreaM2: 460.0,
    shipSpec: {
      displacementTonnes: 35000,
      reserveBuoyancyM3: 26000,
      beamM: 38.0,
      lengthM: 230.0,
      baseGmM: 3.1,
      freeboardM: 6.2,
      waterplaneAreaM2: 7100,
      bilgePumpCapacityM3s: 2.6
    },
    defaultParts: {
      engine: 'marine_diesel_v12',
      transmission: 'marine_drive',
      forced_induction: 'na_stock',
      cooling: 'rad_marine_hx',
      brakes: 'brakes_air_semi',
      suspension: 'susp_heavy_duty',
      tires: 'tires_semi',
      weight_reduction: 'wr_none'
    }
  },
  biz_jet: {
    id: 'biz_jet',
    name: 'Twin-Engine Business Jet',
    category: 'aircraft',
    kind: 'plane',
    drive: 'AWD',
    chassisWeightKg: 6850,
    trackWidthM: 3.20,
    wheelbaseM: 8.40,
    baseCogHeightM: 1.45,
    dragCd: 0.24,
    frontalAreaM2: 6.20,
    defaultParts: {
      engine: 'jet_turbine_tf',
      transmission: 'ev_direct',
      forced_induction: 'na_stock',
      cooling: 'rad_race_triple',
      brakes: 'brakes_carbon_ceramic',
      suspension: 'susp_heavy_duty',
      tires: 'tires_street',
      weight_reduction: 'wr_none'
    }
  },
  prop_plane: {
    id: 'prop_plane',
    name: 'Single-Engine Prop Plane',
    category: 'aircraft',
    kind: 'plane',
    drive: 'AWD',
    chassisWeightKg: 820,
    trackWidthM: 2.50,
    wheelbaseM: 4.80,
    baseCogHeightM: 1.15,
    dragCd: 0.28,
    frontalAreaM2: 2.90,
    defaultParts: {
      engine: 'ls_v8',
      transmission: 'ev_direct',
      forced_induction: 'na_stock',
      cooling: 'rad_aluminum',
      brakes: 'brakes_slotted',
      suspension: 'susp_stock',
      tires: 'tires_street',
      weight_reduction: 'wr_none'
    }
  },
  medevac_police_chopper: {
    id: 'medevac_police_chopper',
    name: 'Medevac / Air Rescue Chopper',
    category: 'aircraft',
    kind: 'plane',
    drive: 'AWD',
    chassisWeightKg: 2450,
    trackWidthM: 2.60,
    wheelbaseM: 6.20,
    baseCogHeightM: 1.65,
    dragCd: 0.48,
    frontalAreaM2: 5.10,
    defaultParts: {
      engine: 'jet_turbine_tf',
      transmission: 'ev_direct',
      forced_induction: 'na_stock',
      cooling: 'rad_race_triple',
      brakes: 'brakes_stock',
      suspension: 'susp_heavy_duty',
      tires: 'tires_street',
      weight_reduction: 'wr_none'
    }
  }
};

function getBaseVehicle(vehicleId) {
  var key = String(vehicleId || 'sedan').toLowerCase().trim();
  if (BASE_VEHICLES[key]) return BASE_VEHICLES[key];
  if (VEHICLE_ALIASES[key] && BASE_VEHICLES[VEHICLE_ALIASES[key]]) {
    return BASE_VEHICLES[VEHICLE_ALIASES[key]];
  }
  // Graceful fallback for any other Space Explorer ID (e.g. hot_hatch, rally, supercar, airliner, fishing_trawler)
  var isShip = /ship|tanker|trawler|liner|sub/.test(key);
  var isBoat = !isShip && /boat|ski|hydro|sail|hover/.test(key);
  var isAir = /plane|jet|airliner|chopper|rotor|glider|blimp|balloon/.test(key);
  var isHeavy = /semi|bus|dump|dozer|excavator|crane|loader|tractor/.test(key);
  if (isShip) return BASE_VEHICLES.cargo_ship;
  if (isBoat) return BASE_VEHICLES.speedboat;
  if (isAir) return BASE_VEHICLES.biz_jet;
  if (isHeavy) return BASE_VEHICLES.semi;
  return {
    id: key || 'custom_vehicle',
    name: 'Custom Vehicle (' + (vehicleId || 'Generic') + ')',
    category: 'car',
    kind: 'car',
    drive: 'RWD',
    chassisWeightKg: 1200,
    trackWidthM: 1.58,
    wheelbaseM: 2.75,
    baseCogHeightM: 0.52,
    dragCd: 0.34,
    frontalAreaM2: 2.25,
    defaultParts: BASE_VEHICLES.sedan.defaultParts
  };
}

function checkSwapCompatibility(vehicleId, partSlot, partId, opts) {
  var options = opts || {};
  var allowSandbox = options.sandbox !== false;
  var veh = getBaseVehicle(vehicleId);
  var slot = String(partSlot || '');

  if (partId === 'none' || partId === null) {
    var rule = getPartRemovalRule(slot);
    return {
      compatible: true,
      sandboxSwap: false,
      fitTier: rule.critical ? 'critical_removal' : 'optional_removal',
      requiresConfirmation: true,
      critical: rule.critical,
      warning: rule.warning,
      recommendedAlternatives: rule.recommendedAlternatives.slice(),
      notes: [rule.warning]
    };
  }

  if (slot === 'engine') {
    var eng = ENGINES[partId];
    if (!eng) {
      return { compatible: false, sandboxSwap: false, fitTier: 'unknown', warning: 'Unknown engine ID: ' + partId, notes: [] };
    }
    var nativeFit = eng.compatibleCategories.indexOf(veh.category) !== -1;
    var notes = [];
    var weightRatio = eng.weightKg / Math.max(150, veh.chassisWeightKg);

    if (nativeFit) {
      notes.push(eng.shortName + ' bolts cleanly into ' + veh.name + ' with standard mounts.');
      return {
        compatible: true,
        sandboxSwap: false,
        fitTier: 'native',
        requiresConfirmation: false,
        critical: false,
        warning: null,
        notes: notes
      };
    }

    // Sandbox swap! (e.g. 426 Hemi in a jet ski, 15L Big-Rig Diesel in a muscle car, Jet Turbine in a speedboat)
    if (!allowSandbox) {
      return {
        compatible: false,
        sandboxSwap: true,
        fitTier: 'sandbox_blocked',
        requiresConfirmation: true,
        critical: false,
        warning: eng.name + ' is not factory-compatible with ' + veh.name + '. Enable Sandbox Mode for wild swaps!',
        notes: ['Sandbox mode disabled.']
      };
    }

    var warnParts = ['Sandbox Swap! Fitting ' + eng.shortName + ' (' + eng.weightLbs + ' lbs, ' + eng.peakWhp + ' WHP) into ' + veh.name + '.'];
    if (veh.category === 'pwc' && (eng.id === 'hemi_426' || eng.id === 'hemi_426_tt')) {
      warnParts.push('Hemi-powered Jet Ski: massive nose-heavy ballast, extreme jet-pump cavitation, and insane top-end acceleration!');
    } else if (eng.id === 'diesel_i6' && (veh.category === 'car' || veh.category === 'muscle')) {
      warnParts.push('2,950-lb semi diesel crushes front suspension and raises front-end weight dramatically — watch braking distance and understeer!');
    } else if (eng.id === 'jet_turbine_tf' && veh.category !== 'aircraft') {
      warnParts.push('Aviation gas turbine delivers 3,800 SHP with slow spool-up and extreme thermal/exhaust blast!');
    } else if (weightRatio > 0.65) {
      warnParts.push('Engine weighs ' + Math.round(weightRatio * 100) + '% of the base chassis — expect major CoG shift and traction challenges.');
    } else {
      warnParts.push('Custom fabrication mounts & cooling plumbing assumed in Sandbox Mode.');
    }

    return {
      compatible: true,
      sandboxSwap: true,
      fitTier: 'sandbox_swap',
      requiresConfirmation: false,
      critical: false,
      warning: warnParts.join(' '),
      notes: warnParts
    };
  }

  var slotMap = PARTS[slot];
  if (!slotMap || !slotMap[partId]) {
    return { compatible: false, sandboxSwap: false, fitTier: 'unknown', warning: 'Unknown part ' + partId + ' for slot ' + slot, notes: [] };
  }

  return {
    compatible: true,
    sandboxSwap: false,
    fitTier: 'native',
    requiresConfirmation: false,
    critical: false,
    warning: null,
    notes: [slotMap[partId].name + ' fits ' + veh.name + '.']
  };
}

/* === physics.js === */
// Real Weight, CoG, Rollover, Traction, Cooling, Aero & Burnout/Donut Physics Helper (v1.1.0 — 14 Part Slots)
var G_ACCEL = 9.80665;
var MPS_TO_MPH = 2.23693629;

function clampNum(v, lo, hi) {
  if (typeof v !== 'number' || !isFinite(v)) return lo;
  return v < lo ? lo : (v > hi ? hi : v);
}

function resolveInstalledParts(veh, installedParts) {
  var def = veh.defaultParts || BASE_VEHICLES.sedan.defaultParts;
  var inp = installedParts || {};
  return {
    engine: inp.engine !== undefined ? inp.engine : def.engine,
    transmission: inp.transmission !== undefined ? inp.transmission : def.transmission,
    forced_induction: inp.forced_induction !== undefined ? inp.forced_induction : def.forced_induction,
    cooling: inp.cooling !== undefined ? inp.cooling : def.cooling,
    brakes: inp.brakes !== undefined ? inp.brakes : def.brakes,
    suspension: inp.suspension !== undefined ? inp.suspension : def.suspension,
    tires: inp.tires !== undefined ? inp.tires : def.tires,
    weight_reduction: inp.weight_reduction !== undefined ? inp.weight_reduction : def.weight_reduction,
    camshaft: inp.camshaft !== undefined ? inp.camshaft : (def.camshaft || 'cam_stock'),
    intake: inp.intake !== undefined ? inp.intake : (def.intake || 'intake_stock'),
    exhaust: inp.exhaust !== undefined ? inp.exhaust : (def.exhaust || 'exhaust_stock'),
    fuel_tune: inp.fuel_tune !== undefined ? inp.fuel_tune : (def.fuel_tune || 'fuel_91'),
    ecu_boost: inp.ecu_boost !== undefined ? inp.ecu_boost : (def.ecu_boost || 'ecu_stock'),
    differential: inp.differential !== undefined ? inp.differential : (def.differential || 'diff_open'),
    aero: inp.aero !== undefined ? inp.aero : (def.aero || 'aero_stock')
  };
}

function isEngineBoosted(eng, fi) {
  if (!eng) return false;
  if (fi && fi.id !== 'na_stock') return true;
  return /turbo|supercharg|boost/i.test(eng.aspiration || '');
}

function computeBuildStats(vehicleId, installedParts) {
  var veh = getBaseVehicle(vehicleId);
  var inp = installedParts || {};
  var sel = resolveInstalledParts(veh, inp);

  var eng = (sel.engine && sel.engine !== 'none') ? (ENGINES[sel.engine] || ENGINES.ls_v8) : null;
  var trans = (sel.transmission && sel.transmission !== 'none') ? (PARTS.transmission[sel.transmission] || PARTS.transmission.manual_6spd) : null;
  var fi = PARTS.forced_induction[sel.forced_induction] || PARTS.forced_induction.na_stock;
  var cool = (sel.cooling === 'none' || sel.cooling === null) ? PARTS.cooling.none : (PARTS.cooling[sel.cooling] || PARTS.cooling.rad_stock);
  var brk = (sel.brakes === 'none' || sel.brakes === null) ? PARTS.brakes.none : (PARTS.brakes[sel.brakes] || PARTS.brakes.brakes_stock);
  var susp = PARTS.suspension[sel.suspension] || PARTS.suspension.susp_stock;
  var tire = PARTS.tires[sel.tires] || PARTS.tires.tires_street;

  // New v1.1.0 slots (default to stock / zero-delta for 100% v1.0.0 backwards compatibility)
  var cam = PARTS.camshaft[sel.camshaft] || PARTS.camshaft.cam_stock;
  var intake = PARTS.intake[sel.intake] || PARTS.intake.intake_stock;
  var exhaust = (sel.exhaust === 'none' || sel.exhaust === null) ? PARTS.exhaust.none : (PARTS.exhaust[sel.exhaust] || PARTS.exhaust.exhaust_stock);
  var fuel = PARTS.fuel_tune[sel.fuel_tune] || PARTS.fuel_tune.fuel_91;
  var ecu = PARTS.ecu_boost[sel.ecu_boost] || PARTS.ecu_boost.ecu_stock;
  var diff = PARTS.differential[sel.differential] || PARTS.differential.diff_open;
  var aero = PARTS.aero[sel.aero] || PARTS.aero.aero_stock;

  // Weight reduction supports single ID or array of IDs
  var wrIds = Array.isArray(sel.weight_reduction) ? sel.weight_reduction : [sel.weight_reduction || 'wr_none'];
  var wrWeightKg = 0;
  var wrCogDeltaM = 0;
  var crashProtectionMult = 1.0;
  for (var i = 0; i < wrIds.length; i++) {
    var wr = PARTS.weight_reduction[wrIds[i]];
    if (wr) {
      wrWeightKg += wr.weightDeltaKg;
      wrCogDeltaM += wr.cogDeltaM;
      if (wr.crashProtectionMult < crashProtectionMult) crashProtectionMult = wr.crashProtectionMult;
    }
  }

  // Cargo & trailer weight (crucial for semi/truck rollover & acceleration!)
  var cargoWeightKg = 0;
  if (typeof inp.cargoWeightKg === 'number' && isFinite(inp.cargoWeightKg) && inp.cargoWeightKg > 0) {
    cargoWeightKg = inp.cargoWeightKg;
  } else if (typeof inp.cargoWeightLbs === 'number' && isFinite(inp.cargoWeightLbs) && inp.cargoWeightLbs > 0) {
    cargoWeightKg = inp.cargoWeightLbs * LB_TO_KG;
  }
  var trailerWeightKg = 0;
  if (typeof inp.trailerWeightKg === 'number' && isFinite(inp.trailerWeightKg) && inp.trailerWeightKg > 0) {
    trailerWeightKg = inp.trailerWeightKg;
  } else if (typeof inp.trailerWeightLbs === 'number' && isFinite(inp.trailerWeightLbs) && inp.trailerWeightLbs > 0) {
    trailerWeightKg = inp.trailerWeightLbs * LB_TO_KG;
  }

  var partsWeightKg =
    (eng ? eng.weightKg : 0) +
    (trans ? trans.weightKg : 0) +
    fi.weightKg +
    cool.weightKg +
    brk.weightKg +
    susp.weightKg +
    tire.weightKg +
    cam.weightKg +
    intake.weightKg +
    exhaust.weightKg +
    fuel.weightKg +
    ecu.weightKg +
    diff.weightKg +
    aero.weightKg +
    wrWeightKg;

  var curbWeightKg = Math.max(120, veh.chassisWeightKg + partsWeightKg);
  var totalWeightKg = curbWeightKg + cargoWeightKg + trailerWeightKg;
  var weightLbs = Math.round(totalWeightKg * KG_TO_LB);

  // Power, Torque & Redline calculation across all 14 slots
  var peakWhp = 0;
  var peakTorqueLbFt = 0;
  var effectiveRedlineRpm = 0;
  var boosted = isEngineBoosted(eng, fi);
  var isPistonLike = !!(eng && eng.fuelType !== 'electric' && eng.category !== 'aviation');

  if (eng) {
    var fiMultWhp = fi.whpMultiplier;
    var fiMultTq = fi.torqueMultiplier;
    if (eng.forcedInductionScaling && eng.forcedInductionScaling[fi.id] !== undefined) {
      fiMultWhp = eng.forcedInductionScaling[fi.id];
      fiMultTq = 1.0 + (fiMultWhp - 1.0) * 0.92;
    } else if (eng.aspiration === 'twin_turbo_built' && fi.id !== 'na_stock') {
      fiMultWhp = 1.0 + (fi.whpMultiplier - 1.0) * 0.35;
      fiMultTq = 1.0 + (fi.torqueMultiplier - 1.0) * 0.30;
    } else if (!isPistonLike) {
      fiMultWhp = 1.0;
      fiMultTq = 1.0;
    }

    var camWhpMult = isPistonLike ? cam.topEndMult : 1.0;
    var camTqMult = isPistonLike ? cam.midRangeMult : 1.0;
    var intakeWhpMult = isPistonLike ? intake.topEndMult : 1.0;
    var intakeTqMult = isPistonLike ? intake.midMult : 1.0;
    var exhaustWhpMult = isPistonLike ? exhaust.topEndMult : 1.0;
    var exhaustTqMult = isPistonLike ? exhaust.torqueMult : 1.0;
    var fuelMult = isPistonLike ? (boosted ? fuel.powerMultBoosted : fuel.powerMultNA) : 1.0;
    var ecuMult = (eng.fuelType === 'electric')
      ? (1.0 + (ecu.powerMultNA - 1.0) * 0.65)
      : (boosted ? ecu.powerMultBoosted : ecu.powerMultNA);
    var nitrousBonusWhp = isPistonLike ? fuel.nitrousWhp : 0;

    var rawWhp = eng.peakWhp * fiMultWhp * camWhpMult * intakeWhpMult * exhaustWhpMult * fuelMult * ecuMult + nitrousBonusWhp;
    var hardCapWhp = eng.maxUpgradeWhp * 1.45;
    peakWhp = Math.min(hardCapWhp, rawWhp);

    var nitrousTqBonus = (nitrousBonusWhp > 0 && eng.peakPowerRpm > 500)
      ? (nitrousBonusWhp * 5252 / Math.max(3200, eng.peakTorqueRpm)) * 0.72
      : 0;
    peakTorqueLbFt = eng.peakTorqueLbFt * fiMultTq * camTqMult * intakeTqMult * exhaustTqMult * fuelMult * ecuMult + nitrousTqBonus;

    var redlineBonus = isPistonLike ? (cam.redlineBonusRpm + ecu.redlineBonusRpm) : Math.round(ecu.redlineBonusRpm * 0.5);
    if (eng.fuelType === 'diesel' || eng.fuelType === 'marine_diesel') {
      redlineBonus = Math.round(redlineBonus * 0.35);
    }
    effectiveRedlineRpm = eng.redlineRpm + redlineBonus;
  }
  var peakTorqueNm = peakTorqueLbFt * LBFT_TO_NM;

  // Power-to-weight ratios
  var shortTons = Math.max(0.1, weightLbs / 2000);
  var hpPerTon = peakWhp / shortTons;
  var lbsPerHp = peakWhp > 0 ? (weightLbs / peakWhp) : 9999;
  var kgPerHp = peakWhp > 0 ? (totalWeightKg / peakWhp) : 9999;

  // Center of Gravity height (m)
  var baseCog = veh.baseCogHeightM;
  var engMassShift = eng ? ((eng.weightKg - 220) / Math.max(400, curbWeightKg)) * 0.14 : -0.04;
  var curbCogM = clampNum(baseCog + engMassShift + susp.cogDeltaM + wrCogDeltaM, 0.24, 20.0);

  var cargoCogM = (typeof inp.cargoCogHeightM === 'number' && isFinite(inp.cargoCogHeightM) && inp.cargoCogHeightM > 0)
    ? inp.cargoCogHeightM
    : (veh.category === 'semi' ? 2.45 : (veh.category === 'truck' || veh.category === 'suv' ? 1.35 : 0.85));

  var totalCogM = (curbWeightKg * curbCogM + (cargoWeightKg + trailerWeightKg) * cargoCogM) / Math.max(1, totalWeightKg);
  totalCogM = clampNum(totalCogM, 0.24, 22.0);

  // Static Stability Factor & Rollover Lateral-G threshold
  var ssf = veh.trackWidthM / (2 * totalCogM);
  var rolloverLateralG = clampNum(ssf * (0.86 + 0.14 * susp.rollStiffnessMult), 0.20, 2.60);

  // Surface traction multipliers
  var awdDry = veh.drive === 'AWD' ? 1.06 : 1.0;
  var awdLowMu = veh.drive === 'AWD' ? 1.24 : (veh.drive === 'FWD' ? 1.04 : 0.94);
  var traction = {
    dry: Math.round(tire.grip.dry * awdDry * 1000) / 1000,
    rain: Math.round(tire.grip.rain * awdLowMu * 1000) / 1000,
    snow: Math.round(tire.grip.snow * awdLowMu * 1000) / 1000,
    gravel: Math.round(tire.grip.gravel * awdLowMu * (0.9 + 0.15 * susp.offroadCompliance) * 1000) / 1000
  };

  // High-speed cornering lateral G (tire grip + suspension stiffness + aero downforce)
  var corneringG = clampNum(
    traction.dry * (0.84 + 0.12 * susp.rollStiffnessMult) * (0.94 + 0.06 * diff.cornerExitMult) + aero.corneringGBonus,
    0.30,
    2.80
  );

  // Cooling margin, wear multiplier & overheat timing
  var extraHeatKw = isPistonLike
    ? (fi.extraCoolingLoadKw + cam.extraCoolingLoadKw + exhaust.extraCoolingLoadKw + fuel.extraCoolingLoadKw + ecu.extraCoolingLoadKw)
    : (ecu.extraCoolingLoadKw * 0.4);
  var coolingLoadKw = Math.max(15, (eng ? eng.coolingLoadKw : 0) + extraHeatKw);
  var coolingCapacityKw = cool.coolingCapacityKw;
  var coolingMarginKw = coolingCapacityKw - coolingLoadKw;
  var missingRadiator = !!cool.removed;
  var overheatRisk = 'none';
  var estimatedOverheatSec = null;
  if (missingRadiator && eng) {
    overheatRisk = 'critical';
    estimatedOverheatSec = Math.round(clampNum(55 - (coolingLoadKw / 10), 22, 55));
  } else if (coolingMarginKw < -50) {
    overheatRisk = 'high';
    estimatedOverheatSec = Math.round(clampNum(180 + coolingMarginKw, 45, 160));
  } else if (coolingMarginKw < 0) {
    overheatRisk = 'moderate';
    estimatedOverheatSec = Math.round(clampNum(300 + coolingMarginKw * 2, 120, 280));
  }

  var engineWearRateMult = Math.round(
    (isPistonLike ? (cam.wearRateMult * exhaust.wearRateMult * fuel.wearRateMult * ecu.wearRateMult) : ecu.wearRateMult) * 1000
  ) / 1000;

  // Braking G
  var missingBrakes = !!brk.removed;
  var massBrakePenalty = clampNum(Math.pow(1700 / Math.max(800, totalWeightKg), 0.16), 0.58, 1.15);
  var regenBonus = (eng && eng.hasRegenBraking && !missingBrakes) ? 0.08 : 0;
  var brakingG = missingBrakes
    ? 0.06
    : clampNum((brk.brakingG * Math.min(1.18, traction.dry) * massBrakePenalty) + regenBonus, 0.25, 1.85);

  // Effective Final Drive & Burnout / Donut Torque-over-Grip physics
  var effectiveFinalDrive = trans
    ? (diff.finalDriveOverride !== null ? diff.finalDriveOverride : trans.finalDrive)
    : 0;
  var firstGear = trans ? (trans.gearRatios[0] * effectiveFinalDrive) : 0;
  var driveEff = trans ? (1.0 - trans.drivetrainLossPct) : 0;
  var wheelRadiusM = veh.category === 'semi' ? 0.51 : (veh.category === 'truck' ? 0.42 : 0.34);
  var drivenWeightShare = veh.drive === 'AWD' ? 1.0 : (veh.drive === 'RWD' ? 0.54 : 0.56);
  var peakWheelForceN = (firstGear > 0 && eng) ? ((peakTorqueNm * firstGear * driveEff) / wheelRadiusM) : 0;
  var maxDryGripForceN = Math.max(500, totalWeightKg * G_ACCEL * drivenWeightShare * traction.dry);
  var wheelTorqueOverGripRatio = (peakWheelForceN / maxDryGripForceN) * diff.burnoutBias;
  var burnoutThresholdThrottle = clampNum((tire.burnoutSlipThreshold / Math.max(0.25, wheelTorqueOverGripRatio)), 0.14, 1.0);
  var canDoDonuts = !!(eng && trans && (
    (veh.drive === 'RWD' && (wheelTorqueOverGripRatio >= 0.85 || tire.id === 'tires_drift' || diff.donutBonus)) ||
    (veh.drive === 'AWD' && wheelTorqueOverGripRatio >= 1.40)
  ));

  // Estimated 0-60 mph, 1/4 mile ET, 1/4 mile trap speed, and Top Speed (aero + gearing limited)
  var propulsionOk = !!(eng && trans);
  var gearLaunchFactor = (trans && trans.finalDrive > 0)
    ? clampNum(Math.pow(effectiveFinalDrive / trans.finalDrive, 0.42), 0.82, 1.24)
    : 1.0;
  var launchMult = (trans ? trans.launchBonus : 1.0) * susp.launchSquatBonus * diff.launchTractionMult * gearLaunchFactor * Math.min(1.25, traction.dry);
  var zeroToSixtySec = propulsionOk
    ? clampNum(Math.pow(lbsPerHp, 0.72) * (1.26 / Math.sqrt(Math.max(0.5, launchMult))), 1.35, 38.0)
    : null;
  var quarterMileSec = propulsionOk
    ? clampNum(5.825 * Math.pow(Math.max(1.0, lbsPerHp), 1 / 3) * (1.04 / Math.pow(Math.max(0.6, launchMult), 0.18)), 6.4, 45.0)
    : null;

  var effectiveDragCd = veh.dragCd + aero.dragCdDelta;
  var aeroFactor = Math.max(0.4, effectiveDragCd * veh.frontalAreaM2);
  var aeroTopSpeedMph = propulsionOk
    ? Math.pow((peakWhp * 745.7) / (0.6125 * aeroFactor), 1 / 3) * MPS_TO_MPH
    : 0;
  var topSpeedMph = aeroTopSpeedMph;
  if (propulsionOk && diff.finalDriveOverride !== null && trans) {
    var rawTopGear = trans.gearRatios[trans.gearRatios.length - 1];
    var pullGear = Math.max(0.74, rawTopGear);
    var gearLimitMph = ((effectiveRedlineRpm / (pullGear * effectiveFinalDrive)) * (2 * Math.PI * wheelRadiusM) / 60) * MPS_TO_MPH;
    var fdFactor = clampNum(Math.pow(trans.finalDrive / effectiveFinalDrive, 0.16), 0.86, 1.12);
    topSpeedMph = Math.min(aeroTopSpeedMph * fdFactor, gearLimitMph);
  }
  topSpeedMph = propulsionOk ? Math.round(clampNum(topSpeedMph, 35, 360)) : 0;

  var quarterMileTrapMph = propulsionOk
    ? Math.round(clampNum(234 * Math.pow(peakWhp / Math.max(400, weightLbs), 1 / 3) * Math.pow(veh.dragCd / Math.max(0.18, effectiveDragCd), 0.14), 45, Math.min(265, topSpeedMph + 15)) * 10) / 10
    : 0;

  // Warnings & Swap Notes
  var warnings = [];
  if (missingRadiator) warnings.push(PART_REMOVAL_RULES.cooling.warning);
  if (missingBrakes) warnings.push(PART_REMOVAL_RULES.brakes.warning);
  if (exhaust.removed) warnings.push(PART_REMOVAL_RULES.exhaust.warning);
  if (!eng) warnings.push(PART_REMOVAL_RULES.engine.warning);
  if (!trans) warnings.push(PART_REMOVAL_RULES.transmission.warning);
  if (ecu.id === 'ecu_kill_mode') {
    warnings.push('Kill-Mode ECU active: heavy cooling load and elevated engine wear (' + engineWearRateMult + 'x). Upgrade radiator and use E85/110 race fuel!');
  }
  if (eng && trans && peakTorqueLbFt > trans.maxTorqueLbFt) {
    warnings.push('Over-torque warning: ' + Math.round(peakTorqueLbFt) + ' lb-ft exceeds ' + trans.name + ' rating (' + trans.maxTorqueLbFt + ' lb-ft). Accelerated transmission wear!');
  }
  if (eng) {
    var swapCheck = checkSwapCompatibility(veh.id, 'engine', eng.id, { sandbox: true });
    if (swapCheck.sandboxSwap && swapCheck.warning) {
      warnings.push(swapCheck.warning);
    }
  }

  return {
    vehicleId: veh.id,
    vehicleName: veh.name,
    category: veh.category,
    drive: veh.drive,
    installedParts: sel,
    weightKg: Math.round(totalWeightKg * 10) / 10,
    weightLbs: weightLbs,
    curbWeightKg: Math.round(curbWeightKg * 10) / 10,
    curbWeightLbs: Math.round(curbWeightKg * KG_TO_LB),
    cargoWeightKg: Math.round(cargoWeightKg * 10) / 10,
    trailerWeightKg: Math.round(trailerWeightKg * 10) / 10,
    peakWhp: Math.round(peakWhp * 10) / 10,
    peakTorqueLbFt: Math.round(peakTorqueLbFt * 10) / 10,
    peakTorqueNm: Math.round(peakTorqueNm * 10) / 10,
    redlineRpm: effectiveRedlineRpm,
    effectiveFinalDrive: Math.round(effectiveFinalDrive * 100) / 100,
    effectiveDragCd: Math.round(effectiveDragCd * 1000) / 1000,
    hpPerTon: Math.round(hpPerTon * 10) / 10,
    lbsPerHp: Math.round(lbsPerHp * 100) / 100,
    kgPerHp: Math.round(kgPerHp * 100) / 100,
    zeroToSixtySec: zeroToSixtySec !== null ? Math.round(zeroToSixtySec * 100) / 100 : null,
    quarterMileSec: quarterMileSec !== null ? Math.round(quarterMileSec * 100) / 100 : null,
    quarterMileTrapMph: quarterMileTrapMph,
    topSpeedMph: topSpeedMph,
    corneringG: Math.round(corneringG * 1000) / 1000,
    cogHeightM: Math.round(totalCogM * 1000) / 1000,
    staticStabilityFactor: Math.round(ssf * 1000) / 1000,
    rolloverLateralG: Math.round(rolloverLateralG * 1000) / 1000,
    rolloverSpeedMphAtRadius: function(radiusM) {
      var r = Math.max(2, (typeof radiusM === 'number' && isFinite(radiusM)) ? radiusM : 30);
      return Math.round(Math.sqrt(rolloverLateralG * G_ACCEL * r) * MPS_TO_MPH * 10) / 10;
    },
    traction: traction,
    brakingG: Math.round(brakingG * 1000) / 1000,
    coolingLoadKw: Math.round(coolingLoadKw * 10) / 10,
    coolingCapacityKw: Math.round(coolingCapacityKw * 10) / 10,
    coolingMarginKw: Math.round(coolingMarginKw * 10) / 10,
    overheatRisk: overheatRisk,
    estimatedOverheatSec: estimatedOverheatSec,
    engineWearRateMult: engineWearRateMult,
    missingRadiator: missingRadiator,
    missingBrakes: missingBrakes,
    crashProtectionMult: crashProtectionMult,
    burnoutThresholdThrottle: Math.round(burnoutThresholdThrottle * 1000) / 1000,
    wheelTorqueOverGripRatio: Math.round(wheelTorqueOverGripRatio * 1000) / 1000,
    canDoDonuts: canDoDonuts,
    computeWheelspin: function(throttle, surface, speedMps) {
      var thr = clampNum(throttle, 0, 1);
      var spd = Math.max(0, (typeof speedMps === 'number' && isFinite(speedMps)) ? speedMps : 0);
      var surfKey = (surface && traction[surface] !== undefined) ? surface : 'dry';
      var surfMu = traction[surfKey];
      var speedDamp = 1.0 / (1.0 + spd * 0.045);
      var forceRatio = (wheelTorqueOverGripRatio * (traction.dry / Math.max(0.15, surfMu))) * thr * speedDamp;
      var excess = Math.max(0, forceRatio - tire.burnoutSlipThreshold);
      var slipRatio = clampNum(excess / Math.max(0.35, tire.burnoutSlipThreshold), 0, 1);
      return {
        slipRatio: Math.round(slipRatio * 1000) / 1000,
        isBurnout: slipRatio > 0.25,
        isDonutReady: canDoDonuts && slipRatio > 0.20 && spd < 18,
        smokeIntensity: Math.round(clampNum(slipRatio * (surfKey === 'dry' ? 1.0 : 0.25), 0, 1) * 1000) / 1000,
        effectiveGrip: Math.round(surfMu * (1.0 - slipRatio * 0.38) * 1000) / 1000
      };
    },
    warnings: warnings
  };
}

/* === dyno.js === */
// Live Dyno Curve API (v1.1.0) — Enforces WHP(rpm) = Torque(rpm) * rpm / 5252 at every sample point!
var DYNO_CROSSOVER_RPM = 5252;

function buildDynoRpmGrid(idleRpm, redlineRpm, sampleCount) {
  var n = Math.round(clampNum(sampleCount || 32, 25, 40));
  var lo = Math.max(0, Math.round(idleRpm || 0));
  var hi = Math.max(lo + 500, Math.round(redlineRpm || 6500));
  var pts = [];
  for (var i = 0; i < n; i++) {
    var rpm = Math.round(lo + ((hi - lo) * i) / (n - 1));
    pts.push(rpm);
  }
  // Guarantee exact 5,252 RPM sample point whenever the rev range spans 5,252 RPM
  if (lo < DYNO_CROSSOVER_RPM && hi > DYNO_CROSSOVER_RPM) {
    var bestIdx = -1;
    var bestDist = Infinity;
    for (var j = 1; j < n - 1; j++) {
      var d = Math.abs(pts[j] - DYNO_CROSSOVER_RPM);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = j;
      }
    }
    if (bestIdx > 0 && pts[bestIdx - 1] < DYNO_CROSSOVER_RPM && pts[bestIdx + 1] > DYNO_CROSSOVER_RPM) {
      pts[bestIdx] = DYNO_CROSSOVER_RPM;
    }
  }
  return pts;
}

function evalBuildTorqueProfile(stats, rpmPoints) {
  var sel = stats.installedParts;
  var eng = (sel.engine && sel.engine !== 'none') ? (ENGINES[sel.engine] || ENGINES.ls_v8) : null;
  if (!eng) {
    return {
      whp: rpmPoints.map(function () { return 0; }),
      torqueLbFt: rpmPoints.map(function () { return 0; }),
      peakWhp: 0,
      peakWhpRpm: 0,
      peakTorque: 0,
      peakTorqueRpm: 0
    };
  }

  var cam = PARTS.camshaft[sel.camshaft] || PARTS.camshaft.cam_stock;
  var intake = PARTS.intake[sel.intake] || PARTS.intake.intake_stock;
  var exhaust = (sel.exhaust === 'none' || sel.exhaust === null) ? PARTS.exhaust.none : (PARTS.exhaust[sel.exhaust] || PARTS.exhaust.exhaust_stock);
  var fuel = PARTS.fuel_tune[sel.fuel_tune] || PARTS.fuel_tune.fuel_91;
  var fi = PARTS.forced_induction[sel.forced_induction] || PARTS.forced_induction.na_stock;
  var isPistonLike = (eng.fuelType !== 'electric' && eng.category !== 'aviation');

  var effRedline = stats.redlineRpm || eng.redlineRpm;
  var rpmSpan = Math.max(500, effRedline - eng.idleRpm);
  var peakShift = isPistonLike ? cam.peakShiftRpm : 0;

  // Step 1: Evaluate raw relative torque shape across RPM points
  var rawTq = [];
  var rawPeakWhp = 0;
  for (var i = 0; i < rpmPoints.length; i++) {
    var rpm = rpmPoints[i];
    if (rpm > effRedline + 50) {
      rawTq.push(null);
      continue;
    }
    // Map current RPM back onto the base engine curve accounting for cam peak shift & redline extension
    var normPos = clampNum((rpm - eng.idleRpm) / rpmSpan, 0, 1);
    var mappedRpm = eng.idleRpm + normPos * (eng.redlineRpm - eng.idleRpm) - peakShift * (1.0 - normPos * 0.45);
    mappedRpm = clampNum(mappedRpm, eng.idleRpm, eng.redlineRpm);

    var baseSample = sampleTorqueCurve(eng.id, mappedRpm, 1.0);
    var tq = baseSample.torqueLbFt;

    if (isPistonLike) {
      // Smooth RPM-band weighting for cam, intake, and exhaust breathing
      var lowW = clampNum(1.0 - normPos * 2.2, 0, 1);
      var topW = clampNum((normPos - 0.45) / 0.55, 0, 1);
      var midW = clampNum(1.0 - lowW - topW, 0, 1);
      var camBand = cam.lowEndMult * lowW + cam.midRangeMult * midW + cam.topEndMult * topW;
      var intakeBand = 1.0 * lowW + intake.midMult * midW + intake.topEndMult * topW;
      var exhaustBand = exhaust.torqueMult * (lowW + midW) + exhaust.topEndMult * topW;
      // Turbo spool ramp for aftermarket turbo kits
      var spoolMult = 1.0;
      if (fi.spoolLagSec > 0.25 && normPos < 0.35) {
        spoolMult = 0.86 + 0.14 * (normPos / 0.35);
      }
      tq = tq * camBand * intakeBand * exhaustBand * spoolMult;
    }

    rawTq.push(tq);
    var candidateWhp = (tq * rpm) / DYNO_CROSSOVER_RPM;
    if (candidateWhp > rawPeakWhp) rawPeakWhp = candidateWhp;
  }

  // Step 2: Normalize so peak WHP matches build's non-nitrous peakWhp, then add exact nitrous flat WHP shot above nitrousMinRpm
  var nitrousWhp = isPistonLike ? fuel.nitrousWhp : 0;
  var targetNonNitrousWhp = Math.max(1, stats.peakWhp - nitrousWhp);
  var scale = rawPeakWhp > 0 ? (targetNonNitrousWhp / rawPeakWhp) : 1.0;

  var whpArr = [];
  var tqArr = [];
  var peakWhp = 0;
  var peakWhpRpm = rpmPoints[0] || 0;
  var peakTorque = 0;
  var peakTorqueRpm = rpmPoints[0] || 0;

  for (var j = 0; j < rpmPoints.length; j++) {
    var r = rpmPoints[j];
    if (rawTq[j] === null) {
      whpArr.push(null);
      tqArr.push(null);
      continue;
    }
    var finalTq = rawTq[j] * scale;
    if (nitrousWhp > 0 && r >= fuel.nitrousMinRpm) {
      // Smooth ramp over 300 RPM window, then exact flat +150 WHP converted via 5252
      var nRamp = clampNum((r - fuel.nitrousMinRpm) / 300, 0, 1);
      finalTq += (nitrousWhp * nRamp * DYNO_CROSSOVER_RPM) / Math.max(1, r);
    }

    // Round torque to 2 decimals, then derive WHP strictly from WHP = Torque * RPM / 5252
    // so the 5,252 RPM crossover is mathematically exact!
    var tqOut = Math.round(finalTq * 100) / 100;
    var whpOut = (r === DYNO_CROSSOVER_RPM)
      ? tqOut
      : Math.round(((tqOut * r) / DYNO_CROSSOVER_RPM) * 100) / 100;

    tqArr.push(tqOut);
    whpArr.push(whpOut);

    if (whpOut > peakWhp) {
      peakWhp = whpOut;
      peakWhpRpm = r;
    }
    if (tqOut > peakTorque) {
      peakTorque = tqOut;
      peakTorqueRpm = r;
    }
  }

  return {
    whp: whpArr,
    torqueLbFt: tqArr,
    peakWhp: Math.round(peakWhp * 10) / 10,
    peakWhpRpm: peakWhpRpm,
    peakTorque: Math.round(peakTorque * 10) / 10,
    peakTorqueRpm: peakTorqueRpm
  };
}

function computeDynoCurve(vehicleId, installedParts, opts) {
  var options = opts || {};
  var veh = getBaseVehicle(vehicleId);
  var modStats = computeBuildStats(veh.id, installedParts || {});
  var baseStats = computeBuildStats(veh.id, {}); // Stock vehicle baseline

  var modEng = (modStats.installedParts.engine && modStats.installedParts.engine !== 'none')
    ? (ENGINES[modStats.installedParts.engine] || ENGINES.ls_v8)
    : ENGINES.ls_v8;
  var baseEng = (baseStats.installedParts.engine && baseStats.installedParts.engine !== 'none')
    ? (ENGINES[baseStats.installedParts.engine] || ENGINES.ls_v8)
    : ENGINES.ls_v8;

  var idleRpm = modEng.idleRpm;
  var maxRedline = modStats.redlineRpm || modEng.redlineRpm;
  var rpmPoints = buildDynoRpmGrid(idleRpm, maxRedline, options.samples || 32);

  var modCurve = evalBuildTorqueProfile(modStats, rpmPoints);
  var baseCurve = evalBuildTorqueProfile(baseStats, rpmPoints);

  return {
    vehicleId: veh.id,
    engineId: modStats.installedParts.engine,
    rpmPoints: rpmPoints,
    whp: modCurve.whp,
    torqueLbFt: modCurve.torqueLbFt,
    baselineWhp: baseCurve.whp,
    baselineTorqueLbFt: baseCurve.torqueLbFt,
    peakWhp: modCurve.peakWhp,
    peakWhpRpm: modCurve.peakWhpRpm,
    peakTorque: modCurve.peakTorque,
    peakTorqueRpm: modCurve.peakTorqueRpm,
    redlineRpm: modStats.redlineRpm,
    baselineRedlineRpm: baseStats.redlineRpm,
    deltaWhp: Math.round((modCurve.peakWhp - baseCurve.peakWhp) * 10) / 10,
    deltaTorque: Math.round((modCurve.peakTorque - baseCurve.peakTorque) * 10) / 10,
    zeroToSixtySec: modStats.zeroToSixtySec,
    quarterMileSec: modStats.quarterMileSec,
    quarterMileTrapMph: modStats.quarterMileTrapMph,
    topSpeedMph: modStats.topSpeedMph,
    curbWeightLbs: modStats.curbWeightLbs,
    hpPerTon: modStats.hpPerTon,
    corneringG: modStats.corneringG
  };
}

/* === wear_flooding.js === */
// Real-Time Part Wear (0..1 green->yellow->orange->red) & Ship Hull Breach / Compartment Flooding / Sinking Physics
// Hot path stepWearAndFlooding(state, dt) is zero-allocation and 60 fps-safe.
var WEAR_BANDS = [
  { band: 'green',  max: 0.30, color: '#22c55e', label: 'Good' },
  { band: 'yellow', max: 0.60, color: '#eab308', label: 'Worn' },
  { band: 'orange', max: 0.85, color: '#f97316', label: 'Critical' },
  { band: 'red',    max: 1.01, color: '#ef4444', label: 'Failed' }
];

function getWearBand(wear) {
  var w = clampNum(wear, 0, 1);
  if (w < 0.30) return { band: 'green',  color: '#22c55e', label: 'Good',     wear: w };
  if (w < 0.60) return { band: 'yellow', color: '#eab308', label: 'Worn',     wear: w };
  if (w < 0.85) return { band: 'orange', color: '#f97316', label: 'Critical', wear: w };
  return { band: 'red', color: '#ef4444', label: 'Failed', wear: w };
}

function createInitialWearState(vehicleType, opts) {
  var type = String(vehicleType || 'car').toLowerCase();
  var o = opts || {};
  var shipPreset = (type === 'cruise_ship') ? BASE_VEHICLES.cruise_ship.shipSpec
    : (type === 'oil_tanker') ? BASE_VEHICLES.oil_tanker.shipSpec
    : BASE_VEHICLES.cargo_ship.shipSpec;

  var isShip = (type === 'ship' || type === 'boat' || type === 'cargo_ship' || type === 'cruise_ship' || type === 'oil_tanker');
  var isAircraft = (type === 'aircraft' || type === 'plane' || type === 'jet' || type === 'helicopter');

  var state = {
    vehicleType: isShip ? 'ship' : (isAircraft ? 'aircraft' : 'ground'),
    elapsedSec: 0,
    // Live control/environment inputs (caller updates these each frame before calling stepWearAndFlooding)
    inputs: {
      rpm: 900,
      redlineRpm: 7000,
      throttle: 0,
      brakeInput: 0,
      speedMps: 0,
      lateralG: 0,
      wheelspin: 0,
      bumpImpact: 0,
      surface: 'dry',
      coolingCapacityKw: 220,
      coolingLoadKw: 120,
      missingRadiator: false,
      missingBrakes: false,
      overTorqueRatio: 0,
      airframeLoadG: 1.0,
      turbineThrottle: 0,
      bilgePumpActive: false
    },
    // Wear values 0..1 (green -> yellow -> orange -> red)
    wear: {
      engine: 0,
      radiator: 0,
      transmission: 0,
      brakes: 0,
      suspension: 0,
      tires: 0,
      turbines: 0,
      hydraulics: 0,
      hull: 0,
      bilgePump: 0
    },
    thermal: {
      coolantTempC: 88,
      oilTempC: 92,
      brakeTempC: 60,
      overheating: false,
      engineSeized: false
    },
    ship: null
  };

  if (isShip) {
    var disp = (o.displacementTonnes || shipPreset.displacementTonnes);
    var resBuoy = (o.reserveBuoyancyM3 || shipPreset.reserveBuoyancyM3);
    var volUnit = resBuoy / 5.0;
    var beam = (o.beamM || shipPreset.beamM);
    var len = (o.lengthM || shipPreset.lengthM);

    state.ship = {
      displacementTonnes: disp,
      reserveBuoyancyM3: resBuoy,
      beamM: beam,
      lengthM: len,
      baseGmM: (o.baseGmM || shipPreset.baseGmM),
      effectiveGmM: (o.baseGmM || shipPreset.baseGmM),
      freeboardM: (o.freeboardM || shipPreset.freeboardM),
      waterplaneAreaM2: (o.waterplaneAreaM2 || shipPreset.waterplaneAreaM2),
      bilgePumpCapacityM3s: (o.bilgePumpCapacityM3s || shipPreset.bilgePumpCapacityM3s),
      waterDensityTpm3: 1.025,
      totalFloodedWaterM3: 0,
      netIngressRateM3s: 0,
      reserveBuoyancyPct: 100,
      listAngleDeg: 0,
      trimAngleDeg: 0,
      draftIncreaseM: 0,
      status: 'nominal',
      compartments: [
        { id: 'bow',         volumeM3: volUnit * 0.85, waterM3: 0, breachAreaM2: 0, headM: 3.2, portStbdArmM:  0.0,         foreAftArmM:  len * 0.34, bulkheadSealed: true, patched: false },
        { id: 'mid_port',    volumeM3: volUnit * 1.10, waterM3: 0, breachAreaM2: 0, headM: 4.5, portStbdArmM: -beam * 0.28, foreAftArmM:  len * 0.04, bulkheadSealed: true, patched: false },
        { id: 'mid_stbd',    volumeM3: volUnit * 1.10, waterM3: 0, breachAreaM2: 0, headM: 4.5, portStbdArmM:  beam * 0.28, foreAftArmM:  len * 0.04, bulkheadSealed: true, patched: false },
        { id: 'engine_room', volumeM3: volUnit * 1.15, waterM3: 0, breachAreaM2: 0, headM: 5.0, portStbdArmM:  0.0,         foreAftArmM: -len * 0.14, bulkheadSealed: true, patched: false },
        { id: 'stern',       volumeM3: volUnit * 0.80, waterM3: 0, breachAreaM2: 0, headM: 3.5, portStbdArmM:  0.0,         foreAftArmM: -len * 0.35, bulkheadSealed: true, patched: false }
      ]
    };
  }

  return state;
}

function stepWearAndFlooding(state, dt) {
  if (!state || !state.wear) return state;
  var stepDt = clampNum(dt, 0, 0.25);
  if (stepDt <= 0) return state;

  state.elapsedSec += stepDt;
  var inp = state.inputs;
  var w = state.wear;
  var th = state.thermal;

  if (inp && th) {
    var redline = inp.redlineRpm > 500 ? inp.redlineRpm : 7000;
    var rpmRatio = clampNum((inp.rpm || 0) / redline, 0, 1.35);
    var thr = clampNum(inp.throttle || 0, 0, 1);
    var brk = clampNum(inp.brakeInput || 0, 0, 1);
    var spd = inp.speedMps > 0 ? inp.speedMps : 0;
    var latG = Math.abs(inp.lateralG || 0);
    var spin = clampNum(inp.wheelspin || 0, 0, 1);
    var bump = clampNum(inp.bumpImpact || 0, 0, 2);

    // 1. Thermal model (rapid overheat if radiator missing!)
    var heatGenKw = (inp.coolingLoadKw || 120) * (0.18 + 0.82 * thr * (0.4 + 0.6 * rpmRatio));
    var effCoolKw = inp.missingRadiator
      ? 6.0
      : (inp.coolingCapacityKw || 220) * (1.0 - w.radiator * 0.65) * (0.75 + Math.min(0.45, spd * 0.015));
    var netHeatKw = heatGenKw - effCoolKw;
    var tempTargetC = 88 + (netHeatKw > 0 ? netHeatKw * 0.45 : netHeatKw * 0.08);
    var thermalRate = inp.missingRadiator ? 0.085 : 0.032;
    if (inp.missingRadiator && (thr > 0.1 || rpmRatio > 0.2)) {
      // Direct boil-over rise (~1.6 to 2.5 C/sec under load -> hits 125C+ in ~25-45s)
      th.coolantTempC += (1.15 + 1.65 * thr) * stepDt;
    } else {
      th.coolantTempC += (tempTargetC - th.coolantTempC) * thermalRate * stepDt;
    }
    th.coolantTempC = clampNum(th.coolantTempC, 20, 175);
    th.oilTempC = clampNum(th.oilTempC + ((th.coolantTempC + 8 + thr * 14) - th.oilTempC) * 0.04 * stepDt, 20, 185);
    th.overheating = th.coolantTempC >= 112;

    // 2. Engine wear
    var redlineStress = rpmRatio > 0.90 ? (1.0 + (rpmRatio - 0.90) * 18.0) : 1.0;
    var heatStress = th.coolantTempC > 112 ? (1.0 + (th.coolantTempC - 112) * 0.35) : 1.0;
    var engRate = (0.00018 + 0.00075 * thr * rpmRatio) * redlineStress * heatStress;
    if (inp.missingRadiator && th.coolantTempC > 120) engRate *= 3.5;
    w.engine = clampNum(w.engine + engRate * stepDt, 0, 1);
    if (w.engine >= 0.99 || th.coolantTempC >= 158) {
      th.engineSeized = true;
    }

    // 3. Radiator wear
    if (inp.missingRadiator) {
      w.radiator = 1.0;
    } else {
      var radStress = (netHeatKw > 0 ? (1.0 + netHeatKw * 0.015) : 0.4);
      w.radiator = clampNum(w.radiator + 0.00010 * radStress * stepDt, 0, 1);
    }

    // 4. Transmission wear
    var overTq = inp.overTorqueRatio > 0 ? (1.0 + inp.overTorqueRatio * 8.0) : 1.0;
    w.transmission = clampNum(w.transmission + (0.00012 + 0.00060 * thr * (0.5 + spin)) * overTq * stepDt, 0, 1);

    // 5. Brake heat & wear
    if (inp.missingBrakes) {
      w.brakes = 1.0;
    } else {
      var brakePower = brk * spd * 0.08;
      th.brakeTempC = clampNum(th.brakeTempC + (brakePower * 4.5 - (th.brakeTempC - 35) * (0.04 + spd * 0.003)) * stepDt, 20, 950);
      var brakeHeatMult = th.brakeTempC > 450 ? 2.8 : 1.0;
      w.brakes = clampNum(w.brakes + (0.00035 * brk * (0.3 + spd * 0.04)) * brakeHeatMult * stepDt, 0, 1);
    }

    // 6. Suspension wear
    var roughMult = (inp.surface === 'gravel') ? 2.4 : ((inp.surface === 'snow') ? 1.3 : 1.0);
    w.suspension = clampNum(w.suspension + (0.00008 * spd * 0.05 * roughMult + 0.0005 * latG + 0.006 * bump) * stepDt, 0, 1);

    // 7. Tire wear (burnouts & high lateral G chew rubber quickly!)
    var tireRate = 0.00006 * spd * 0.04 + 0.0018 * latG * latG + 0.012 * spin + 0.0012 * brk * (spd > 1 ? 1 : 0);
    w.tires = clampNum(w.tires + tireRate * stepDt, 0, 1);

    // 8. Aircraft-specific turbine & hydraulics wear
    if (state.vehicleType === 'aircraft') {
      var turbThr = clampNum(inp.turbineThrottle || thr, 0, 1.15);
      var loadG = Math.abs((inp.airframeLoadG || 1.0) - 1.0);
      var turbStress = turbThr > 0.95 ? 4.5 : 1.0;
      w.turbines = clampNum(w.turbines + (0.00022 + 0.0011 * turbThr) * turbStress * stepDt, 0, 1);
      w.hydraulics = clampNum(w.hydraulics + (0.00018 + 0.0014 * loadG + 0.0008 * latG) * stepDt, 0, 1);
    }
  }

  // 9. Ship Hull Breach -> Compartment Flooding -> Listing Angle -> Sinking Math
  var ship = state.ship;
  if (ship && ship.compartments) {
    var comps = ship.compartments;
    var n = comps.length;
    var totalWater = 0;
    var totalBreach = 0;
    var totalIngress = 0;
    var floodedCount = 0;
    var partialFreeSurface = 0;
    var heelingMoment = 0;
    var trimMoment = 0;

    // Count flooded compartments for bilge pump distribution
    for (var i = 0; i < n; i++) {
      if (comps[i].waterM3 > 0.01 || comps[i].breachAreaM2 > 0) floodedCount++;
    }

    var pumpActive = !!(inp && inp.bilgePumpActive);
    var pumpTotalOut = pumpActive
      ? ship.bilgePumpCapacityM3s * Math.max(0.25, 1.0 - w.bilgePump * 0.70)
      : 0;
    var pumpPerComp = floodedCount > 0 ? (pumpTotalOut / floodedCount) : 0;

    if (pumpActive && floodedCount > 0) {
      w.bilgePump = clampNum(w.bilgePump + 0.00035 * stepDt, 0, 1);
    }

    for (var j = 0; j < n; j++) {
      var c = comps[j];
      var effBreach = c.breachAreaM2 > 0 ? (c.patched ? c.breachAreaM2 * 0.08 : c.breachAreaM2) : 0;
      totalBreach += effBreach;

      // Torricelli's Law water ingress: Q = Cd * A * sqrt(2 * g * head)
      var fillFrac = c.volumeM3 > 0 ? clampNum(c.waterM3 / c.volumeM3, 0, 1) : 1;
      var effHead = Math.max(0.2, (c.headM + ship.draftIncreaseM) * (1.0 - fillFrac * 0.65));
      var qIn = effBreach > 0 ? (0.62 * effBreach * Math.sqrt(2.0 * G_ACCEL * effHead)) : 0;
      var qOut = (c.waterM3 > 0 || qIn > 0) ? pumpPerComp : 0;

      var netQ = qIn - qOut;
      c.waterM3 = clampNum(c.waterM3 + netQ * stepDt, 0, c.volumeM3);
      totalIngress += netQ;
      totalWater += c.waterM3;

      var newFill = c.volumeM3 > 0 ? (c.waterM3 / c.volumeM3) : 0;
      if (newFill > 0.05 && newFill < 0.95) {
        partialFreeSurface += 1;
      }

      // Asymmetric water mass produces heeling (list) and pitching (trim) moments
      var waterTonnes = c.waterM3 * ship.waterDensityTpm3;
      heelingMoment += waterTonnes * c.portStbdArmM;
      trimMoment += waterTonnes * c.foreAftArmM;
    }

    // Hull wear scales with breach area
    if (totalBreach > 0) {
      w.hull = clampNum(w.hull + Math.min(0.05, totalBreach * 0.004) * stepDt, 0, 1);
    }

    // Free-surface effect degrades metacentric height GM
    var fseLoss = partialFreeSurface * (ship.baseGmM * 0.16);
    var effGm = Math.max(0.18, ship.baseGmM - fseLoss);
    ship.effectiveGmM = effGm;

    var totalDispTonnes = ship.displacementTonnes + totalWater * ship.waterDensityTpm3;
    var tanList = heelingMoment / Math.max(100, totalDispTonnes * effGm);
    ship.listAngleDeg = clampNum(Math.atan(tanList) * (180 / Math.PI), -90, 90);

    var gml = ship.lengthM * 0.85;
    var tanTrim = trimMoment / Math.max(500, totalDispTonnes * gml);
    ship.trimAngleDeg = clampNum(Math.atan(tanTrim) * (180 / Math.PI), -45, 45);

    ship.totalFloodedWaterM3 = totalWater;
    ship.netIngressRateM3s = totalIngress;
    ship.draftIncreaseM = totalWater / Math.max(50, ship.waterplaneAreaM2);
    ship.reserveBuoyancyPct = clampNum(100 * (1.0 - totalWater / Math.max(1, ship.reserveBuoyancyM3)), 0, 100);

    var absList = Math.abs(ship.listAngleDeg);
    if (ship.reserveBuoyancyPct <= 0.1 || ship.draftIncreaseM >= ship.freeboardM * 1.15) {
      ship.status = 'sunk';
    } else if (ship.reserveBuoyancyPct < 18 || ship.draftIncreaseM >= ship.freeboardM * 0.85) {
      ship.status = 'sinking';
    } else if (absList >= 35) {
      ship.status = 'capsizing';
    } else if (absList >= 6) {
      ship.status = 'listing';
    } else if (totalWater > 1.0 || totalBreach > 0) {
      ship.status = 'taking_water';
    } else {
      ship.status = 'nominal';
    }
  }

  return state;
}

/* === repairs.js === */
// Interactive Real-Life Mechanic & Roadside Repair Procedures
var REPAIR_PROCEDURES = {
  flat_tire_change: {
    id: 'flat_tire_change',
    title: 'Flat Tire Change (Star Lug-Nut Sequence)',
    category: 'roadside',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    toolsRequired: ['Wheel chocks', 'Lug wrench / breaker bar', 'Scissor or floor jack', 'Inflated spare tire', 'Torque wrench (recommended)'],
    safetyWarnings: [
      'Pull completely off the roadway onto flat, firm ground and turn on hazard lights.',
      'Never crawl underneath a vehicle supported only by a roadside jack.'
    ],
    steps: [
      {
        id: 'park_and_chock',
        order: 1,
        action: 'Set parking brake and chock the diagonally opposite wheel',
        detail: 'Shift into Park (or 1st gear), pull the parking brake firmly, and wedge wheel chocks behind/in front of the tire opposite the flat.',
        whyItMatters: 'Once you lift one corner of the car, the remaining tires carry the load — chocking prevents the car from rolling off the jack.',
        mistakeWarning: 'Skipping wheel chocks can let the car roll and collapse the jack while the wheel is off.',
        targetPart: 'tires',
        sequenceHint: 'Always stabilize the vehicle before touching a lug nut or jack.'
      },
      {
        id: 'crack_lugs_on_ground',
        order: 2,
        action: 'Loosen (crack) all lug nuts 1/2 turn while the tire is still on the ground',
        detail: 'Turn each lug nut counter-clockwise about half a turn — do NOT remove them yet.',
        whyItMatters: 'The weight of the car on the pavement stops the wheel from spinning while you apply heavy force to break the nuts free.',
        mistakeWarning: 'If you jack the car up first, the wheel will just spin freely when you push on the lug wrench.',
        targetPart: 'tires',
        sequenceHint: 'Crack lugs BEFORE raising the jack.'
      },
      {
        id: 'jack_at_pinch_weld',
        order: 3,
        action: 'Place jack on the reinforced pinch weld / frame rail and lift until tire clears ground',
        detail: 'Position the jack saddle on the factory lift point near the flat tire and raise the vehicle until the flat tire is 1–2 inches off the pavement.',
        whyItMatters: 'Factory pinch welds and frame rails are reinforced to support the car weight; lifting on plastic trim or thin floor pans can crush the body or slip.',
        mistakeWarning: 'Jacking on thin floor panels can punch through the underbody or cause the jack to kick out.',
        targetPart: 'suspension',
        sequenceHint: 'Use the reinforced pinch weld or frame rail.'
      },
      {
        id: 'swap_wheel',
        order: 4,
        action: 'Remove lug nuts, pull off flat tire, and mount the spare wheel flush on the hub',
        detail: 'Unscrew the loosened lug nuts, lift the flat straight off the studs, and slide the spare onto the studs until it sits flat against the rotor hat.',
        whyItMatters: 'Seating the wheel flush against the hub prevents wobble and keeps the studs from taking shear loads.',
        mistakeWarning: 'Leaving rust or debris between the hub and rim causes wheel vibration and loose lugs later.',
        targetPart: 'tires',
        sequenceHint: 'Slide the flat tire under the frame rail as a backup safety catch while swapping.'
      },
      {
        id: 'hand_tighten_star',
        order: 5,
        action: 'Hand-thread and snug lug nuts in a STAR / criss-cross pattern (1-3-5-2-4)',
        detail: 'Thread every nut by hand to avoid cross-threading, then snug them evenly in a 5-lug star sequence: 1 → 3 → 5 → 2 → 4.',
        whyItMatters: 'Tightening in a star pattern pulls the wheel evenly onto the hub face so the brake rotor cannot warp and the rim centers perfectly.',
        mistakeWarning: 'Tightening in a circle (1-2-3-4-5) can cock the wheel slightly off-center and warp the brake rotor.',
        targetPart: 'tires',
        sequenceHint: 'Star pattern: 1-3-5-2-4 (or cross pattern 1-3-2-4 on 4-lug hubs).'
      },
      {
        id: 'lower_and_final_torque',
        order: 6,
        action: 'Lower vehicle to the ground and final-torque lug nuts in star order (1-3-5-2-4)',
        detail: 'Lower the jack until the tire bears weight, remove the jack, and torque every lug nut firmly in the same star pattern (typically 80–100 lb-ft for passenger cars).',
        whyItMatters: 'Final torquing on the ground lets you hit full clamping spec without spinning the wheel or shaking the car on a jack.',
        mistakeWarning: 'Forgetting the final ground torque can cause lug nuts to back off while driving!',
        targetPart: 'tires',
        sequenceHint: 'Double-check every lug in star order and re-check after 25 miles.'
      }
    ]
  },

  jump_start_battery: {
    id: 'jump_start_battery',
    title: 'Jump-Starting a Dead Battery (Safe Red/Black Clamp Order)',
    category: 'roadside',
    difficulty: 'beginner',
    estimatedMinutes: 10,
    toolsRequired: ['Heavy-gauge jumper cables', 'Donor vehicle with healthy 12V battery', 'Safety glasses / gloves'],
    safetyWarnings: [
      'Both vehicles must be OFF with parking brakes set before connecting cables.',
      'Never let the red (+) and black (-) clamps touch each other while connected to a battery.',
      'Never connect the final negative clamp directly to the dead battery negative post — batteries vent flammable hydrogen gas!'
    ],
    steps: [
      {
        id: 'position_and_shut_off',
        order: 1,
        action: 'Park donor vehicle nose-to-nose (not touching), shut OFF both ignitions',
        detail: 'Turn off headlights, radio, and engines on both vehicles, and open both hoods to locate the positive (+) and negative (-) terminals.',
        whyItMatters: 'Shutting off electronics prevents voltage spikes from damaging engine computers (ECUs) when cables connect.',
        mistakeWarning: 'Touching bumpers or leaving accessories on can cause short circuits or ECU surge damage.',
        targetPart: 'engine',
        sequenceHint: 'Both cars OFF first.'
      },
      {
        id: 'red_to_dead_pos',
        order: 2,
        action: 'Clamp RED (+) cable to the DEAD battery positive (+) terminal',
        detail: 'Attach one red clamp securely to the positive (+) post on the dead battery.',
        whyItMatters: 'Starting with the dead positive terminal keeps the other end of the cable unpowered while you work near the dead battery.',
        mistakeWarning: 'Connecting the donor first makes the loose red clamp live and capable of shorting against metal.',
        targetPart: 'engine',
        sequenceHint: 'Clamp #1: RED -> Dead (+)'
      },
      {
        id: 'red_to_donor_pos',
        order: 3,
        action: 'Clamp the other RED (+) cable to the DONOR battery positive (+) terminal',
        detail: 'Attach the second red clamp to the positive (+) post on the working donor battery.',
        whyItMatters: 'Both positive posts are now linked cleanly before completing the ground circuit.',
        mistakeWarning: 'Double-check polarity (+ to +) — reversing polarity can blow main fuses and fry alternators.',
        targetPart: 'engine',
        sequenceHint: 'Clamp #2: RED -> Donor (+)'
      },
      {
        id: 'black_to_donor_neg',
        order: 4,
        action: 'Clamp BLACK (-) cable to the DONOR battery negative (-) terminal',
        detail: 'Attach one black clamp securely to the negative (-) post on the donor battery.',
        whyItMatters: 'Prepares the ground return path while keeping the final spark-producing connection away from the donor battery.',
        mistakeWarning: 'Keep the free black clamp clear of the red clamps and moving belts.',
        targetPart: 'engine',
        sequenceHint: 'Clamp #3: BLACK -> Donor (-)'
      },
      {
        id: 'black_to_dead_ground',
        order: 5,
        action: 'Clamp final BLACK (-) cable to unpainted bare metal ground on the DEAD car (away from battery)',
        detail: 'Clip the final black clamp onto a clean, unpainted metal bracket or strut-tower bolt on the dead car engine block or chassis, well away from the battery.',
        whyItMatters: 'The final clamp completes the circuit and often makes a spark. Placing it away from the battery keeps any spark far from explosive hydrogen gas vented by a dead battery.',
        mistakeWarning: 'Clamping directly onto the dead battery (-) post can ignite hydrogen gas and explode the battery!',
        targetPart: 'engine',
        sequenceHint: 'Clamp #4: BLACK -> Unpainted metal ground on dead car.'
      },
      {
        id: 'start_and_reverse_remove',
        order: 6,
        action: 'Start donor car, wait 2 minutes, start dead car, then remove clamps in exact REVERSE order (4-3-2-1)',
        detail: 'Run the donor engine at ~1,500 RPM for 2 minutes to charge the dead battery, crank the dead car, then remove: 1) Dead ground black, 2) Donor negative black, 3) Donor positive red, 4) Dead positive red.',
        whyItMatters: 'Reverse removal breaks the ground circuit away from the battery first so there is no spark near battery vents, and keeps the recovered alternator charging.',
        mistakeWarning: 'Disconnecting positive before ground risks shorting the wrench/clamp against the chassis.',
        targetPart: 'engine',
        sequenceHint: 'Remove in reverse: Black ground -> Black donor -> Red donor -> Red dead.'
      }
    ]
  },

  brake_pad_replacement: {
    id: 'brake_pad_replacement',
    title: 'Disc Brake Pad Replacement',
    category: 'garage',
    difficulty: 'intermediate',
    estimatedMinutes: 45,
    toolsRequired: ['Floor jack & rated jack stands', 'Lug wrench', 'Socket set', 'C-clamp or caliper piston compressor', 'Bungee cord / wire hook', 'High-temp silicone brake grease'],
    safetyWarnings: [
      'Always support the vehicle on rated jack stands — NEVER work with only a jack.',
      'Never let the brake caliper hang by its flexible rubber brake hose.',
      'Always pump the brake pedal until firm BEFORE shifting into gear or driving!'
    ],
    steps: [
      {
        id: 'lift_jack_stands_remove_wheel',
        order: 1,
        action: 'Chock rear wheels, lift car, secure on jack stands, and remove the wheel',
        detail: 'Crack lug nuts on the ground, raise the corner, lower onto a rated jack stand, and remove the wheel to expose the brake caliper and rotor.',
        whyItMatters: 'Brake service requires pushing and pulling hard on bolts — jack stands provide rigid mechanical support so the car cannot drop on you.',
        mistakeWarning: 'Working under a hydraulic jack alone is one of the most dangerous garage mistakes.',
        targetPart: 'brakes',
        sequenceHint: 'Jack stands are mandatory.'
      },
      {
        id: 'unbolt_and_hang_caliper',
        order: 2,
        action: 'Unbolt caliper slide pins and hang the caliper from the strut spring with wire',
        detail: 'Remove the two caliper guide-pin bolts, slide the caliper off the rotor, and suspend it using a wire hook or bungee cord.',
        whyItMatters: 'Hanging the caliper by the rubber brake hose stretches and tears the internal hydraulic braiding, which can cause sudden brake failure later.',
        mistakeWarning: 'Letting the heavy caliper dangle from the brake hose can internally rupture the line.',
        targetPart: 'brakes',
        sequenceHint: 'Support the caliper with wire or a bungee cord — never the hose.'
      },
      {
        id: 'compress_piston_watch_fluid',
        order: 3,
        action: 'Pop master cylinder cap and slowly compress caliper piston flush',
        detail: 'Check the brake fluid reservoir under the hood so it does not overflow, then use a C-clamp with an old pad to push the caliper piston smoothly back into its bore.',
        whyItMatters: 'New brake pads are much thicker than worn pads — pushing the piston back creates clearance while returning fluid to the reservoir.',
        mistakeWarning: 'Forcing the piston crooked can score the bore seal; overflowing brake fluid eats car paint.',
        targetPart: 'brakes',
        sequenceHint: 'Watch the reservoir level as you compress slowly.'
      },
      {
        id: 'grease_pins_install_new_pads',
        order: 4,
        action: 'Clean hardware clips, lubricate slide pins, seat new pads, and bolt caliper back on',
        detail: 'Apply high-temp silicone brake grease to the slide pins and pad ear contact points (never on pad friction faces or rotor!), snap new pads into the bracket, reinstall caliper, and torque bolts.',
        whyItMatters: 'Smoothly sliding pins ensure both inner and outer pads wear evenly and release cleanly without dragging or overheating the rotor.',
        mistakeWarning: 'Getting grease on the rotor or friction material severely reduces stopping power.',
        targetPart: 'brakes',
        sequenceHint: 'Grease metal-to-metal slide points only; keep friction surfaces spotless.'
      },
      {
        id: 'reinstall_wheel_and_pump_pedal',
        order: 5,
        action: 'Reinstall wheel (star torque) and PUMP THE BRAKE PEDAL 5–8 times until firm before driving',
        detail: 'Torque lug nuts in star order on the ground, sit in the driver seat, and press the brake pedal repeatedly until it feels solid and high.',
        whyItMatters: 'Compressing the piston left a gap between the new pads and the rotor. The first few pumps move the piston back out — without pumping, your first stop will have ZERO brakes!',
        mistakeWarning: 'Driving away without pumping the pedal causes the pedal to go straight to the floor on your first stop.',
        targetPart: 'brakes',
        sequenceHint: 'NEVER shift into Drive or Reverse until the brake pedal feels rock-solid.'
      }
    ]
  },

  overheating_radiator_fix: {
    id: 'overheating_radiator_fix',
    title: 'Overheating Radiator Roadside Emergency Fix',
    category: 'roadside',
    difficulty: 'beginner',
    estimatedMinutes: 25,
    toolsRequired: ['Heavy rag / gloves', '50/50 premixed coolant or distilled water', 'Flashlight', 'Basic screwdriver for hose clamps'],
    safetyWarnings: [
      'NEVER open a hot radiator cap! Pressurized coolant above 100 C erupts into boiling steam and causes severe burns.',
      'Wait at least 20–30 minutes until the upper radiator hose feels cool and soft before opening.'
    ],
    steps: [
      {
        id: 'heater_max_pull_over',
        order: 1,
        action: 'Turn A/C OFF, crank cabin HEATER to MAX hot, and pull over safely',
        detail: 'Immediately switch off air conditioning (which adds heat load) and turn cabin heat + blower fan to maximum while gliding to a safe shoulder.',
        whyItMatters: 'The cabin heater core is a mini radiator — blowing air across it pulls real heat out of the engine coolant right away.',
        mistakeWarning: 'Keeping A/C on or continuing to drive at redline can warp aluminum cylinder heads in under a minute.',
        targetPart: 'cooling',
        sequenceHint: 'Heater MAX = emergency auxiliary radiator.'
      },
      {
        id: 'shut_off_and_cool_down',
        order: 2,
        action: 'Shut off the engine, pop the hood, and WAIT until completely cool — NEVER open a hot cap',
        detail: 'Turn off the ignition, latch the hood open to vent heat, and wait 20–30 minutes until the upper radiator hose is cool and easy to squeeze.',
        whyItMatters: 'Cooling systems run at 15–18 psi, raising coolant boiling point above 120 C. Cracking the cap hot drops pressure instantly and flash-boils coolant into your face.',
        mistakeWarning: 'Opening a pressurized hot radiator cap causes instant scalding steam eruption!',
        targetPart: 'cooling',
        sequenceHint: 'Test upper radiator hose — if rock hard or hot, WAIT.'
      },
      {
        id: 'inspect_hoses_belt_fans',
        order: 3,
        action: 'Inspect radiator hoses, serpentine belt, electric fans, and look for coolant leaks',
        detail: 'Check for split hoses, loose hose clamps, a snapped belt, or green/orange/pink puddles under the front of the vehicle.',
        whyItMatters: 'Adding coolant without checking for a blown hose or snapped belt just dumps new fluid straight onto the ground.',
        mistakeWarning: 'Missing a snapped water-pump belt means coolant will not circulate even when full.',
        targetPart: 'cooling',
        sequenceHint: 'Look for wet steam trails, loose clamps, or broken belts.'
      },
      {
        id: 'top_off_and_burp_air',
        order: 4,
        action: 'Slowly open cap with a thick rag, top off 50/50 coolant, and burp trapped air pockets',
        detail: 'Crack the cap to the first safety stop to vent any residual pressure, remove it, fill with 50/50 coolant/distilled water, and briefly idle with cabin heat on while watching bubbles purge.',
        whyItMatters: 'Air pockets trapped near the thermostat or cylinder head block coolant flow and cause immediate repeat overheating.',
        mistakeWarning: 'Pouring ice-cold water into a scorching-hot dry engine block can crack the iron or aluminum block.',
        targetPart: 'cooling',
        sequenceHint: 'Only refill after cool-down; verify temp gauge stabilizes at normal (~90 C).'
      }
    ]
  },

  ship_hull_patch_bilge: {
    id: 'ship_hull_patch_bilge',
    title: 'Ship Hull Breach Patch & Bilge Pump Damage Control',
    category: 'marine_emergency',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    toolsRequired: ['Watertight bulkhead controls', 'Collision mat / neoprene patch', 'Damage-control wooden wedges & oakum', 'Shoring timber & hydraulic brace', 'Primary & emergency bilge pumps'],
    safetyWarnings: [
      'Flooding water creates a Free-Surface Effect that rapidly reduces ship stability (metacentric height GM) and can capsize a listing vessel.',
      'Close watertight doors immediately before entering adjacent compartments.'
    ],
    steps: [
      {
        id: 'alarm_seal_bulkheads',
        order: 1,
        action: 'Sound General Alarm and close watertight compartment bulkheads to isolate flooding',
        detail: 'Verify crew clear of the flooded space, dog down watertight doors, and seal ventilation dampers to contain water inside the breached compartment.',
        whyItMatters: 'Isolating the breach preserves reserve buoyancy in untouched compartments and stops progressive flooding from sinking the entire ship.',
        mistakeWarning: 'Leaving watertight doors open lets water spill across the hull and accelerates sinking exponentially.',
        targetPart: 'hull',
        sequenceHint: 'Contain first — isolate the breached compartment immediately.'
      },
      {
        id: 'assess_breach_and_list',
        order: 2,
        action: 'Assess breach size/depth below waterline and check ship list angle & GM stability',
        detail: 'Identify whether the hole is port, starboard, or engine room, estimate water head pressure (Torricelli ingress), and read the clinometer list angle.',
        whyItMatters: 'Water pressure rises with depth below the waterline; knowing breach location tells you whether asymmetric weight is pulling the ship toward capsizing.',
        mistakeWarning: 'Ignoring an asymmetric port/starboard breach can push the ship past its 35-degree capsize threshold.',
        targetPart: 'hull',
        sequenceHint: 'Check clinometer (listAngleDeg) and compartment sensors.'
      },
      {
        id: 'deploy_patch_and_shore',
        order: 3,
        action: 'Deploy collision mat / wooden wedges & patch plate, then brace tightly with shoring timber',
        detail: 'Haul a collision mat over the exterior hull breach if accessible, or drive wooden damage-control wedges and a padded steel/wood patch plate over the hole braced against the opposite bulkhead.',
        whyItMatters: 'Even cutting breach area by 90% slashes water ingress below bilge-pump capacity so the pumps can start winning the fight.',
        mistakeWarning: 'Running pumps alone against a wide-open below-waterline gash will not keep up with seawater ingress.',
        targetPart: 'hull',
        sequenceHint: 'Stop or drastically slow inflow BEFORE expecting pumps to empty the space.'
      },
      {
        id: 'activate_bilge_pumps',
        order: 4,
        action: 'Engage primary & emergency bilge pumps and clear suction strainers',
        detail: 'Start electric and diesel-driven emergency bilge pumps routed to the breached compartment, checking overboard discharge flow.',
        whyItMatters: 'Once patch work slows ingress below pump outflow, active bilge pumping restores reserve buoyancy and reduces draft sinkage.',
        mistakeWarning: 'Clogged bilge strainers starve the pump and let water keep rising.',
        targetPart: 'bilgePump',
        sequenceHint: 'Verify netIngressRateM3s turns negative (pumping out faster than water enters).'
      },
      {
        id: 'counter_ballast_monitor',
        order: 5,
        action: 'Transfer ballast / counter-flood symmetrically if needed to reduce list angle and monitor stability',
        detail: 'Shift fuel or ballast water opposite the list carefully (avoiding extra free-surface slosh) until list angle drops toward 0 degrees, then hold reduced speed to port.',
        whyItMatters: 'Bringing the ship upright restores freeboard on the low side so waves cannot pour over the deck edge and capsize the vessel.',
        mistakeWarning: 'Partially filling multiple wide tanks adds free-surface effect and can worsen capsizing risk!',
        targetPart: 'hull',
        sequenceHint: 'Keep list angle near 0 deg and watch reserveBuoyancyPct climb.'
      }
    ]
  }
};

function listRepairProcedures() {
  return Object.keys(REPAIR_PROCEDURES).map(function(id) {
    var p = REPAIR_PROCEDURES[id];
    return {
      id: p.id,
      title: p.title,
      category: p.category,
      difficulty: p.difficulty,
      estimatedMinutes: p.estimatedMinutes,
      stepCount: p.steps.length
    };
  });
}

function getRepairProcedure(id) {
  return REPAIR_PROCEDURES[id] || null;
}

function validateRepairStep(procedureId, stepIndex, actionId) {
  var proc = REPAIR_PROCEDURES[procedureId];
  if (!proc) {
    return {
      valid: false,
      error: 'Unknown repair procedure: ' + procedureId,
      isComplete: false
    };
  }
  var idx = (typeof stepIndex === 'number' && isFinite(stepIndex)) ? Math.floor(stepIndex) : 0;
  if (idx < 0 || idx >= proc.steps.length) {
    return {
      valid: false,
      error: 'Step index out of range (0..' + (proc.steps.length - 1) + ')',
      isComplete: idx >= proc.steps.length
    };
  }
  var expected = proc.steps[idx];
  var valid = (actionId === expected.id);
  var isComplete = valid && (idx === proc.steps.length - 1);
  return {
    valid: valid,
    procedureId: proc.id,
    stepIndex: idx,
    expectedActionId: expected.id,
    providedActionId: actionId,
    step: expected,
    feedback: valid
      ? ('Correct! Step ' + expected.order + ': ' + expected.action)
      : ('Not quite — before doing "' + actionId + '", you should: ' + expected.action),
    whyItMatters: expected.whyItMatters,
    mistakeWarning: valid ? null : expected.mistakeWarning,
    isComplete: isComplete,
    nextStepIndex: valid ? (isComplete ? null : idx + 1) : idx
  };
}

/* === core.js === */
// Public API Assembly for RachelGaragePartsPack v1.1.0
function getEngine(id) {
  return ENGINES[id] || null;
}

function getPart(slot, id) {
  var group = PARTS[slot];
  if (!group) return null;
  return group[id] || null;
}

function evaluatePartRemoval(vehicleId, slot) {
  var veh = getBaseVehicle(vehicleId);
  var rule = getPartRemovalRule(slot);
  return {
    vehicleId: veh.id,
    vehicleName: veh.name,
    slot: rule.slot,
    partName: rule.partName,
    critical: rule.critical,
    confirmTitle: rule.confirmTitle,
    warning: rule.warning,
    consequences: rule.consequences,
    recommendedAlternatives: rule.recommendedAlternatives.slice()
  };
}

function getCatalog() {
  var engineList = Object.keys(ENGINES).map(function(id) {
    var e = ENGINES[id];
    return {
      id: e.id,
      name: e.name,
      category: e.category,
      weightLbs: e.weightLbs,
      peakWhp: e.peakWhp,
      peakTorqueLbFt: e.peakTorqueLbFt,
      redlineRpm: e.redlineRpm,
      sandboxSwappable: e.sandboxSwappable
    };
  });
  var partSlots = {};
  var slots = Object.keys(PARTS);
  for (var i = 0; i < slots.length; i++) {
    var s = slots[i];
    partSlots[s] = Object.keys(PARTS[s]);
  }
  return {
    version: '1.1.0',
    engineCount: engineList.length,
    engines: engineList,
    partSlotCount: slots.length,
    partSlots: partSlots,
    vehicleCount: Object.keys(BASE_VEHICLES).length,
    vehicles: Object.keys(BASE_VEHICLES),
    repairProcedureCount: Object.keys(REPAIR_PROCEDURES).length,
    repairProcedures: Object.keys(REPAIR_PROCEDURES)
  };
}

var RachelGaragePartsPack = {
  VERSION: '1.1.0',
  ENGINES: ENGINES,
  PARTS: PARTS,
  BASE_VEHICLES: BASE_VEHICLES,
  VEHICLE_ALIASES: VEHICLE_ALIASES,
  PART_REMOVAL_RULES: PART_REMOVAL_RULES,
  WEAR_BANDS: WEAR_BANDS,
  REPAIR_PROCEDURES: REPAIR_PROCEDURES,
  getCatalog: getCatalog,
  getEngine: getEngine,
  getPart: getPart,
  getBaseVehicle: getBaseVehicle,
  checkSwapCompatibility: checkSwapCompatibility,
  getPartRemovalRule: getPartRemovalRule,
  evaluatePartRemoval: evaluatePartRemoval,
  sampleTorqueCurve: sampleTorqueCurve,
  computeBuildStats: computeBuildStats,
  computeDynoCurve: computeDynoCurve,
  createInitialWearState: createInitialWearState,
  getWearBand: getWearBand,
  stepWearAndFlooding: stepWearAndFlooding,
  getRepairProcedure: getRepairProcedure,
  listRepairProcedures: listRepairProcedures,
  validateRepairStep: validateRepairStep
};
global.RachelGaragePartsPack = RachelGaragePartsPack;
if (typeof globalThis !== "undefined") globalThis.RachelGaragePartsPack = RachelGaragePartsPack;
})(typeof window !== "undefined" ? window : globalThis);
