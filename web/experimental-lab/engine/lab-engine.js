
"use strict";

// -----------------------------------------------------------------------------
// SCIENTIFIC CONSTANTS (SI)
// -----------------------------------------------------------------------------
const C = 299792458;                 // exact, m/s
const HBAR = 1.054571817e-34;        // J s, approximate CODATA value
const EV = 1.602176634e-19;          // exact, J/eV
const E_CHARGE = 1.602176634e-19;    // exact, C
const EPSILON_0 = 8.8541878128e-12;  // F/m
const G = 6.67430e-11;               // m^3 kg^-1 s^-2
const K_E = 1 / (4 * Math.PI * EPSILON_0);
const BASE_ARENA = 2.74;             // metres, illustrative table-length scale
const TIME_SCALE = 5e-9;             // slower physical-time stepping reduces tunnelling at c
const MAX_PARTICLES = 1600;
const MAX_CELESTIAL_OBJECTS = 256;
const MAX_COLLISION_FRAGMENTS_PER_EVENT = 7;
const IMPACT_COOLDOWN_SECONDS = 0.18;
const AU = 149597870700;
const SOLAR_SYSTEM_VIEW_AU = 75; // Fixed linear view: 75 AU from the Sun to the scene edge.
const MIN_CELESTIAL_RENDER_RADIUS = 0; // Celestial bodies keep their true physical radii at every zoom level.
const RADIATION_CONSTANT = 7.5657e-16;
const INITIAL_PARTICLES = 1100;
const INITIAL_UNIVERSE_RADIUS = 0.14;
const MIN_VISUAL_RADIUS = 0.006;

// Reproducibility: all stochastic model choices use this seeded generator.
// Same seed + same ordered actions reproduces seeded random choices, not validated physics.
let experimentSeed = 20261228;
let randomState = experimentSeed >>> 0;
function seedExperiment(seed) {
  const value = Number(seed);
  if (!Number.isSafeInteger(value) || value < 1 || value > 4294967295) {
    throw new RangeError("Experiment seed must be an integer from 1 to 4294967295.");
  }
  experimentSeed = value;
  randomState = value >>> 0;
}
function randomUnit() {
  let x = randomState >>> 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  randomState = x >>> 0;
  return randomState / 4294967296;
}
const PHYSICS_STEP_SECONDS = 1 / 120;
const MAX_PHYSICS_STEPS_PER_FRAME = 8;
let physicsAccumulator = 0;

// Rest masses in kg. Neutrino mass is an illustrative upper-scale placeholder,
// not a claim that one universal neutrino mass is known.
const SPECIES = {
  photon:{name:"Photon",symbol:"γ",mass:0,charge:0,color:0xffe477,radius:.009,kind:"gauge-boson"},
  gluon:{name:"Gluon (generic)",symbol:"g",mass:0,charge:0,color:0xffd15c,radius:.009,kind:"gauge-boson"},
  gluon1:{name:"Gluon state 1",symbol:"g₁",mass:0,charge:0,color:0xffd15c,radius:.009,kind:"gauge-boson"},
  gluon2:{name:"Gluon state 2",symbol:"g₂",mass:0,charge:0,color:0xffcf50,radius:.009,kind:"gauge-boson"},
  gluon3:{name:"Gluon state 3",symbol:"g₃",mass:0,charge:0,color:0xffbd4d,radius:.009,kind:"gauge-boson"},
  gluon4:{name:"Gluon state 4",symbol:"g₄",mass:0,charge:0,color:0xffaa50,radius:.009,kind:"gauge-boson"},
  gluon5:{name:"Gluon state 5",symbol:"g₅",mass:0,charge:0,color:0xf59a57,radius:.009,kind:"gauge-boson"},
  gluon6:{name:"Gluon state 6",symbol:"g₆",mass:0,charge:0,color:0xe98b62,radius:.009,kind:"gauge-boson"},
  gluon7:{name:"Gluon state 7",symbol:"g₇",mass:0,charge:0,color:0xd98275,radius:.009,kind:"gauge-boson"},
  gluon8:{name:"Gluon state 8",symbol:"g₈",mass:0,charge:0,color:0xc77f91,radius:.009,kind:"gauge-boson"},
  Wplus:{name:"W⁺ boson",symbol:"W⁺",mass:1.434e-25,charge:E_CHARGE,color:0xff9a62,radius:.013,kind:"gauge-boson"},
  Wminus:{name:"W⁻ boson",symbol:"W⁻",mass:1.434e-25,charge:-E_CHARGE,color:0xff7c9a,radius:.013,kind:"gauge-boson"},
  Z:{name:"Z boson",symbol:"Z⁰",mass:1.625e-25,charge:0,color:0x9a8cff,radius:.013,kind:"gauge-boson"},
  higgs:{name:"Higgs boson",symbol:"H⁰",mass:2.23e-25,charge:0,color:0xd9a6ff,radius:.016,kind:"scalar-boson"},
  electron:{name:"Electron",symbol:"e⁻",mass:9.1093837139e-31,charge:-E_CHARGE,color:0x67b7ff,radius:.010,kind:"lepton"},
  positron:{name:"Positron",symbol:"e⁺",mass:9.1093837139e-31,charge:E_CHARGE,color:0xff8bca,radius:.010,kind:"lepton"},
  muon:{name:"Muon",symbol:"μ⁻",mass:1.883531627e-28,charge:-E_CHARGE,color:0x61a7ed,radius:.011,kind:"lepton"},
  antimuon:{name:"Antimuon",symbol:"μ⁺",mass:1.883531627e-28,charge:E_CHARGE,color:0xf28bc5,radius:.011,kind:"lepton"},
  tau:{name:"Tau",symbol:"τ⁻",mass:3.16754e-27,charge:-E_CHARGE,color:0x4389c9,radius:.012,kind:"lepton"},
  antitau:{name:"Antitau",symbol:"τ⁺",mass:3.16754e-27,charge:E_CHARGE,color:0xe678b6,radius:.012,kind:"lepton"},
  nue:{name:"Electron neutrino",symbol:"νₑ",mass:8.9e-38,charge:0,color:0x8dffc5,radius:.008,kind:"lepton"},
  numu:{name:"Muon neutrino",symbol:"νμ",mass:8.9e-38,charge:0,color:0x7ce6b8,radius:.008,kind:"lepton"},
  nutau:{name:"Tau neutrino",symbol:"ντ",mass:8.9e-38,charge:0,color:0x67d9a8,radius:.008,kind:"lepton"},
  antinue:{name:"Electron antineutrino",symbol:"ν̄ₑ",mass:8.9e-38,charge:0,color:0xb0f4d0,radius:.008,kind:"lepton"},
  antinumu:{name:"Muon antineutrino",symbol:"ν̄μ",mass:8.9e-38,charge:0,color:0xa0eac9,radius:.008,kind:"lepton"},
  antinutau:{name:"Tau antineutrino",symbol:"ν̄τ",mass:8.9e-38,charge:0,color:0x90dfbd,radius:.008,kind:"lepton"},
  up:{name:"Up quark",symbol:"u",mass:3.9e-30,charge:2/3*E_CHARGE,color:0xff6868,radius:.009,kind:"quark"},
  antiUp:{name:"Anti-up quark",symbol:"ū",mass:3.9e-30,charge:-2/3*E_CHARGE,color:0xff9a9a,radius:.009,kind:"quark"},
  down:{name:"Down quark",symbol:"d",mass:8.4e-30,charge:-1/3*E_CHARGE,color:0xff875c,radius:.009,kind:"quark"},
  antiDown:{name:"Anti-down quark",symbol:"d̄",mass:8.4e-30,charge:1/3*E_CHARGE,color:0xffb18c,radius:.009,kind:"quark"},
  charm:{name:"Charm quark",symbol:"c",mass:2.27e-27,charge:2/3*E_CHARGE,color:0xf15f9b,radius:.010,kind:"quark"},
  antiCharm:{name:"Anti-charm quark",symbol:"c̄",mass:2.27e-27,charge:-2/3*E_CHARGE,color:0xf69ac0,radius:.010,kind:"quark"},
  strange:{name:"Strange quark",symbol:"s",mass:1.7e-28,charge:-1/3*E_CHARGE,color:0xd97853,radius:.010,kind:"quark"},
  antiStrange:{name:"Anti-strange quark",symbol:"s̄",mass:1.7e-28,charge:1/3*E_CHARGE,color:0xe9a184,radius:.010,kind:"quark"},
  top:{name:"Top quark",symbol:"t",mass:3.08e-25,charge:2/3*E_CHARGE,color:0xc15bdf,radius:.012,kind:"quark"},
  antiTop:{name:"Anti-top quark",symbol:"t̄",mass:3.08e-25,charge:-2/3*E_CHARGE,color:0xd69bea,radius:.012,kind:"quark"},
  bottom:{name:"Bottom quark",symbol:"b",mass:7.5e-27,charge:-1/3*E_CHARGE,color:0xa05bd8,radius:.011,kind:"quark"},
  antiBottom:{name:"Anti-bottom quark",symbol:"b̄",mass:7.5e-27,charge:1/3*E_CHARGE,color:0xc39be9,radius:.011,kind:"quark"},
  proton:{name:"Proton (composite)",symbol:"p⁺",mass:1.67262192595e-27,charge:E_CHARGE,color:0xff995c,radius:.015,kind:"composite"},
  neutron:{name:"Neutron (composite)",symbol:"n⁰",mass:1.67492750056e-27,charge:0,color:0xa99aff,radius:.015,kind:"composite"}
};

// Catalogue astronomique : rayons et masses physiques de référence (SI).
// Pour les nébuleuses/galaxies, le rayon est une dimension caractéristique;
// pour les quasars, il s'agit d'une région d'émission approximative.
const CELESTIAL_CATALOG = {
 sun:{name:"Soleil",category:"Étoiles",subtype:"Étoile de séquence principale",mass:1.98847e30,radius:6.957e8,color:0xffc45c,luminosity:3.828e26,temperature:5772,orbitAU:0,period:0},
 mercury:{name:"Mercure",category:"Planète tellurique",mass:3.3011e23,radius:2.4397e6,color:0x9b9288,orbitAU:.387,period:87.969,eccentricity:.2056,inclinationDeg:7.005},
 venus:{name:"Vénus",category:"Planète tellurique",mass:4.8675e24,radius:6.0518e6,color:0xd9a66e,orbitAU:.723,period:224.701,eccentricity:.0068,inclinationDeg:3.394},
 earth:{name:"Terre",category:"Planète tellurique",mass:5.97237e24,radius:6.371e6,color:0x438de0,orbitAU:1,period:365.256,eccentricity:.0167,inclinationDeg:0},
 mars:{name:"Mars",category:"Planète tellurique",mass:6.4171e23,radius:3.3895e6,color:0xc96b4a,orbitAU:1.524,period:686.98,eccentricity:.0934,inclinationDeg:1.850},
 jupiter:{name:"Jupiter",category:"Géante gazeuse",mass:1.8982e27,radius:6.9911e7,color:0xc99a72,orbitAU:5.204,period:4332.59,eccentricity:.0489,inclinationDeg:1.303},
 saturn:{name:"Saturne",category:"Géante gazeuse",mass:5.6834e26,radius:5.8232e7,color:0xd9c18c,orbitAU:9.583,period:10759.2,eccentricity:.0565,inclinationDeg:2.485},
 uranus:{name:"Uranus",category:"Géante glacée",mass:8.6810e25,radius:2.5362e7,color:0x83cdd2,orbitAU:19.19,period:30688.5,eccentricity:.0457,inclinationDeg:.773},
 neptune:{name:"Neptune",category:"Géante glacée",mass:1.02413e26,radius:2.4622e7,color:0x4568d9,orbitAU:30.07,period:60182,eccentricity:.0113,inclinationDeg:1.770},
 proximaB:{name:"Proxima Centauri b",category:"Exoplanète",mass:7.58e24,radius:7.0e6,color:0x6f9caa,orbitAU:.0485,period:11.186},
 trappist1e:{name:"TRAPPIST-1 e",category:"Exoplanète",mass:4.13e24,radius:5.86e6,color:0x9c8172,orbitAU:.0293,period:6.1},
 kepler22b:{name:"Kepler-22b",category:"Exoplanète",mass:2.15e26,radius:1.53e7,color:0x5d91a7,orbitAU:.85,period:289.9},
 pegasi51b:{name:"51 Pegasi b",category:"Exoplanète",mass:8.73e26,radius:8.58e7,color:0xb58a6d,orbitAU:.052,period:4.23},
 pluto:{name:"Pluton",category:"Planète naine",mass:1.303e22,radius:1.1883e6,color:0xbba99a,orbitAU:39.48,period:90560,eccentricity:.2488,inclinationDeg:17.14},
 ceres:{name:"Cérès",category:"Planète naine",mass:9.3835e20,radius:4.696e5,color:0xb2aaa0,orbitAU:2.77,period:1681.6,eccentricity:.0758,inclinationDeg:10.59},
 eris:{name:"Éris",category:"Planète naine",mass:1.6466e22,radius:1.163e6,color:0xaaa9a5,orbitAU:67.78,period:203830,eccentricity:.44,inclinationDeg:44.0},
 haumea:{name:"Hauméa",category:"Planète naine",mass:4.006e21,radius:8.16e5,color:0xd4d0c8,orbitAU:43.13,period:103774,eccentricity:.19,inclinationDeg:28.2},
 makemake:{name:"Makémaké",category:"Planète naine",mass:3.1e21,radius:7.15e5,color:0xb69b87,orbitAU:45.7,period:112897,eccentricity:.16,inclinationDeg:29.0},
 moon:{name:"Lune",category:"Satellite",mass:7.342e22,radius:1.7374e6,color:0xb8b8b8,orbitAU:1.00257,period:27.322},
 europa:{name:"Europe (Jupiter)",category:"Satellite",mass:4.8e22,radius:1.5608e6,color:0xb8a78d,orbitAU:5.209,period:3.551},
 titan:{name:"Titan",category:"Satellite",mass:1.3452e23,radius:2.5747e6,color:0xd39b57,orbitAU:9.59,period:15.945},
 ganymede:{name:"Ganymède",category:"Satellite",mass:1.4819e23,radius:2.6341e6,color:0x9f9b92,orbitAU:5.211,period:7.155},
 vesta:{name:"Vesta",category:"Astéroïde",mass:2.59076e20,radius:2.62e5,color:0xaaa49d,orbitAU:2.362,period:1325.3,eccentricity:.0889,inclinationDeg:7.14},
 eros:{name:"433 Éros",category:"Astéroïde",mass:6.687e15,radius:8.4e3,color:0xa78f7c,orbitAU:1.46,period:643,eccentricity:.222,inclinationDeg:10.83},
 itokawa:{name:"25143 Itokawa",category:"Astéroïde",mass:3.51e10,radius:1.65e2,color:0x88796d,orbitAU:1.324,period:556.4,eccentricity:.28,inclinationDeg:1.62},
 bennu:{name:"Bennu",category:"Astéroïde",mass:7.329e10,radius:246,color:0x756d62,orbitAU:1.126,period:436.6,eccentricity:.204,inclinationDeg:6.03},
 meteorite:{name:"Météoroïde rocheux",category:"Météoroïde",mass:1.0e12,radius:75,color:0x81766b,orbitAU:1.03,period:382},
 ironMeteor:{name:"Météoroïde métallique",category:"Météoroïde",mass:4.0e12,radius:95,color:0x756d70,orbitAU:1.08,period:405},
 halley:{name:"Comète de Halley",category:"Comète",mass:2.2e14,radius:5.5e3,color:0x9fc3ca,orbitAU:17.8,period:27500,eccentricity:.967,inclinationDeg:162.26},
 ceresComet:{name:"Comète 67P",category:"Comète",mass:9.98e12,radius:2.0e3,color:0x8c8176,orbitAU:3.46,period:2370,eccentricity:.641,inclinationDeg:7.04},
 pallas:{name:"2 Pallas",category:"Astéroïde",mass:2.04e20,radius:2.56e5,color:0xaaa49d,orbitAU:2.773,period:1686,eccentricity:.231,inclinationDeg:34.84},
 juno:{name:"3 Junon",category:"Astéroïde",mass:2.67e19,radius:1.17e5,color:0x9e9387,orbitAU:2.67,period:1593,eccentricity:.256,inclinationDeg:12.99},
 hygiea:{name:"10 Hygiea",category:"Astéroïde",mass:8.32e19,radius:2.17e5,color:0x77766f,orbitAU:3.14,period:2030,eccentricity:.112,inclinationDeg:3.84},
 psyche:{name:"16 Psyché",category:"Astéroïde",mass:2.29e19,radius:1.13e5,color:0x8b8178,orbitAU:2.92,period:1825,eccentricity:.134,inclinationDeg:3.10},
 davida:{name:"511 Davida",category:"Astéroïde",mass:3.0e19,radius:1.51e5,color:0x827d75,orbitAU:3.16,period:2050,eccentricity:.188,inclinationDeg:15.94},
 interamnia:{name:"704 Interamnia",category:"Astéroïde",mass:3.9e19,radius:1.66e5,color:0x8d8982,orbitAU:3.06,period:1955,eccentricity:.151,inclinationDeg:17.3},
 lutetia:{name:"21 Lutetia",category:"Astéroïde",mass:1.7e18,radius:5.0e4,color:0x9b8c7c,orbitAU:2.44,period:1395,eccentricity:.164,inclinationDeg:3.60},
 orcus:{name:"90482 Orcus",category:"Objet transneptunien",mass:6.3e20,radius:4.55e5,color:0xa99f95,orbitAU:39.17,period:89500,eccentricity:.227,inclinationDeg:20.6},
 quaoar:{name:"50000 Quaoar",category:"Objet transneptunien",mass:1.4e21,radius:5.55e5,color:0x9d8d80,orbitAU:43.7,period:105000,eccentricity:.04,inclinationDeg:8.0},
 gonggong:{name:"225088 Gonggong",category:"Objet transneptunien",mass:1.75e21,radius:6.15e5,color:0x9d7770,orbitAU:67.5,period:203000,eccentricity:.50,inclinationDeg:30.7},
 salacia:{name:"120347 Salacia",category:"Objet transneptunien",mass:4.9e20,radius:4.23e5,color:0xaaa39a,orbitAU:42.2,period:100000,eccentricity:.10,inclinationDeg:23.9},
 sedna:{name:"90377 Sedna",category:"Objet transneptunien",mass:1.0e21,radius:5.0e5,color:0x9b7068,orbitAU:506,period:4.14e6,eccentricity:.85,inclinationDeg:11.9},
 charon:{name:"Charon",category:"Satellite",mass:1.586e21,radius:6.06e5,color:0xaaa49b,orbitAU:39.48,period:6.387},
 io:{name:"Io",category:"Satellite",mass:8.93e22,radius:1.8216e6,color:0xd9a85d,orbitAU:5.206,period:1.769},
 callisto:{name:"Callisto",category:"Satellite",mass:1.0759e23,radius:2.4103e6,color:0x77736c,orbitAU:5.216,period:16.689},
 enceladus:{name:"Encelade",category:"Satellite",mass:1.08e20,radius:2.521e5,color:0xe1e4e6,orbitAU:9.59,period:1.370},
 rhea:{name:"Rhéa",category:"Satellite",mass:2.306e21,radius:7.638e5,color:0xb8b1a6,orbitAU:9.59,period:4.518},
 iapetus:{name:"Japet",category:"Satellite",mass:1.806e21,radius:7.345e5,color:0x918b82,orbitAU:9.59,period:79.32},
 miranda:{name:"Miranda",category:"Satellite",mass:6.59e19,radius:2.358e5,color:0xaaa69e,orbitAU:19.19,period:1.413},
 ariel:{name:"Ariel",category:"Satellite",mass:1.35e21,radius:5.789e5,color:0xb6b0a7,orbitAU:19.19,period:2.520},
 umbriel:{name:"Umbriel",category:"Satellite",mass:1.17e21,radius:5.847e5,color:0x77736f,orbitAU:19.19,period:4.144},
 titania:{name:"Titania",category:"Satellite",mass:3.53e21,radius:7.889e5,color:0xb1aaa0,orbitAU:19.19,period:8.706},
 oberon:{name:"Obéron",category:"Satellite",mass:3.01e21,radius:7.614e5,color:0x8c8984,orbitAU:19.19,period:13.463},
 triton:{name:"Triton",category:"Satellite",mass:2.14e22,radius:1.3534e6,color:0xb8c3c6,orbitAU:30.07,period:5.877},
 phobos:{name:"Phobos",category:"Satellite",mass:1.066e16,radius:1.1266e4,color:0x81796f,orbitAU:1.524,period:.319},
 deimos:{name:"Deimos",category:"Satellite",mass:1.476e15,radius:6.2e3,color:0x9a8f83,orbitAU:1.524,period:1.263},
 nereid:{name:"Néréide",category:"Satellite",mass:3.1e19,radius:1.70e5,color:0x9e9a93,orbitAU:30.07,period:360.14},
 sirius:{name:"Sirius A",category:"Étoiles",subtype:"Étoile blanche de séquence principale",mass:2.063e30,radius:1.711e9,color:0xddeaff,luminosity:25.4*3.828e26,temperature:9940},
 siriusB:{name:"Sirius B (naine blanche)",category:"Étoiles",subtype:"Naine blanche",mass:1.018e30,radius:5.8e6,color:0xc9e5ff,luminosity:.026*3.828e26,temperature:25200},
 proxima:{name:"Proxima du Centaure",category:"Étoiles",subtype:"Naine rouge",mass:2.446e29,radius:1.071e8,color:0xff8a55,luminosity:.0017*3.828e26,temperature:3042},
 betelgeuse:{name:"Bételgeuse",category:"Étoiles",subtype:"Supergéante rouge",mass:2.0e31,radius:6.0e11,color:0xff6548,luminosity:1.26e5*3.828e26,temperature:3600},
 rigel:{name:"Rigel",category:"Étoiles",subtype:"Supergéante bleue",mass:3.5e31,radius:5.4e10,color:0x9dbdff,luminosity:1.2e5*3.828e26,temperature:12100},
 neutron:{name:"Étoile à neutrons",category:"Étoiles",subtype:"Étoile à neutrons",mass:2.8e30,radius:1.2e4,color:0x9bdcff,temperature:1e6},
 magnetar:{name:"Magnétar",category:"Étoiles",subtype:"Étoile à neutrons",mass:2.8e30,radius:1.2e4,color:0x9d8bff,temperature:8e6},
 quasar3c273:{name:"Quasar 3C 273",category:"Quasar",mass:1.0e39,radius:1.0e13,color:0xffe6a1,luminosity:1e40,temperature:30000},
 orion:{name:"Nébuleuse d'Orion",category:"Nébuleuse",mass:4.0e34,radius:12*9.4607e15,color:0x9a83db},
 crab:{name:"Nébuleuse du Crabe",category:"Nébuleuse",mass:1.0e31,radius:5.5*9.4607e15,color:0x8c9edc},
 eagle:{name:"Nébuleuse de l'Aigle",category:"Nébuleuse",mass:1.0e34,radius:35*9.4607e15,color:0xc68a9e},
 milkyway:{name:"Voie lactée",category:"Galaxie",mass:1.5e42,radius:5.0e20,color:0x8ba9d8},
 andromeda:{name:"Galaxie d'Andromède",category:"Galaxie",mass:2.5e42,radius:6.0e20,color:0x9e9bd7},
 m87:{name:"Galaxie M87",category:"Galaxie elliptique",mass:1.0e42,radius:4.0e20,color:0xb5a6d8},
 laniakea:{name:"Superamas de Laniakea",category:"Superamas",mass:1.0e46,radius:2.5e23,color:0x7e9cbb}
};

// The display uses metres for positions and m/s for physical velocities.
// TIME_SCALE slows physical time for browser rendering; it does NOT change c.
const translations = {
en:{subtitle:"PARTICLE PHYSICS LABORATORY",particles:"PARTICLES",time:"SIMULATION TIME",expansion:"SPACE SCALE FACTOR",state:"STATE",paused:"PAUSED",running:"RUNNING",hudMode:"3D SPACETIME VIEW",light:"LIGHT SPEED",space:"SPACE SCALE",controls:"DRAG TO ROTATE · SCROLL TO ZOOM",welcome:"SOLAR SYSTEM",intro:"Explore the solar system at linear scale: physical radii and orbital distances are proportional to real values. At 1×, one simulated second equals one real second, so Earth's orbit takes about 365.256 days. Small bodies may be sub-pixel at system-wide zoom; zoom in to observe them without distorting their dimensions.",start:"START EXPERIMENT",add:"ADD PARTICLE",pause:"PAUSE",resume:"RESUME",reset:"RESET",expOn:"EXPANSION: ON",expOff:"EXPANSION: OFF",speed:"SELECTED SPEED",energy:"SELECTED ENERGY",force:"NET FORCE",arena:"ARENA SIZE",ready:"READY · SELECT A PARTICLE TO ADD IT TO THE EXPERIMENT",note:"Model note: particles emerge radially from a tiny central seed. The 4D mode is a world-tube projection: past, present and predicted future slices are shown together. The early universe begins as a tiny distributed hot plasma and expands through compressed inflation, radiation, matter and dark-energy eras. This is qualitative, not a calibrated cosmology or Einstein-equation solver.",added:"PARTICLE ADDED",resetDone:"EXPERIMENT RESET",expansionOn:"COSMIC EXPANSION ENABLED",expansionOff:"COSMIC EXPANSION DISABLED",noThree:"3D ENGINE COULD NOT LOAD. Check the connection to the Three.js CDN."},
fr:{subtitle:"LABORATOIRE DE PHYSIQUE DES PARTICULES",particles:"PARTICULES",time:"TEMPS DE SIMULATION",expansion:"FACTEUR D'ÉCHELLE DE L'ESPACE",state:"ÉTAT",paused:"EN PAUSE",running:"EN COURS",hudMode:"ESPACE-TEMPS EN 3D",light:"VITESSE DE LA LUMIÈRE",space:"ÉCHELLE DE L'ESPACE",controls:"GLISSER POUR TOURNER · MOLETTE POUR ZOOMER",welcome:"SYSTÈME SOLAIRE",intro:"Explorez le système solaire à l’échelle linéaire : tailles physiques et distances orbitales proportionnelles aux valeurs réelles. À 1×, une seconde simulée correspond à une seconde réelle : l’orbite terrestre dure donc environ 365,256 jours. Les petits astres peuvent être invisibles à l’échelle globale ; zoomez pour les observer sans déformer leurs dimensions.",start:"DÉMARRER L'EXPÉRIENCE",add:"AJOUTER UNE PARTICULE",pause:"METTRE EN PAUSE",resume:"REPRENDRE",reset:"REPRENDRE DU DÉBUT",expOn:"EXPANSION : ACTIVE",expOff:"EXPANSION : INACTIVE",speed:"VITESSE SÉLECTIONNÉE",energy:"ÉNERGIE SÉLECTIONNÉE",force:"FORCE NETTE",arena:"TAILLE DE L'ESPACE",ready:"PRÊT · CHOISISSEZ UNE PARTICULE À AJOUTER",note:"Note scientifique : les particules partent radialement d’une minuscule région centrale. Le mode 4D est une projection de lignes d’univers : passé, présent et futur prédit sont visibles ensemble. L’univers primordial commence comme un plasma chaud réparti dans un minuscule volume, puis traverse des phases schématiques d’inflation, de rayonnement, de matière et d’énergie sombre. Ce modèle qualitatif n’est pas une cosmologie calibrée ni un solveur des équations d’Einstein.",added:"PARTICULE AJOUTÉE",resetDone:"EXPÉRIENCE RÉINITIALISÉE",expansionOn:"EXPANSION COSMIQUE ACTIVÉE",expansionOff:"EXPANSION COSMIQUE DÉSACTIVÉE",noThree:"Le moteur 3D n'a pas pu se charger. Vérifiez la connexion au CDN Three.js."},
es:{subtitle:"LABORATORIO DE FÍSICA DE PARTÍCULAS",particles:"PARTÍCULAS",time:"TIEMPO DE SIMULACIÓN",expansion:"FACTOR DE ESCALA DEL ESPACIO",state:"ESTADO",paused:"EN PAUSA",running:"EN CURSO",hudMode:"ESPACIO-TIEMPO 3D",light:"VELOCIDAD DE LA LUZ",space:"ESCALA DEL ESPACIO",controls:"ARRASTRAR PARA GIRAR · RUEDA PARA ZOOM",welcome:"LABORATORIO DE PARTÍCULAS",intro:"Explora un entorno 3D simplificado. Los fotones viajan a c y las partículas masivas permanecen por debajo de c. Es un modelo visual educativo, no una simulación precisa de campos cuánticos.",start:"INICIAR EXPERIMENTO",add:"AÑADIR PARTÍCULA",pause:"PAUSA",resume:"CONTINUAR",reset:"REINICIAR",expOn:"EXPANSIÓN: SÍ",expOff:"EXPANSIÓN: NO",speed:"VELOCIDAD SELECCIONADA",energy:"ENERGÍA SELECCIONADA",force:"FUERZA NETA",arena:"TAMAÑO DE ARENA",ready:"LISTO · ELIGE UNA PARTÍCULA",note:"Nota: c es exacta. Las masas y energías en reposo usan valores de referencia. Las interacciones están simplificadas; quarks y gluones son ilustrativos y no simulan el confinamiento QCD.",added:"PARTÍCULA AÑADIDA",resetDone:"EXPERIMENTO REINICIADO",expansionOn:"EXPANSIÓN CÓSMICA ACTIVADA",expansionOff:"EXPANSIÓN CÓSMICA DESACTIVADA",noThree:"No se pudo cargar el motor 3D. Comprueba la conexión a Three.js."},
de:{subtitle:"LABOR FÜR TEILCHENPHYSIK",particles:"TEILCHEN",time:"SIMULATIONSZEIT",expansion:"RAUM-SKALENFAKTOR",state:"STATUS",paused:"PAUSIERT",running:"LÄUFT",hudMode:"3D-RAUMZEITANSICHT",light:"LICHTGESCHWINDIGKEIT",space:"RAUMSKALA",controls:"ZIEHEN ZUM DREHEN · SCROLLEN ZUM ZOOMEN",welcome:"TEILCHENLABOR",intro:"Eine vereinfachte 3D-Umgebung: Photonen bewegen sich mit c, massive Teilchen bleiben unter c. Dies ist ein pädagogisches Visualisierungsmodell, keine präzise Quantenfeldsimulation.",start:"EXPERIMENT STARTEN",add:"TEILCHEN HINZUFÜGEN",pause:"PAUSE",resume:"FORTSETZEN",reset:"ZURÜCKSETZEN",expOn:"EXPANSION: AN",expOff:"EXPANSION: AUS",speed:"AUSGEWÄHLTE GESCHWINDIGKEIT",energy:"AUSGEWÄHLTE ENERGIE",force:"NETTOKRAFT",arena:"ARENA-GRÖSSE",ready:"BEREIT · TEILCHEN AUSWÄHLEN",note:"Modellhinweis: c ist exakt. Massen und Ruheenergien verwenden Referenzwerte. Wechselwirkungen sind vereinfacht; Quarks und Gluonen sind illustrativ, QCD-Confinement wird nicht simuliert.",added:"TEILCHEN HINZUGEFÜGT",resetDone:"EXPERIMENT ZURÜCKGESETZT",expansionOn:"KOSMISCHE EXPANSION AKTIVIERT",expansionOff:"KOSMISCHE EXPANSION DEAKTIVIERT",noThree:"3D-Engine konnte nicht geladen werden. Prüfe die Verbindung zum Three.js-CDN."},
it:{subtitle:"LABORATORIO DI FISICA DELLE PARTICELLE",particles:"PARTICELLE",time:"TEMPO DI SIMULAZIONE",expansion:"FATTORE DI SCALA DELLO SPAZIO",state:"STATO",paused:"IN PAUSA",running:"IN ESECUZIONE",hudMode:"SPAZIO-TEMPO 3D",light:"VELOCITÀ DELLA LUCE",space:"SCALA DELLO SPAZIO",controls:"TRASCINA PER RUOTARE · SCORRI PER ZOOM",welcome:"LABORATORIO DI PARTICELLE",intro:"Ambiente 3D semplificato: i fotoni viaggiano a c, le particelle massive restano sotto c. È un modello visivo educativo, non una simulazione precisa dei campi quantistici.",start:"AVVIA ESPERIMENTO",add:"AGGIUNGI PARTICELLA",pause:"PAUSA",resume:"RIPRENDI",reset:"RESET",expOn:"ESPANSIONE: ON",expOff:"ESPANSIONE: OFF",speed:"VELOCITÀ SELEZIONATA",energy:"ENERGIA SELEZIONATA",force:"FORZA NETTA",arena:"DIMENSIONE ARENA",ready:"PRONTO · SCEGLI UNA PARTICELLA",note:"Nota: c è esatta. Masse ed energie a riposo usano valori di riferimento. Le interazioni sono semplificate; quark e gluoni sono illustrativi e il confinamento QCD non è simulato.",added:"PARTICELLA AGGIUNTA",resetDone:"ESPERIMENTO RESETTATO",expansionOn:"ESPANSIONE COSMICA ATTIVATA",expansionOff:"ESPANSIONE COSMICA DISATTIVATA",noThree:"Motore 3D non caricato. Controlla la connessione al CDN Three.js."},
pt:{subtitle:"LABORATÓRIO DE FÍSICA DE PARTÍCULAS",particles:"PARTÍCULAS",time:"TEMPO DE SIMULAÇÃO",expansion:"FATOR DE ESCALA DO ESPAÇO",state:"ESTADO",paused:"EM PAUSA",running:"EM EXECUÇÃO",hudMode:"ESPAÇO-TEMPO 3D",light:"VELOCIDADE DA LUZ",space:"ESCALA DO ESPAÇO",controls:"ARRASTE PARA GIRAR · ROLE PARA ZOOM",welcome:"LABORATÓRIO DE PARTÍCULAS",intro:"Ambiente 3D simplificado: fótons viajam a c e partículas massivas permanecem abaixo de c. É um modelo visual educativo, não uma simulação precisa de campos quânticos.",start:"INICIAR EXPERIMENTO",add:"ADICIONAR PARTÍCULA",pause:"PAUSAR",resume:"RETOMAR",reset:"REINICIAR",expOn:"EXPANSÃO: ATIVA",expOff:"EXPANSÃO: INATIVA",speed:"VELOCIDADE SELECIONADA",energy:"ENERGIA SELECIONADA",force:"FORÇA RESULTANTE",arena:"TAMANHO DA ARENA",ready:"PRONTO · ESCOLHA UMA PARTÍCULA",note:"Nota: c é exata. Massas e energias de repouso usam valores de referência. As interações são simplificadas; quarks e glúons são ilustrativos e o confinamento QCD não é simulado.",added:"PARTÍCULA ADICIONADA",resetDone:"EXPERIMENTO REINICIADO",expansionOn:"EXPANSÃO CÓSMICA ATIVADA",expansionOff:"EXPANSÃO CÓSMICA DESATIVADA",noThree:"O motor 3D não carregou. Verifique a conexão ao CDN Three.js."},
nl:{subtitle:"LABORATORIUM VOOR DEELTJESFYSICA",particles:"DEELTJES",time:"SIMULATIETIJD",expansion:"RUIMTESCHAALFACTOR",state:"STATUS",paused:"GEPAUZEERD",running:"ACTIEF",hudMode:"3D-RUIMTETIJD",light:"LICHTSNELHEID",space:"RUIMTESCHAAL",controls:"SLEEP OM TE DRAAIEN · SCROLL OM TE ZOOMEN",welcome:"DEELTJESLABORATORIUM",intro:"Vereenvoudigde 3D-omgeving: fotonen bewegen met c; massieve deeltjes blijven onder c. Dit is een educatief visueel model, geen nauwkeurige kwantumveldsimulatie.",start:"EXPERIMENT STARTEN",add:"DEELTJE TOEVOEGEN",pause:"PAUZE",resume:"HERVATTEN",reset:"RESET",expOn:"EXPANSIE: AAN",expOff:"EXPANSIE: UIT",speed:"GESELECTEERDE SNELHEID",energy:"GESELECTEERDE ENERGIE",force:"NETTOKRACHT",arena:"ARENAFORMAAT",ready:"KLAAR · KIES EEN DEELTJE",note:"Modelopmerking: c is exact. Massa's en rustenergieën gebruiken referentiewaarden. Interacties zijn vereenvoudigd; quarks en gluonen zijn illustratief en QCD-opsluiting wordt niet gesimuleerd.",added:"DEELTJE TOEGEVOEGD",resetDone:"EXPERIMENT GERESSET",expansionOn:"KOSMISCHE EXPANSIE INGESCHAKELD",expansionOff:"KOSMISCHE EXPANSIE UITGESCHAKELD",noThree:"3D-engine kon niet laden. Controleer de verbinding met de Three.js-CDN."},
ar:{subtitle:"مختبر فيزياء الجسيمات",particles:"الجسيمات",time:"زمن المحاكاة",expansion:"عامل مقياس الفضاء",state:"الحالة",paused:"متوقف مؤقتاً",running:"يعمل",hudMode:"عرض الزمكان ثلاثي الأبعاد",light:"سرعة الضوء",space:"مقياس الفضاء",controls:"اسحب للتدوير · مرر للتكبير",welcome:"مختبر الجسيمات",intro:"بيئة ثلاثية الأبعاد مبسطة: تتحرك الفوتونات بسرعة c وتبقى الجسيمات ذات الكتلة دونها. هذا نموذج بصري تعليمي وليس محاكاة دقيقة للحقول الكمومية.",start:"ابدأ التجربة",add:"أضف جسيمًا",pause:"إيقاف مؤقت",resume:"استئناف",reset:"إعادة ضبط",expOn:"التمدد: تشغيل",expOff:"التمدد: إيقاف",speed:"السرعة المحددة",energy:"الطاقة المحددة",force:"القوة المحصلة",arena:"حجم الساحة",ready:"جاهز · اختر جسيمًا لإضافته",note:"ملاحظة: c قيمة دقيقة. الكتل وطاقات السكون قيم مرجعية. التفاعلات مبسطة؛ الكواركات والغلوونات توضيحية ولا تحاكي حبس QCD.",added:"تمت إضافة الجسيم",resetDone:"تمت إعادة ضبط التجربة",expansionOn:"تم تفعيل التمدد الكوني",expansionOff:"تم تعطيل التمدد الكوني",noThree:"تعذر تحميل محرك 3D. تحقق من الاتصال بـ Three.js."},
zh:{subtitle:"粒子物理实验室",particles:"粒子数",time:"模拟时间",expansion:"空间尺度因子",state:"状态",paused:"已暂停",running:"运行中",hudMode:"三维时空视图",light:"光速",space:"空间尺度",controls:"拖动旋转 · 滚轮缩放",welcome:"粒子实验室",intro:"简化的三维粒子物理环境：光子速度固定为 c，有质量粒子的速度低于 c。这是教育性可视化模型，并非精确的量子场模拟。",start:"开始实验",add:"添加粒子",pause:"暂停",resume:"继续",reset:"重置",expOn:"空间膨胀：开",expOff:"空间膨胀：关",speed:"所选速度",energy:"所选能量",force:"合力",arena:"空间大小",ready:"就绪 · 选择粒子并添加",note:"模型说明：c 为精确值。粒子质量和静能采用参考值。相互作用经过简化；夸克和胶子仅作示意，不模拟 QCD 禁闭。",added:"已添加粒子",resetDone:"实验已重置",expansionOn:"已启用宇宙膨胀",expansionOff:"已关闭宇宙膨胀",noThree:"无法加载 3D 引擎。请检查 Three.js CDN 连接。"},
ja:{subtitle:"素粒子物理学研究室",particles:"粒子数",time:"シミュレーション時間",expansion:"空間スケール因子",state:"状態",paused:"一時停止",running:"実行中",hudMode:"3D時空ビュー",light:"光速",space:"空間スケール",controls:"ドラッグで回転 · スクロールでズーム",welcome:"粒子研究室",intro:"簡略化された3D環境です。光子は c で移動し、質量を持つ粒子は c 未満です。これは教育用の視覚モデルであり、精密な量子場シミュレーションではありません。",start:"実験開始",add:"粒子を追加",pause:"一時停止",resume:"再開",reset:"リセット",expOn:"空間膨張：オン",expOff:"空間膨張：オフ",speed:"選択中の速度",energy:"選択中のエネルギー",force:"合力",arena:"アリーナサイズ",ready:"準備完了 · 粒子を選択",note:"モデル注記：c は厳密値です。質量と静止エネルギーは参照値です。相互作用は簡略化され、クォークとグルーオンは模式表示でありQCD閉じ込めは実装していません。",added:"粒子を追加しました",resetDone:"実験をリセットしました",expansionOn:"宇宙膨張を有効化",expansionOff:"宇宙膨張を無効化",noThree:"3Dエンジンを読み込めません。Three.js CDNへの接続を確認してください。"},
ru:{subtitle:"ЛАБОРАТОРИЯ ФИЗИКИ ЧАСТИЦ",particles:"ЧАСТИЦЫ",time:"ВРЕМЯ МОДЕЛИРОВАНИЯ",expansion:"МАСШТАБ ПРОСТРАНСТВА",state:"СОСТОЯНИЕ",paused:"ПАУЗА",running:"РАБОТАЕТ",hudMode:"ТРЁХМЕРНОЕ ПРОСТРАНСТВО-ВРЕМЯ",light:"СКОРОСТЬ СВЕТА",space:"МАСШТАБ ПРОСТРАНСТВА",controls:"ПЕРЕТАСКИВАЙТЕ ДЛЯ ПОВОРОТА · КОЛЕСО ДЛЯ МАСШТАБА",welcome:"ЛАБОРАТОРИЯ ЧАСТИЦ",intro:"Упрощённая 3D-среда: фотоны движутся со скоростью c, массивные частицы остаются ниже c. Это учебная визуальная модель, а не точная симуляция квантовых полей.",start:"НАЧАТЬ ЭКСПЕРИМЕНТ",add:"ДОБАВИТЬ ЧАСТИЦУ",pause:"ПАУЗА",resume:"ПРОДОЛЖИТЬ",reset:"СБРОС",expOn:"РАСШИРЕНИЕ: ВКЛ",expOff:"РАСШИРЕНИЕ: ВЫКЛ",speed:"ВЫБРАННАЯ СКОРОСТЬ",energy:"ВЫБРАННАЯ ЭНЕРГИЯ",force:"СУММАРНАЯ СИЛА",arena:"РАЗМЕР АРЕНЫ",ready:"ГОТОВО · ВЫБЕРИТЕ ЧАСТИЦУ",note:"Примечание: c — точное значение. Массы и энергии покоя приведены по справочным значениям. Взаимодействия упрощены; кварки и глюоны показаны схематично, конфайнмент КХД не моделируется.",added:"ЧАСТИЦА ДОБАВЛЕНА",resetDone:"ЭКСПЕРИМЕНТ СБРОШЕН",expansionOn:"КОСМИЧЕСКОЕ РАСШИРЕНИЕ ВКЛЮЧЕНО",expansionOff:"КОСМИЧЕСКОЕ РАСШИРЕНИЕ ВЫКЛЮЧЕНО",noThree:"Не удалось загрузить 3D-движок. Проверьте соединение с CDN Three.js."}
};

const langs=[...(navigator.languages||[]),navigator.language||"fr"];
// The browser locale is authoritative on every load. A stale preference from an
// earlier version must never force English into a French browser session.
let lang=langs.map(x=>String(x).toLowerCase().split("-")[0]).find(x=>translations[x])||"fr";
let T=translations[lang]||translations.en;
document.documentElement.lang=lang;
document.documentElement.dir=lang==="ar"?"rtl":"ltr";
const EXTRA_TEXT={
 en:{pageTitle:"ARRCC — Astrophysical Research & Relativistic Cosmic Computing",footerLabel:"ARRCC · ASTROPHYSICAL RESEARCH & RELATIVISTIC COSMIC COMPUTING",labStartFailed:"The 3D laboratory could not start. Check your connection and reload the page.",normalTime:"NORMAL TIME · 1×",cubeOn:"CUBE: VISIBLE",cubeOff:"CUBE: HIDDEN",gridOn:"SPACETIME GRID: VISIBLE",gridOff:"SPACETIME GRID: HIDDEN",clearParticles:"CLEAR RESIDUAL PARTICLES",horizonOn:"HORIZON: VISIBLE",horizonOff:"HORIZON: HIDDEN",cmbOn:"CMB: VISIBLE",cmbOff:"CMB: HIDDEN",timeRate:"TIME FLOW · 1× = REAL TIME",selectionTitle:"SELECTED OBJECT",editType:"PARTICLE TYPE",editMass:"MASS (kg)",editCharge:"CHARGE (e)",editRadius:"EFFECTIVE RADIUS (m)",editSpin:"DIMENSIONLESS SPIN (0–0.998)",applyEdit:"APPLY CHANGES",deleteSelected:"DELETE SELECTED",deselect:"DESELECT",selectionHint:"Click a particle or black hole in the 3D scene to select it. Non-standard particle properties make the particle unstable in this simplified model.",unstable:"NON-STANDARD PARTICLE: UNSTABLE",converted:"PARTICLE MATCHED TO KNOWN SPECIES",deleted:"SELECTED OBJECT DELETED",blackHoleSelected:"BLACK HOLE SELECTED",particleSelected:"PARTICLE SELECTED",maxReached:"PARTICLE LIMIT REACHED (500)",added:"PARTICLE ADDED",blackHole:"ADD BLACK HOLE",blackHoleCreated:"BLACK HOLE CREATED",blackHolesMerged:"BLACK HOLES MERGED",finalMassLabel:"FINAL MASS",spinLabel:"SPIN",eventHorizon:"EVENT HORIZON"},fr:{pageTitle:"ARRCC — Recherche astrophysique et calcul cosmique relativiste",footerLabel:"ARRCC · RECHERCHE ASTROPHYSIQUE ET CALCUL COSMIQUE RELATIVISTE",labStartFailed:"Le laboratoire 3D n’a pas pu démarrer. Vérifie ta connexion puis recharge la page.",normalTime:"TEMPS NORMAL · 1×",cubeOn:"CUBE : VISIBLE",cubeOff:"CUBE : INVISIBLE",gridOn:"GRILLE DE L’ESPACE-TEMPS : VISIBLE",gridOff:"GRILLE DE L’ESPACE-TEMPS : INVISIBLE",clearParticles:"EFFACER LES PARTICULES RÉSIDUELLES",horizonOn:"HORIZON : VISIBLE",horizonOff:"HORIZON : INVISIBLE",cmbOn:"FDC : VISIBLE",cmbOff:"FDC : INVISIBLE",timeRate:"ÉCOULEMENT DU TEMPS · 1× = TEMPS RÉEL",selectionTitle:"OBJET SÉLECTIONNÉ",editType:"TYPE DE PARTICULE",editMass:"MASSE (kg)",editCharge:"CHARGE (e)",editRadius:"RAYON EFFECTIF (m)",editSpin:"ROTATION SANS DIMENSION (0–0,998)",applyEdit:"APPLIQUER LES MODIFICATIONS",deleteSelected:"SUPPRIMER LA SÉLECTION",deselect:"DÉSÉLECTIONNER",selectionHint:"Clique sur une particule ou un trou noir dans la scène 3D pour le sélectionner. Des propriétés non standard rendent une particule instable dans ce modèle simplifié.",unstable:"PARTICULE NON STANDARD : INSTABLE",converted:"PARTICULE IDENTIFIÉE COMME ESPÈCE CONNUE",deleted:"OBJET SÉLECTIONNÉ SUPPRIMÉ",blackHoleSelected:"TROU NOIR SÉLECTIONNÉ",particleSelected:"PARTICULE SÉLECTIONNÉE",maxReached:"LIMITE DE 500 PARTICULES ATTEINTE",added:"PARTICULE AJOUTÉE",blackHole:"AJOUTER UN TROU NOIR",blackHoleCreated:"TROU NOIR CRÉÉ",blackHolesMerged:"FUSION DE TROUS NOIRS",finalMassLabel:"MASSE FINALE",spinLabel:"ROTATION",eventHorizon:"HORIZON DES ÉVÉNEMENTS"},es:{maxReached:"LÍMITE DE 500 PARTÍCULAS ALCANZADO",added:"PARTÍCULA AÑADIDA",blackHole:"AÑADIR AGUJERO NEGRO"},de:{maxReached:"GRENZE VON 500 TEILCHEN ERREICHT",added:"TEILCHEN HINZUGEFÜGT",blackHole:"SCHWARZES LOCH HINZUFÜGEN"},it:{maxReached:"LIMITE DI 500 PARTICELLE RAGGIUNTO",added:"PARTICELLA AGGIUNTA",blackHole:"AGGIUNGI UN BUCO NERO"},pt:{maxReached:"LIMITE DE 500 PARTÍCULAS ATINGIDO",added:"PARTÍCULA ADICIONADA",blackHole:"ADICIONAR BURACO NEGRO"},nl:{maxReached:"LIMIET VAN 500 DEELTJES BEREIKT",added:"DEELTJE TOEGEVOEGD",blackHole:"ZWART GAT TOEVOEGEN"},ar:{maxReached:"تم بلوغ حد 500 جسيمًا",added:"تمت إضافة الجسيم",blackHole:"إضافة ثقب أسود"},zh:{maxReached:"已达到 500 个粒子的上限",added:"已添加粒子",blackHole:"添加黑洞"},ja:{maxReached:"粒子数の上限（500）に達しました",added:"粒子を追加しました",blackHole:"ブラックホールを追加"},ru:{maxReached:"ДОСТИГНУТ ЛИМИТ 500 ЧАСТИЦ",added:"ЧАСТИЦА ДОБАВЛЕНА",blackHole:"ДОБАВИТЬ ЧЁРНУЮ ДЫРУ"}
};
Object.assign(EXTRA_TEXT.en,{
 experimentSeed:"EXPERIMENT SEED",applySeedReset:"APPLY SEED & RESET",exportRecord:"EXPORT EXPERIMENT RECORD",objectList:"OBJECTS PRESENT",objectListEmpty:"Choose an existing object…",objectParticle:"PARTICLE",objectBlackHole:"BLACK HOLE",objectCelestial:"CELESTIAL BODY",
 molecularTitle:"ARRCC · MOLECULAR RECONSTRUCTION WORKSPACE",molecularIntro:"Multi-zone demonstration: each zone has its own local frame, anchored in the scene world frame. Camera rotation does not alter zone coordinates.",placeZone:"PLACE A 3D ZONE",loadDemoZones:"LOAD 2 DEMO ZONES",simulateRestoration:"SIMULATE RESTORATION",clearZones:"CLEAR ZONES",activeZones:"ACTIVE ZONES",atomEntities:"VISUALISED ATOMIC ENTITIES",modelState:"MODEL STATE",scientificLimit:"SCIENTIFIC LIMITATION",scientificLimitText:"This first version restores the geometry of an educational 3D model from reference coordinates. It does not yet calculate quantum bonds, molecular dynamics, real chemistry or repair inside an organism. The world frame is stable in this virtual scene; physical localisation independent of a device position will later require spatial tracking and subject registration.",
 cameraBack:"Return to previous view",showSolarSystem:"Show solar system",zoomIn:"Zoom in",zoomOut:"Zoom out",resetZoom:"Reset zoom",canvasLabel:"Interactive ARRCC 3D laboratory scene",cameraControls:"Camera controls",language:"LANGUAGE",
 placeZoneStatus:"ARRCC · Click in the scene to anchor a new molecular zone.",zoneA:"Zone A · region 01",zoneB:"Zone B · region 02",zonesDamaged:"2 DAMAGED ZONES",demoZonesCreated:"ARRCC · Two demonstration zones created in the world frame.",noZonesToRestore:"ARRCC · There are no zones to restore.",restorationSimulated:"RESTORATION SIMULATED",noDamage:"NO DAMAGE",zoneRestorationStarted:"{count} zone(s) · geometric restoration started (educational model).",pending:"PENDING",geometricRepairing:"Geometric restoration in progress",perturbedStructure:"Perturbed structure",referenceGeometry:"Reference geometry",worldCoordinates:"World coordinates",referenceRestored:"REFERENCE STRUCTURES RESTORED",molecularZone:"Molecular zone"
});
Object.assign(EXTRA_TEXT.en,{fourDHud:"4D DIAGRAM: PAST · PRESENT · FUTURE",mergedStar:"Merged star",mergedBody:"Merged celestial body"});
Object.assign(EXTRA_TEXT.fr,{fourDHud:"DIAGRAMME 4D : PASSÉ · PRÉSENT · FUTUR",mergedStar:"Étoile fusionnée",mergedBody:"Corps céleste fusionné"});
Object.assign(EXTRA_TEXT.fr,{
 experimentSeed:"GRAINE DE L’EXPÉRIENCE",applySeedReset:"APPLIQUER LA GRAINE ET RÉINITIALISER",exportRecord:"EXPORTER LE RAPPORT D’EXPÉRIENCE",objectList:"OBJETS PRÉSENTS",objectListEmpty:"Choisir un objet déjà présent…",objectParticle:"PARTICULE",objectBlackHole:"TROU NOIR",objectCelestial:"CORPS CÉLESTE",
 molecularTitle:"ARRCC · ESPACE DE RECONSTRUCTION MOLÉCULAIRE",molecularIntro:"Démonstration multi-zones : chaque zone possède son propre repère local, ancré dans le repère monde de la scène. La rotation de la caméra ne modifie pas les coordonnées des zones.",placeZone:"PLACER UNE ZONE 3D",loadDemoZones:"CHARGER 2 ZONES DE DÉMONSTRATION",simulateRestoration:"SIMULER LA RESTAURATION",clearZones:"EFFACER LES ZONES",activeZones:"ZONES ACTIVES",atomEntities:"ENTITÉS ATOMIQUES VISUALISÉES",modelState:"ÉTAT DU MODÈLE",scientificLimit:"LIMITE SCIENTIFIQUE",scientificLimitText:"Cette première version restaure la géométrie d’un modèle 3D pédagogique à partir de coordonnées de référence. Elle ne calcule pas encore les liaisons quantiques, la dynamique moléculaire, la chimie réelle ni une réparation dans un organisme. Le repère monde est stable dans cette scène virtuelle ; une localisation physique indépendante de la position d’un appareil nécessitera ultérieurement un système de suivi spatial et un recalage sur le sujet.",
 cameraBack:"Revenir à la vue précédente",showSolarSystem:"Afficher le système solaire",zoomIn:"Zoomer",zoomOut:"Dézoomer",resetZoom:"Réinitialiser le zoom",canvasLabel:"Scène 3D interactive du laboratoire ARRCC",cameraControls:"Commandes de caméra",language:"LANGUE",
 placeZoneStatus:"ARRCC · Cliquez dans la scène pour ancrer une nouvelle zone moléculaire.",zoneA:"Zone A · région 01",zoneB:"Zone B · région 02",zonesDamaged:"2 ZONES ENDOMMAGÉES",demoZonesCreated:"ARRCC · Deux zones de démonstration créées dans le repère monde.",noZonesToRestore:"ARRCC · Aucune zone à restaurer.",restorationSimulated:"RESTAURATION SIMULÉE",noDamage:"AUCUN DOMMAGE",zoneRestorationStarted:"{count} zone(s) · restauration géométrique lancée (modèle pédagogique).",pending:"EN ATTENTE",geometricRepairing:"Restauration géométrique en cours",perturbedStructure:"Structure perturbée",referenceGeometry:"Géométrie de référence",worldCoordinates:"Repère monde",referenceRestored:"STRUCTURES DE RÉFÉRENCE RESTAURÉES",molecularZone:"Zone moléculaire"
});
Object.assign(EXTRA_TEXT.en,{
 placementHint:"Placement: click or tap the desired position in the scene.",objectSelected:"OBJECT SELECTED",blackHoleSelectedStatus:"BLACK HOLE SELECTED",particleSelectedStatus:"PARTICLE SELECTED",massPositive:"Mass must be positive.",spinRange:"Spin must be between 0 and 0.998.",blackHoleUpdated:"Black-hole mass updated",invalidParticleProperties:"Invalid particle properties.",safeOrbitPosition:"POSITION ADJUSTED TO A SAFE ORBIT",stellarDisruption:"STELLAR DISRUPTION",catastrophicFragmentation:"CATASTROPHIC FRAGMENTATION",stellarAccretion:"STELLAR DISRUPTION",accretion:"ACCRETION",absorbedByBlackHole:"absorbed by black hole",residualParticlesCleared:"RESIDUAL PARTICLES CLEARED",seedApplied:"Seed {seed} applied. The initial scene has been reset.",recordExported:"Experiment record exported · seed {seed} · {particles} particles · {bodies} celestial bodies.",cosmicSolarInfo:"ARRCC · N-BODY GRAVITY · IMPACT EROSION · FRAGMENTATION · ACCRETION",cosmicBlackHoleInfo:"BLACK-HOLE SCALE · particles aggregated into thermal/radiative fields",cosmicMicroInfo:"MICROSCOPIC SCALE · individual particles visible",radiationFieldInfo:"AGGREGATED MATTER · {particles} particles · {photons} photons · estimated peak local T {temperature} K"
});
Object.assign(EXTRA_TEXT.fr,{
 placementHint:"Placement : cliquez ou touchez l’emplacement souhaité dans la scène.",objectSelected:"OBJET SÉLECTIONNÉ",blackHoleSelectedStatus:"TROU NOIR SÉLECTIONNÉ",particleSelectedStatus:"PARTICULE SÉLECTIONNÉE",massPositive:"La masse doit être positive.",spinRange:"La rotation doit être comprise entre 0 et 0,998.",blackHoleUpdated:"Masse du trou noir mise à jour",invalidParticleProperties:"Propriétés de particule invalides.",safeOrbitPosition:"POSITION AJUSTÉE POUR UNE ORBITE SÛRE",stellarDisruption:"DÉSINTÉGRATION STELLAIRE",catastrophicFragmentation:"FRAGMENTATION CATASTROPHIQUE",stellarAccretion:"DÉSINTÉGRATION STELLAIRE",accretion:"ACCRÉTION",absorbedByBlackHole:"absorbé par le trou noir",residualParticlesCleared:"PARTICULES RÉSIDUELLES SUPPRIMÉES",seedApplied:"Graine {seed} appliquée. La scène initiale a été réinitialisée.",recordExported:"Rapport d’expérience exporté · graine {seed} · {particles} particules · {bodies} corps célestes.",cosmicSolarInfo:"ARRCC · GRAVITÉ À N CORPS · ÉROSION D’IMPACT · FRAGMENTATION · ACCRÉTION",cosmicBlackHoleInfo:"ÉCHELLE DE TROU NOIR · particules agrégées en champs thermiques et radiatifs",cosmicMicroInfo:"ÉCHELLE MICROSCOPIQUE · particules individuelles visibles",radiationFieldInfo:"MATIÈRE AGRÉGÉE · {particles} particules · {photons} photons · température locale maximale estimée : {temperature} K"
});
Object.assign(EXTRA_TEXT.en,{orbitLabel:"orbit",around:"around"});
Object.assign(EXTRA_TEXT.en,{particleDestruction:"destroyed after 2 simulated seconds",stellarMerger:"STELLAR MERGER",impactAccretion:"IMPACT AND ACCRETION"});
Object.assign(EXTRA_TEXT.en,{
 cancelPlacement:"CANCEL PLACEMENT",particleType:"Particle type",blackHoleType:"Black-hole type",celestialType:"Celestial body",experimentSeedAria:"Experiment random seed",hubbleFlowLabel:"HUBBLE RECESSION AT GRID EDGE",
 fourDOn:"4D SPACETIME: ON",fourDOff:"4D SPACETIME: OFF",timeArrowsOn:"TIME ARROWS: ON",timeArrowsOff:"TIME ARROWS: OFF",
 bhUltraMicro:"Ultra-microscopic · 10⁸ kg",bhMicro:"Micro / primordial · 10¹² kg",bhPrimordial:"Primordial · 10²² kg",bhIntermediate:"Intermediate · 10²⁶ kg",bhStellar:"Stellar · 10³⁰ kg",bhKerr:"Rotating Kerr · 10³⁰ kg",bhSupermassive:"Supermassive · ~4.3 million M☉",bhUltramassive:"Ultramassive · ~6.5 billion M☉"
});
Object.assign(EXTRA_TEXT.fr,{orbitLabel:"orbite",around:"autour de"});
Object.assign(EXTRA_TEXT.en,{
 allObjects:"All objects present",celestialSelected:"CELESTIAL BODY SELECTED",blackHoleEditHint:"Mass in kg and Kerr spin parameter (0 to 0.998).",
 physicalMass:"Physical mass",radiusLabel:"Radius",diameterLabel:"Diameter",orbitalDistanceLabel:"Orbital distance",notDefined:"not defined",minimumSizeNote:"Minimum on-screen size is only a visibility aid."
});
Object.assign(EXTRA_TEXT.fr,{
 allObjects:"Tous les objets présents",celestialSelected:"ASTRE SÉLECTIONNÉ",blackHoleEditHint:"Masse en kg et paramètre de spin de Kerr (de 0 à 0,998).",
 physicalMass:"Masse réelle",radiusLabel:"Rayon",diameterLabel:"Diamètre",orbitalDistanceLabel:"Distance orbitale",notDefined:"non définie",minimumSizeNote:"La taille minimale à l’écran est uniquement un artifice de visibilité."
});
Object.assign(EXTRA_TEXT.fr,{particleDestruction:"destruction après 2 secondes simulées",stellarMerger:"FUSION STELLAIRE",impactAccretion:"IMPACT ET ACCRÉTION"});
Object.assign(EXTRA_TEXT.fr,{
 hubbleFlowLabel:"RÉCESSION DE HUBBLE AU BORD DE LA GRILLE",
 cancelPlacement:"ANNULER LE PLACEMENT",particleType:"Type de particule",blackHoleType:"Type de trou noir",celestialType:"Corps céleste",experimentSeedAria:"Graine aléatoire de l’expérience",hubbleFlowLabel:"RÉCESSION DE HUBBLE AU BORD DE LA GRILLE",
 fourDOn:"ESPACE-TEMPS 4D : ACTIF",fourDOff:"ESPACE-TEMPS 4D : INACTIF",timeArrowsOn:"FLÈCHES TEMPORELLES : OUI",timeArrowsOff:"FLÈCHES TEMPORELLES : NON",
 bhUltraMicro:"Ultra-microscopique · 10⁸ kg",bhMicro:"Micro / primordial · 10¹² kg",bhPrimordial:"Primordial · 10²² kg",bhIntermediate:"Masse intermédiaire · 10²⁶ kg",bhStellar:"Masse stellaire · 10³⁰ kg",bhKerr:"Kerr rotatif · 10³⁰ kg",bhSupermassive:"Supermassif · ~4,3 millions M☉",bhUltramassive:"Ultramassif · ~6,5 milliards M☉"
});
const LANGUAGE_NAMES={
 en:"English",fr:"Français",es:"Español",de:"Deutsch",it:"Italiano",pt:"Português",nl:"Nederlands",ar:"العربية",zh:"中文",ja:"日本語",ru:"Русский",
 ko:"한국어",hi:"हिन्दी",tr:"Türkçe",pl:"Polski",sv:"Svenska",da:"Dansk",no:"Norsk",fi:"Suomi",el:"Ελληνικά",he:"עברית",id:"Bahasa Indonesia",ms:"Bahasa Melayu",th:"ไทย",vi:"Tiếng Việt",uk:"Українська",cs:"Čeština",ro:"Română",hu:"Magyar",bn:"বাংলা",sw:"Kiswahili"
};
// Core interface labels for additional languages. Untranslated scientific descriptions
// gracefully fall back to English; the selector always displays each language's own name.
const EXTRA_LANG_UI={
 ko:{subtitle:"입자 물리학 실험실",particles:"입자",time:"시뮬레이션 시간",expansion:"공간 척도 인자",state:"상태",paused:"일시 정지",running:"실행 중",hudMode:"3D 시공간 보기",light:"빛의 속도",space:"공간 척도",controls:"드래그하여 회전 · 스크롤하여 확대",welcome:"입자 실험실",start:"실험 시작",add:"입자 추가",pause:"일시 정지",resume:"계속",reset:"초기화",expOn:"팽창: 켜짐",expOff:"팽창: 꺼짐",speed:"선택한 속도",energy:"선택한 에너지",force:"알짜힘",arena:"공간 크기",ready:"준비 완료 · 입자를 선택하세요"},
 hi:{subtitle:"कण भौतिकी प्रयोगशाला",particles:"कण",time:"सिमुलेशन समय",expansion:"अंतरिक्ष पैमाना",state:"स्थिति",paused:"रुका हुआ",running:"चल रहा है",hudMode:"3D स्पेसटाइम दृश्य",light:"प्रकाश की गति",space:"अंतरिक्ष पैमाना",controls:"घुमाने के लिए खींचें · ज़ूम के लिए स्क्रॉल करें",welcome:"कण प्रयोगशाला",start:"प्रयोग शुरू करें",add:"कण जोड़ें",pause:"रोकें",resume:"जारी रखें",reset:"रीसेट",expOn:"विस्तार: चालू",expOff:"विस्तार: बंद",speed:"चयनित गति",energy:"चयनित ऊर्जा",force:"कुल बल",arena:"क्षेत्र का आकार",ready:"तैयार · कण चुनें"},
 tr:{subtitle:"PARÇACIK FİZİĞİ LABORATUVARI",particles:"PARÇACIKLAR",time:"BENZETİM ZAMANI",expansion:"UZAY ÖLÇEK ETKENİ",state:"DURUM",paused:"DURAKLATILDI",running:"ÇALIŞIYOR",hudMode:"3B UZAY-ZAMAN GÖRÜNÜMÜ",light:"IŞIK HIZI",space:"UZAY ÖLÇEĞİ",controls:"DÖNDÜRMEK İÇİN SÜRÜKLE · YAKINLAŞTIRMAK İÇİN KAYDIR",welcome:"PARÇACIK LABORATUVARI",start:"DENEYİ BAŞLAT",add:"PARÇACIK EKLE",pause:"DURAKLAT",resume:"SÜRDÜR",reset:"SIFIRLA",expOn:"GENİŞLEME: AÇIK",expOff:"GENİŞLEME: KAPALI",speed:"SEÇİLİ HIZ",energy:"SEÇİLİ ENERJİ",force:"NET KUVVET",arena:"ALAN BOYUTU",ready:"HAZIR · BİR PARÇACIK SEÇİN"},
 pl:{subtitle:"LABORATORIUM FIZYKI CZĄSTEK",particles:"CZĄSTKI",time:"CZAS SYMULACJI",expansion:"WSPÓŁCZYNNIK SKALI PRZESTRZENI",state:"STAN",paused:"WSTRZYMANO",running:"DZIAŁA",hudMode:"WIDOK CZASOPRZESTRZENI 3D",light:"PRĘDKOŚĆ ŚWIATŁA",space:"SKALA PRZESTRZENI",controls:"PRZECIĄGNIJ, ABY OBRÓCIĆ · PRZEWIŃ, ABY POWIĘKSZYĆ",welcome:"LABORATORIUM CZĄSTEK",start:"ROZPOCZNIJ EKSPERYMENT",add:"DODAJ CZĄSTKĘ",pause:"PAUZA",resume:"WZNÓW",reset:"RESETUJ",expOn:"EKSPANSJA: WŁĄCZONA",expOff:"EKSPANSJA: WYŁĄCZONA",speed:"WYBRANA PRĘDKOŚĆ",energy:"WYBRANA ENERGIA",force:"SIŁA WYPADKOWA",arena:"ROZMIAR OBSZARU",ready:"GOTOWE · WYBIERZ CZĄSTKĘ"},
 sv:{subtitle:"PARTIKELFYSIKLABORATORIUM",particles:"PARTIKLAR",time:"SIMULERINGSTID",expansion:"RUMSSKALFAKTOR",state:"STATUS",paused:"PAUSAD",running:"KÖR",hudMode:"3D-RUMTIDSVY",light:"LJUSETS HASTIGHET",space:"RUMSSKALA",controls:"DRA FÖR ATT ROTERA · SKROLLA FÖR ATT ZOOMA",welcome:"PARTIKELLABORATORIUM",start:"STARTA EXPERIMENT",add:"LÄGG TILL PARTIKEL",pause:"PAUSA",resume:"FORTSÄTT",reset:"ÅTERSTÄLL",expOn:"EXPANSION: PÅ",expOff:"EXPANSION: AV",speed:"VALD HASTIGHET",energy:"VALD ENERGI",force:"NETTOKRAFT",arena:"OMRÅDESSTORLEK",ready:"REDO · VÄLJ EN PARTIKEL"},
 da:{subtitle:"PARTIKELFYSIKLABORATORIUM",particles:"PARTIKLER",time:"SIMULATIONSTID",expansion:"RUMSKALAFaktor",state:"STATUS",paused:"PAUSET",running:"KØRER",hudMode:"3D-RUMTIDSVISNING",light:"LYSETS HASTIGHED",space:"RUMSKALA",controls:"TRÆK FOR AT ROTERE · RUL FOR AT ZOOME",welcome:"PARTIKELLABORATORIUM",start:"START EKSPERIMENT",add:"TILFØJ PARTIKEL",pause:"PAUSE",resume:"FORTSÆT",reset:"NULSTIL",expOn:"UDVIDELSE: TIL",expOff:"UDVIDELSE: FRA",speed:"VALGT HASTIGHED",energy:"VALGT ENERGI",force:"NETTOKRAFT",arena:"OMRÅDETS STØRRELSE",ready:"KLAR · VÆLG EN PARTIKEL"},
 no:{subtitle:"PARTIKKELFYSIKKLABORATORIUM",particles:"PARTIKLER",time:"SIMULERINGSTID",expansion:"ROM-SKALEFAKTOR",state:"STATUS",paused:"PAUSET",running:"KJØRER",hudMode:"3D-ROMTIDSVISNING",light:"LYSETS HASTIGHET",space:"ROMSKALA",controls:"DRA FOR Å ROTERE · RULL FOR Å ZOOME",welcome:"PARTIKKELLABORATORIUM",start:"START EKSPERIMENT",add:"LEGG TIL PARTIKKEL",pause:"PAUSE",resume:"FORTSETT",reset:"TILBAKESTILL",expOn:"UTVIDELSE: PÅ",expOff:"UTVIDELSE: AV",speed:"VALGT HASTIGHET",energy:"VALGT ENERGI",force:"NETTOKRAFT",arena:"OMRÅDESTØRRELSE",ready:"KLAR · VELG EN PARTIKKEL"},
 fi:{subtitle:"HIUKKASFYSIIKAN LABORATORIO",particles:"HIUKKASET",time:"SIMULOINTIAIKA",expansion:"AVARUUDEN MITTAKAAVA",state:"TILA",paused:"TAUOLLA",running:"KÄYNNISSÄ",hudMode:"3D-AIKA-AVARUUSNÄKYMÄ",light:"VALONNOPEUS",space:"AVARUUDEN MITTAKAAVA",controls:"VEDÄ KIERTÄÄKSESI · VIERITÄ ZOOMATAKSESI",welcome:"HIUKKASLABORATORIO",start:"ALOITA KOE",add:"LISÄÄ HIUKKANEN",pause:"TAUKO",resume:"JATKA",reset:"NOLLAA",expOn:"LAAJENEMINEN: PÄÄLLÄ",expOff:"LAAJENEMINEN: POIS",speed:"VALITTU NOPEUS",energy:"VALITTU ENERGIA",force:"KOKONAISVOIMA",arena:"ALUEEN KOKO",ready:"VALMIS · VALITSE HIUKKANEN"},
 el:{subtitle:"ΕΡΓΑΣΤΗΡΙΟ ΦΥΣΙΚΗΣ ΣΩΜΑΤΙΔΙΩΝ",particles:"ΣΩΜΑΤΙΔΙΑ",time:"ΧΡΟΝΟΣ ΠΡΟΣΟΜΟΙΩΣΗΣ",expansion:"ΣΥΝΤΕΛΕΣΤΗΣ ΚΛΙΜΑΚΑΣ ΧΩΡΟΥ",state:"ΚΑΤΑΣΤΑΣΗ",paused:"ΠΑΥΣΗ",running:"ΣΕ ΛΕΙΤΟΥΡΓΙΑ",hudMode:"ΠΡΟΒΟΛΗ ΧΩΡΟΧΡΟΝΟΥ 3D",light:"ΤΑΧΥΤΗΤΑ ΦΩΤΟΣ",space:"ΚΛΙΜΑΚΑ ΧΩΡΟΥ",controls:"ΣΥΡΕΤΕ ΓΙΑ ΠΕΡΙΣΤΡΟΦΗ · ΚΥΛΙΣΤΕ ΓΙΑ ΖΟΥΜ",welcome:"ΕΡΓΑΣΤΗΡΙΟ ΣΩΜΑΤΙΔΙΩΝ",start:"ΕΝΑΡΞΗ ΠΕΙΡΑΜΑΤΟΣ",add:"ΠΡΟΣΘΗΚΗ ΣΩΜΑΤΙΔΙΟΥ",pause:"ΠΑΥΣΗ",resume:"ΣΥΝΕΧΕΙΑ",reset:"ΕΠΑΝΑΦΟΡΑ",expOn:"ΔΙΑΣΤΟΛΗ: ΕΝΕΡΓΗ",expOff:"ΔΙΑΣΤΟΛΗ: ΑΝΕΝΕΡΓΗ",speed:"ΕΠΙΛΕΓΜΕΝΗ ΤΑΧΥΤΗΤΑ",energy:"ΕΠΙΛΕΓΜΕΝΗ ΕΝΕΡΓΕΙΑ",force:"ΣΥΝΟΛΙΚΗ ΔΥΝΑΜΗ",arena:"ΜΕΓΕΘΟΣ ΠΕΡΙΟΧΗΣ",ready:"ΕΤΟΙΜΟ · ΕΠΙΛΕΞΤΕ ΣΩΜΑΤΙΔΙΟ"},
 he:{subtitle:"מעבדת פיזיקת חלקיקים",particles:"חלקיקים",time:"זמן סימולציה",expansion:"מקדם קנה מידה של המרחב",state:"מצב",paused:"מושהה",running:"פועל",hudMode:"תצוגת מרחב־זמן תלת־ממדית",light:"מהירות האור",space:"קנה מידה של המרחב",controls:"גררו לסיבוב · גללו להגדלה",welcome:"מעבדת חלקיקים",start:"התחלת ניסוי",add:"הוספת חלקיק",pause:"השהיה",resume:"המשך",reset:"איפוס",expOn:"התפשטות: פעילה",expOff:"התפשטות: כבויה",speed:"מהירות נבחרת",energy:"אנרגיה נבחרת",force:"כוח שקול",arena:"גודל המרחב",ready:"מוכן · בחרו חלקיק"},
 id:{subtitle:"LABORATORIUM FISIKA PARTIKEL",particles:"PARTIKEL",time:"WAKTU SIMULASI",expansion:"FAKTOR SKALA RUANG",state:"STATUS",paused:"DIJEDA",running:"BERJALAN",hudMode:"TAMPILAN RUANG-WAKTU 3D",light:"KECEPATAN CAHAYA",space:"SKALA RUANG",controls:"SERET UNTUK MEMUTAR · GULIR UNTUK MEMPERBESAR",welcome:"LABORATORIUM PARTIKEL",start:"MULAI EKSPERIMEN",add:"TAMBAH PARTIKEL",pause:"JEDA",resume:"LANJUTKAN",reset:"ATUR ULANG",expOn:"EKSPANSI: AKTIF",expOff:"EKSPANSI: NONAKTIF",speed:"KECEPATAN TERPILIH",energy:"ENERGI TERPILIH",force:"GAYA TOTAL",arena:"UKURAN AREA",ready:"SIAP · PILIH PARTIKEL"},
 ms:{subtitle:"MAKMAL FIZIK ZARAH",particles:"ZARAH",time:"MASA SIMULASI",expansion:"FAKTOR SKALA RUANG",state:"STATUS",paused:"DIJEDA",running:"BERJALAN",hudMode:"PAPARAN RUANG-MASA 3D",light:"KELAJUAN CAHAYA",space:"SKALA RUANG",controls:"SERET UNTUK PUTAR · SKROL UNTUK ZOOM",welcome:"MAKMAL ZARAH",start:"MULA EKSPERIMEN",add:"TAMBAH ZARAH",pause:"JEDA",resume:"SAMBUNG",reset:"SET SEMULA",expOn:"PENGEMBANGAN: HIDUP",expOff:"PENGEMBANGAN: MATI",speed:"KELAJUAN DIPILIH",energy:"TENAGA DIPILIH",force:"DAYA BERSIH",arena:"SAIZ RUANG",ready:"SEDIA · PILIH ZARAH"},
 th:{subtitle:"ห้องปฏิบัติการฟิสิกส์อนุภาค",particles:"อนุภาค",time:"เวลาจำลอง",expansion:"ตัวประกอบมาตราส่วนอวกาศ",state:"สถานะ",paused:"หยุดชั่วคราว",running:"กำลังทำงาน",hudMode:"มุมมองปริภูมิเวลา 3 มิติ",light:"ความเร็วแสง",space:"มาตราส่วนอวกาศ",controls:"ลากเพื่อหมุน · เลื่อนเพื่อซูม",welcome:"ห้องทดลองอนุภาค",start:"เริ่มการทดลอง",add:"เพิ่มอนุภาค",pause:"หยุด",resume:"ทำต่อ",reset:"รีเซ็ต",expOn:"การขยาย: เปิด",expOff:"การขยาย: ปิด",speed:"ความเร็วที่เลือก",energy:"พลังงานที่เลือก",force:"แรงลัพธ์",arena:"ขนาดพื้นที่",ready:"พร้อม · เลือกอนุภาค"},
 vi:{subtitle:"PHÒNG THÍ NGHIỆM VẬT LÝ HẠT",particles:"HẠT",time:"THỜI GIAN MÔ PHỎNG",expansion:"HỆ SỐ TỶ LỆ KHÔNG GIAN",state:"TRẠNG THÁI",paused:"ĐÃ TẠM DỪNG",running:"ĐANG CHẠY",hudMode:"GÓC NHÌN KHÔNG-THỜI GIAN 3D",light:"TỐC ĐỘ ÁNH SÁNG",space:"TỶ LỆ KHÔNG GIAN",controls:"KÉO ĐỂ XOAY · CUỘN ĐỂ PHÓNG TO",welcome:"PHÒNG THÍ NGHIỆM HẠT",start:"BẮT ĐẦU THÍ NGHIỆM",add:"THÊM HẠT",pause:"TẠM DỪNG",resume:"TIẾP TỤC",reset:"ĐẶT LẠI",expOn:"GIÃN NỞ: BẬT",expOff:"GIÃN NỞ: TẮT",speed:"TỐC ĐỘ ĐÃ CHỌN",energy:"NĂNG LƯỢNG ĐÃ CHỌN",force:"HỢP LỰC",arena:"KÍCH THƯỚC VÙNG",ready:"SẴN SÀNG · CHỌN MỘT HẠT"},
 uk:{subtitle:"ЛАБОРАТОРІЯ ФІЗИКИ ЧАСТИНОК",particles:"ЧАСТИНКИ",time:"ЧАС МОДЕЛЮВАННЯ",expansion:"МАСШТАБ ПРОСТОРУ",state:"СТАН",paused:"ПРИЗУПИНЕНО",running:"ПРАЦЮЄ",hudMode:"3D-ПОДАННЯ ПРОСТОРУ-ЧАСУ",light:"ШВИДКІСТЬ СВІТЛА",space:"МАСШТАБ ПРОСТОРУ",controls:"ПЕРЕТЯГУЙТЕ ДЛЯ ОБЕРТАННЯ · ПРОКРУЧУЙТЕ ДЛЯ МАСШТАБУ",welcome:"ЛАБОРАТОРІЯ ЧАСТИНОК",start:"ПОЧАТИ ЕКСПЕРИМЕНТ",add:"ДОДАТИ ЧАСТИНКУ",pause:"ПАУЗА",resume:"ПРОДОВЖИТИ",reset:"СКИНУТИ",expOn:"РОЗШИРЕННЯ: УВІМКНЕНО",expOff:"РОЗШИРЕННЯ: ВИМКНЕНО",speed:"ВИБРАНА ШВИДКІСТЬ",energy:"ВИБРАНА ЕНЕРГІЯ",force:"РІВНОДІЙНА СИЛА",arena:"РОЗМІР ОБЛАСТІ",ready:"ГОТОВО · ВИБЕРІТЬ ЧАСТИНКУ"},
 cs:{subtitle:"LABORATOŘ FYZIKY ČÁSTIC",particles:"ČÁSTICE",time:"ČAS SIMULACE",expansion:"MĚŘÍTKO PROSTORU",state:"STAV",paused:"POZASTAVENO",running:"BĚŽÍ",hudMode:"3D POHLED NA ČASOPROSTOR",light:"RYCHLOST SVĚTLA",space:"MĚŘÍTKO PROSTORU",controls:"TAŽENÍM OTÁČÍTE · POSOUVÁNÍM ZOOMUJETE",welcome:"LABORATOŘ ČÁSTIC",start:"ZAHÁJIT EXPERIMENT",add:"PŘIDAT ČÁSTICI",pause:"POZASTAVIT",resume:"POKRAČOVAT",reset:"RESETOVAT",expOn:"ROZPÍNÁNÍ: ZAPNUTO",expOff:"ROZPÍNÁNÍ: VYPNUTO",speed:"VYBRANÁ RYCHLOST",energy:"VYBRANÁ ENERGIE",force:"VÝSLEDNÁ SÍLA",arena:"VELIKOST OBLASTI",ready:"PŘIPRAVENO · VYBERTE ČÁSTICI"},
 ro:{subtitle:"LABORATOR DE FIZICA PARTICULELOR",particles:"PARTICULE",time:"TIMPUL SIMULĂRII",expansion:"FACTOR DE SCALĂ SPAȚIALĂ",state:"STARE",paused:"ÎN PAUZĂ",running:"ÎN EXECUȚIE",hudMode:"VIZUALIZARE SPAȚIU-TIMP 3D",light:"VITEZA LUMINII",space:"SCARA SPAȚIULUI",controls:"TRAGE PENTRU ROTIRE · DERULEAZĂ PENTRU ZOOM",welcome:"LABORATOR DE PARTICULE",start:"ÎNCEPE EXPERIMENTUL",add:"ADAUGĂ PARTICULĂ",pause:"PAUZĂ",resume:"CONTINUĂ",reset:"RESETARE",expOn:"EXPANSIUNE: ACTIVĂ",expOff:"EXPANSIUNE: INACTIVĂ",speed:"VITEZĂ SELECTATĂ",energy:"ENERGIE SELECTATĂ",force:"FORȚĂ REZULTANTĂ",arena:"DIMENSIUNEA ZONEI",ready:"PREGĂTIT · ALEGE O PARTICULĂ"},
 hu:{subtitle:"RÉSZECSKEFIZIKAI LABORATÓRIUM",particles:"RÉSZECSKÉK",time:"SZIMULÁCIÓS IDŐ",expansion:"TÉRMÉRET-TÉNYEZŐ",state:"ÁLLAPOT",paused:"SZÜNETEL",running:"FUT",hudMode:"3D TÉRIDŐ NÉZET",light:"FÉNYSEBESSÉG",space:"TÉRMÉRET",controls:"HÚZD A FORGATÁSHOZ · GÖRGESS A NAGYÍTÁSHOZ",welcome:"RÉSZECSKELABORATÓRIUM",start:"KÍSÉRLET INDÍTÁSA",add:"RÉSZECSKE HOZZÁADÁSA",pause:"SZÜNET",resume:"FOLYTATÁS",reset:"VISSZAÁLLÍTÁS",expOn:"TÁGULÁS: BE",expOff:"TÁGULÁS: KI",speed:"KIVÁLASZTOTT SEBESSÉG",energy:"KIVÁLASZTOTT ENERGIA",force:"EREDŐ ERŐ",arena:"TERÜLET MÉRETE",ready:"KÉSZ · VÁLASSZON RÉSZECSKÉT"},
 bn:{subtitle:"কণা পদার্থবিজ্ঞান গবেষণাগার",particles:"কণা",time:"সিমুলেশনের সময়",expansion:"স্থানের স্কেল ফ্যাক্টর",state:"অবস্থা",paused:"বিরতি",running:"চলছে",hudMode:"৩ডি স্থান-কালের দৃশ্য",light:"আলোর গতি",space:"স্থানের স্কেল",controls:"ঘোরাতে টানুন · জুম করতে স্ক্রল করুন",welcome:"কণা গবেষণাগার",start:"পরীক্ষা শুরু করুন",add:"কণা যোগ করুন",pause:"বিরতি",resume:"চালিয়ে যান",reset:"রিসেট",expOn:"সম্প্রসারণ: চালু",expOff:"সম্প্রসারণ: বন্ধ",speed:"নির্বাচিত গতি",energy:"নির্বাচিত শক্তি",force:"লব্ধ বল",arena:"ক্ষেত্রের আকার",ready:"প্রস্তুত · একটি কণা নির্বাচন করুন"},
 sw:{subtitle:"MAABARA YA FIZIKIA YA CHEMBE",particles:"CHEMBE",time:"MUDA WA UIGAJI",expansion:"KIPIMO CHA ANGA",state:"HALI",paused:"IMESITISHWA",running:"INAENDELEA",hudMode:"MWONEKANO WA 3D WA NAFASI-WAKATI",light:"KASI YA MWANGA",space:"KIPIMO CHA ANGA",controls:"BURUTA KUKIZUNGUSHA · TEMBEZA KUKUZA",welcome:"MAABARA YA CHEMBE",start:"ANZA JARIBIO",add:"ONGEZA CHEMBE",pause:"SITISHA",resume:"ENDELEA",reset:"WEKA UPYA",expOn:"UPANUZI: WASHA",expOff:"UPANUZI: ZIMA",speed:"KASI ILIYOCHAGULIWA",energy:"NISHATI ILIYOCHAGULIWA",force:"NGUVU YA JUMLA",arena:"UKUBWA WA ENEO",ready:"TAYARI · CHAGUA CHEMBE"}
};
const SOCIAL_LABELS={
 en:{donate:"Donate",x:"Follow me on X",instagram:"Follow me on Instagram",addCelestial:"ADD CELESTIAL BODY"},
 fr:{donate:"Faites un don",x:"Suivez-moi sur X",instagram:"Suivez-moi sur Instagram",addCelestial:"AJOUTER L'ASTRE"},
 es:{donate:"Donar",x:"Sígueme en X",instagram:"Sígueme en Instagram",addCelestial:"AÑADIR CUERPO CELESTE"},
 de:{donate:"Spenden",x:"Folge mir auf X",instagram:"Folge mir auf Instagram",addCelestial:"HIMMELSKÖRPER HINZUFÜGEN"},
 it:{donate:"Fai una donazione",x:"Seguimi su X",instagram:"Seguimi su Instagram",addCelestial:"AGGIUNGI CORPO CELESTE"},
 pt:{donate:"Faça uma doação",x:"Siga-me no X",instagram:"Siga-me no Instagram",addCelestial:"ADICIONAR CORPO CELESTE"},
 nl:{donate:"Doneer",x:"Volg mij op X",instagram:"Volg mij op Instagram",addCelestial:"HEMELLICHAAM TOEVOEGEN"},
 ar:{donate:"تبرع",x:"تابعني على X",instagram:"تابعني على Instagram",addCelestial:"إضافة جرم سماوي"},
 zh:{donate:"捐赠",x:"在 X 上关注我",instagram:"在 Instagram 上关注我",addCelestial:"添加天体"},
 ja:{donate:"寄付する",x:"Xでフォロー",instagram:"Instagramでフォロー",addCelestial:"天体を追加"},
 ru:{donate:"Пожертвовать",x:"Подписаться в X",instagram:"Подписаться в Instagram",addCelestial:"ДОБАВИТЬ НЕБЕСНОЕ ТЕЛО"},
 ko:{donate:"후원하기",x:"X에서 팔로우",instagram:"Instagram에서 팔로우",addCelestial:"천체 추가"},
 hi:{donate:"दान करें",x:"X पर फ़ॉलो करें",instagram:"Instagram पर फ़ॉलो करें",addCelestial:"खगोलीय पिंड जोड़ें"},
 tr:{donate:"Bağış yap",x:"X'te takip et",instagram:"Instagram'da takip et",addCelestial:"GÖK CİSMİ EKLE"},
 pl:{donate:"Wesprzyj",x:"Obserwuj mnie na X",instagram:"Obserwuj mnie na Instagramie",addCelestial:"DODAJ CIAŁO NIEBIESKIE"},
 sv:{donate:"Donera",x:"Följ mig på X",instagram:"Följ mig på Instagram",addCelestial:"LÄGG TILL HIMLAKROPP"},
 da:{donate:"Donér",x:"Følg mig på X",instagram:"Følg mig på Instagram",addCelestial:"TILFØJ HIMMELLEGEME"},
 no:{donate:"Doner",x:"Følg meg på X",instagram:"Følg meg på Instagram",addCelestial:"LEGG TIL HIMMELLEGEME"},
 fi:{donate:"Lahjoita",x:"Seuraa minua X:ssä",instagram:"Seuraa minua Instagramissa",addCelestial:"LISÄÄ TAIVAANKAPPALE"},
 el:{donate:"Κάντε δωρεά",x:"Ακολουθήστε με στο X",instagram:"Ακολουθήστε με στο Instagram",addCelestial:"ΠΡΟΣΘΗΚΗ ΟΥΡΑΝΙΟΥ ΣΩΜΑΤΟΣ"},
 he:{donate:"תרומה",x:"עקבו אחריי ב־X",instagram:"עקבו אחריי באינסטגרם",addCelestial:"הוסף גוף שמימי"},
 id:{donate:"Donasi",x:"Ikuti saya di X",instagram:"Ikuti saya di Instagram",addCelestial:"TAMBAH BENDA LANGIT"},
 ms:{donate:"Sumbang",x:"Ikuti saya di X",instagram:"Ikuti saya di Instagram",addCelestial:"TAMBAH JASAD SAMAWI"},
 th:{donate:"บริจาค",x:"ติดตามฉันบน X",instagram:"ติดตามฉันบน Instagram",addCelestial:"เพิ่มวัตถุท้องฟ้า"},
 vi:{donate:"Quyên góp",x:"Theo dõi tôi trên X",instagram:"Theo dõi tôi trên Instagram",addCelestial:"THÊM THIÊN THỂ"},
 uk:{donate:"Підтримати",x:"Стежити за мною в X",instagram:"Стежити за мною в Instagram",addCelestial:"ДОДАТИ НЕБЕСНЕ ТІЛО"},
 cs:{donate:"Přispět",x:"Sledujte mě na X",instagram:"Sledujte mě na Instagramu",addCelestial:"PŘIDAT NEBESKÉ TĚLESO"},
 ro:{donate:"Donează",x:"Urmărește-mă pe X",instagram:"Urmărește-mă pe Instagram",addCelestial:"ADAUGĂ UN CORP CERESC"},
 hu:{donate:"Adományozás",x:"Kövess az X-en",instagram:"Kövess az Instagramon",addCelestial:"ÉGITEST HOZZÁADÁSA"},
 bn:{donate:"অনুদান দিন",x:"X-এ আমাকে অনুসরণ করুন",instagram:"Instagram-এ আমাকে অনুসরণ করুন",addCelestial:"মহাজাগতিক বস্তু যোগ করুন"},
 sw:{donate:"Changia",x:"Nifuate kwenye X",instagram:"Nifuate kwenye Instagram",addCelestial:"ONGEZA KITU CHA ANGA"}
};

// These locales previously inherited a particle-lab welcome screen while the
// default scene is the solar system. Keep the introductory copy aligned with
// the actual default experiment and its physical 1× clock.
Object.assign(EXTRA_LANG_UI.es,{welcome:"SISTEMA SOLAR",intro:"Explora el sistema solar a escala lineal: los radios físicos y las distancias orbitales son proporcionales a los valores reales. A 1×, un segundo simulado equivale a un segundo real; la órbita terrestre dura unos 365,256 días."});
Object.assign(EXTRA_LANG_UI.de,{welcome:"SONNENSYSTEM",intro:"Erkunde das Sonnensystem im linearen Maßstab: physische Radien und Bahnentfernungen entsprechen den realen Werten. Bei 1× entspricht eine simulierte Sekunde einer realen Sekunde; die Erdumlaufzeit beträgt etwa 365,256 Tage."});
Object.assign(EXTRA_LANG_UI.it,{welcome:"SISTEMA SOLARE",intro:"Esplora il sistema solare in scala lineare: raggi fisici e distanze orbitali sono proporzionali ai valori reali. A 1×, un secondo simulato equivale a un secondo reale; l’orbita terrestre dura circa 365,256 giorni."});
Object.assign(EXTRA_LANG_UI.pt,{welcome:"SISTEMA SOLAR",intro:"Explore o sistema solar em escala linear: os raios físicos e as distâncias orbitais são proporcionais aos valores reais. A 1×, um segundo simulado equivale a um segundo real; a órbita da Terra dura cerca de 365,256 dias."});
Object.assign(EXTRA_LANG_UI.nl,{welcome:"ZONNESTELSEL",intro:"Verken het zonnestelsel op lineaire schaal: fysieke stralen en baanafstanden zijn evenredig met de werkelijke waarden. Bij 1× is één gesimuleerde seconde gelijk aan één echte seconde; de aardse omloop duurt ongeveer 365,256 dagen."});
Object.assign(EXTRA_LANG_UI.ar,{welcome:"النظام الشمسي",intro:"استكشف النظام الشمسي بمقياس خطي؛ أنصاف الأقطار الفيزيائية والمسافات المدارية متناسبة مع القيم الحقيقية. عند 1×، تعادل الثانية المحاكاة ثانية حقيقية، وتستغرق دورة الأرض نحو 365.256 يومًا."});
Object.assign(EXTRA_LANG_UI.zh,{welcome:"太阳系",intro:"以线性比例探索太阳系：天体的物理半径和轨道距离均按真实数值缩放。在 1× 速度下，模拟一秒等于现实一秒；地球绕太阳一周约需 365.256 天。"});
Object.assign(EXTRA_LANG_UI.ja,{welcome:"太陽系",intro:"実際の半径と軌道距離に比例した線形スケールで太陽系を探索します。1×ではシミュレーションの1秒が現実の1秒に相当し、地球の公転周期は約365.256日です。"});
Object.assign(EXTRA_LANG_UI.ru,{welcome:"СОЛНЕЧНАЯ СИСТЕМА",intro:"Исследуйте Солнечную систему в линейном масштабе: физические радиусы и орбитальные расстояния пропорциональны реальным значениям. При 1× одна секунда симуляции равна одной реальной секунде; год на Земле длится около 365,256 суток."});

function applySocialLabels(){
 const labels=SOCIAL_LABELS[lang]||SOCIAL_LABELS.en;
 const donate=document.getElementById("donateLink"),x=document.getElementById("xFollowLink"),ig=document.getElementById("instagramFollowLink"),celestial=document.getElementById("addCelestialButton");
 if(donate)donate.textContent=labels.donate;
 if(x)x.textContent=labels.x;
 if(ig)ig.textContent=labels.instagram;
 if(celestial)celestial.textContent=labels.addCelestial;
}
function populateLanguageSelector(){
 if(!LANGUAGE_NAMES[lang])lang="fr";
 T={...(translations[lang]||translations.en),...(EXTRA_LANG_UI[lang]||{})};
 document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"||lang==="he"?"rtl":"ltr";
 const select=document.getElementById("languageSelect"); if(!select)return;
 select.innerHTML="";
 for(const [code,name] of Object.entries(LANGUAGE_NAMES)){
  const option=document.createElement("option");option.value=code;option.textContent=name;select.appendChild(option);
 }
 select.value=LANGUAGE_NAMES[lang]?lang:"en";
}
function setInterfaceLanguage(code){
 if(!LANGUAGE_NAMES[code])return;
 lang=code;
 const extra=EXTRA_LANG_UI[code]||{};
 T={...(translations[code]||translations.en),...extra};
 // Optional per-language action labels are handled by EXTRA_TEXT and SOCIAL_LABELS.
 document.documentElement.lang=code;
 document.documentElement.dir=code==="ar"||code==="he"?"rtl":"ltr";
 // The selected browser language is reapplied on the next page load; do not persist a conflicting locale.
 applyTranslations();
 // Refresh stateful content as well as static labels when the locale changes.
 if(threeReady){
  updateCosmicMode();
  refreshObjectList();
  showSelectionEditor();
  updateCosmicEpochLabel();
  updateVultaZoneUI();
  updateTimeArrowsButton();
 }
 const label=document.getElementById("languageLabel");if(label)label.textContent=tr("language");
 const languageSelect=document.getElementById("languageSelect");if(languageSelect)languageSelect.setAttribute("aria-label",tr("language"));
}
function tr(id){
 // Never silently mix English into the French interface. For other locales,
 // English remains the intentional fallback until their translations are complete.
 const translated=T?.[id]||EXTRA_TEXT[lang]?.[id]||translations[lang]?.[id]||EXTRA_TEXT[lang]?.[id];
 if(translated)return translated;
 if(lang==="fr")return id;
 return translations.en[id]||EXTRA_TEXT.en[id]||id;
}
const PARTICLE_NAMES={
 en:{photon:"Photon",electron:"Electron",positron:"Positron",proton:"Proton",neutron:"Neutron",neutrino:"Neutrino",quark:"Quark (illustrative)",gluon:"Gluon (illustrative)"},
 fr:{photon:"Photon",electron:"Électron",positron:"Positron",proton:"Proton",neutron:"Neutron",neutrino:"Neutrino",quark:"Quark (illustratif)",gluon:"Gluon (illustratif)",gluon1:"Gluon · état 1",gluon2:"Gluon · état 2",gluon3:"Gluon · état 3",gluon4:"Gluon · état 4",gluon5:"Gluon · état 5",gluon6:"Gluon · état 6",gluon7:"Gluon · état 7",gluon8:"Gluon · état 8",muon:"Muon",antimuon:"Antimuon",tau:"Tau",antitau:"Antitau",nue:"Neutrino électronique",numu:"Neutrino muonique",nutau:"Neutrino tauique",antinue:"Antineutrino électronique",antinumu:"Antineutrino muonique",antinutau:"Antineutrino tauique",up:"Quark up",antiUp:"Antiquark up",down:"Quark down",antiDown:"Antiquark down",charm:"Quark charm",antiCharm:"Antiquark charm",strange:"Quark strange",antiStrange:"Antiquark strange",top:"Quark top",antiTop:"Antiquark top",bottom:"Quark bottom",antiBottom:"Antiquark bottom",Wplus:"Boson W⁺",Wminus:"Boson W⁻",Z:"Boson Z",higgs:"Boson de Higgs"},
 es:{photon:"Fotón",electron:"Electrón",positron:"Positrón",proton:"Protón",neutron:"Neutrón",neutrino:"Neutrino",quark:"Quark (ilustrativo)",gluon:"Gluón (ilustrativo)"},
 de:{photon:"Photon",electron:"Elektron",positron:"Positron",proton:"Proton",neutron:"Neutron",neutrino:"Neutrino",quark:"Quark (schematisch)",gluon:"Gluon (schematisch)"},
 it:{photon:"Fotone",electron:"Elettrone",positron:"Positrone",proton:"Protone",neutron:"Neutrone",neutrino:"Neutrino",quark:"Quark (illustrativo)",gluon:"Gluone (illustrativo)"},
 pt:{photon:"Fóton",electron:"Elétron",positron:"Pósitron",proton:"Próton",neutron:"Nêutron",neutrino:"Neutrino",quark:"Quark (ilustrativo)",gluon:"Glúon (ilustrativo)"},
 nl:{photon:"Foton",electron:"Elektron",positron:"Positron",proton:"Proton",neutron:"Neutron",neutrino:"Neutrino",quark:"Quark (schematisch)",gluon:"Gluon (schematisch)"},
 ar:{photon:"فوتون",electron:"إلكترون",positron:"بوزيترون",proton:"بروتون",neutron:"نيوترون",neutrino:"نيوترينو",quark:"كوارك (توضيحي)",gluon:"غلوون (توضيحي)"},
 zh:{photon:"光子",electron:"电子",positron:"正电子",proton:"质子",neutron:"中子",neutrino:"中微子",quark:"夸克（示意）",gluon:"胶子（示意）"},
 ja:{photon:"光子",electron:"電子",positron:"陽電子",proton:"陽子",neutron:"中性子",neutrino:"ニュートリノ",quark:"クォーク（模式）",gluon:"グルーオン（模式）"},
 ru:{photon:"Фотон",electron:"Электрон",positron:"Позитрон",proton:"Протон",neutron:"Нейтрон",neutrino:"Нейтрино",quark:"Кварк (схема)",gluon:"Глюон (схема)"}
};
function particleName(type){return (PARTICLE_NAMES[lang]||PARTICLE_NAMES.en)[type]||SPECIES[type].name}
function applyTranslations(){
 document.title=tr("pageTitle");
 const footer=document.getElementById("footerLabel");if(footer)footer.textContent=tr("footerLabel");
 const map={normalTimeButton:"normalTime",blackHoleButton:"blackHole",subtitle:"subtitle",particlesLabel:"particles",timeLabel:"time",expansionLabel:"expansion",stateLabel:"state",hudMode:"hudMode",hudCLabel:"light",hudScaleLabel:"space",hudControls:"controls",welcomeTitle:"welcome",welcomeText:"intro",startButton:"start",addButton:"add",pauseButton:"pause",resetButton:"reset",readoutSpeedLabel:"speed",readoutEnergyLabel:"energy",readoutForceLabel:"force",readoutDistanceLabel:"arena",scienceNote:"note",cancelPlacementButton:"cancelPlacement",hubbleFlowLabel:"hubbleFlowLabel",experimentSeedLabel:"experimentSeed",applySeedButton:"applySeedReset",exportRunButton:"exportRecord",objectListLabel:"objectList",arrccMolecularTitle:"molecularTitle",arrccMolecularIntro:"molecularIntro",placeMolecularZoneButton:"placeZone",loadMolecularDemoButton:"loadDemoZones",runMolecularRepairButton:"simulateRestoration",clearMolecularZonesButton:"clearZones",activeZonesLabel:"activeZones",atomEntitiesLabel:"atomEntities",molecularStateLabel:"modelState",molecularLimitTitle:"scientificLimit",molecularLimitText:"scientificLimitText"};
 Object.keys(map).forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=tr(map[id])});
 const cameraLabels={cameraBackButton:"cameraBack",solarSystemViewButton:"showSolarSystem",zoomInButton:"zoomIn",zoomOutButton:"zoomOut",zoomResetButton:"resetZoom"};
 Object.entries(cameraLabels).forEach(([id,key])=>{const el=document.getElementById(id);if(el){el.title=tr(key);el.setAttribute("aria-label",tr(key));}});
 const canvasLabel=document.getElementById("scene");if(canvasLabel)canvasLabel.setAttribute("aria-label",tr("canvasLabel"));
 const languageSelect=document.getElementById("languageSelect");if(languageSelect)languageSelect.setAttribute("aria-label",tr("language"));
 const objectList=document.getElementById("objectList");if(objectList)objectList.setAttribute("aria-label",tr("allObjects"));
 const cosmicInfo=document.getElementById("cosmicInfo");if(cosmicInfo&&!threeReady)cosmicInfo.textContent=tr("cosmicMicroInfo");
 const hubbleLabel=document.getElementById("hubbleFlowLabel");if(hubbleLabel)hubbleLabel.textContent=tr("hubbleFlowLabel");
 const cameraControls=document.querySelector(".cameraControls");if(cameraControls)cameraControls.setAttribute("aria-label",tr("cameraControls"));
 document.getElementById("cubeButton").textContent=tr("cubeOn");if(document.getElementById("horizonButton"))document.getElementById("horizonButton").textContent=tr("horizonOn");document.getElementById("gridButton").textContent=tr(spacetimeGridVisible?"gridOn":"gridOff");if(document.getElementById("clearParticlesButton"))document.getElementById("clearParticlesButton").textContent=tr("clearParticles");document.getElementById("cmbButton").textContent=tr("cmbOn");document.getElementById("timeRateLabel").textContent=tr("timeRate");document.getElementById("selectionTitle").textContent=tr("selectionTitle");document.getElementById("editTypeLabel").textContent=tr("editType");document.getElementById("editMassLabel").textContent=tr("editMass");document.getElementById("editChargeLabel").textContent=tr("editCharge");document.getElementById("editRadiusLabel").textContent=tr("editRadius");document.getElementById("editSpinLabel").textContent=tr("editSpin");document.getElementById("applyEditButton").textContent=tr("applyEdit");document.getElementById("deleteSelectedButton").textContent=tr("deleteSelected");document.getElementById("deselectButton").textContent=tr("deselect");document.getElementById("selectionHint").textContent=tr("selectionHint");
 const select=document.getElementById("particleType"),editSelect=document.getElementById("editType");
 const previous=select.value||"photon",previousEdit=editSelect.value||"photon";
 for(const node of [select,editSelect]){node.innerHTML="";for(const [key,spec] of Object.entries(SPECIES)){const option=document.createElement("option");option.value=key;option.textContent=particleName(key)+" ("+spec.symbol+")";node.appendChild(option)}}
 select.value=SPECIES[previous]?previous:"photon";editSelect.value=SPECIES[previousEdit]?previousEdit:"photon";
 select.setAttribute("aria-label",tr("particleType"));document.getElementById("blackHoleType").setAttribute("aria-label",tr("blackHoleType"));document.getElementById("celestialType").setAttribute("aria-label",tr("celestialType"));document.getElementById("experimentSeed").setAttribute("aria-label",tr("experimentSeedAria"));
 const celestialSelect=document.getElementById("celestialType");
 if(celestialSelect){
  const previousCelestial=celestialSelect.value;
  celestialSelect.innerHTML="";
  const groups=new Map();
  for(const [key,item] of Object.entries(CELESTIAL_CATALOG)){
   const category=localizeCelestialCategory(item.category||"Autres");
   let group=groups.get(category);
   if(!group){
    group=document.createElement("optgroup");
    group.label=category;
    groups.set(category,group);
    celestialSelect.appendChild(group);
   }
   const option=document.createElement("option");
   option.value=key;
   const satelliteOrbit=SATELLITE_ORBITS[key];
   const orbitalLabel=satelliteOrbit?" · "+(satelliteOrbit.radius/1000).toLocaleString(lang==="fr"?"fr-FR":"en-US",{maximumFractionDigits:0})+" km / "+localizeCelestialName(satelliteOrbit.parent,CELESTIAL_CATALOG[satelliteOrbit.parent]?.name||satelliteOrbit.parent):item.orbitAU?" · "+item.orbitAU+(lang==="fr"?" UA":" AU"):"";
   option.textContent=(item.subtype?localizeCelestialSubtype(item.subtype)+" — ":"")+localizeCelestialName(key,item.name)+" · Ø "+(item.radius*2/1000).toLocaleString(lang==="fr"?"fr-FR":"en-US",{maximumFractionDigits:0})+" km"+orbitalLabel;
   group.appendChild(option);
  }
  if(CELESTIAL_CATALOG[previousCelestial])celestialSelect.value=previousCelestial;
 }
 const bhSelect=document.getElementById("blackHoleType");
 const bhKeys={ultraMicro:"bhUltraMicro",micro:"bhMicro",primordial:"bhPrimordial",intermediate:"bhIntermediate",stellar:"bhStellar",kerr:"bhKerr",supermassive:"bhSupermassive",ultramassive:"bhUltramassive"};
 for(const option of bhSelect.options){if(bhKeys[option.value])option.textContent=tr(bhKeys[option.value])}
 document.getElementById("status").textContent=tr("ready");
 const fourD=document.getElementById("fourDButton");if(fourD)fourD.textContent=tr(spacetime4DMode?"fourDOn":"fourDOff");
 const arrows=document.getElementById("timeArrowsButton");if(arrows)arrows.textContent=tr(timeArrowsVisible?"timeArrowsOn":"timeArrowsOff");
 const expand=document.getElementById("expandButton");if(expand)expand.textContent=tr(expansionEnabled?"expOn":"expOff");
 const languageLabel=document.getElementById("languageLabel");if(languageLabel)languageLabel.textContent=tr("language");
 applySocialLabels();
 updateStateText();
}
// -----------------------------------------------------------------------------
// THREE.JS SCENE
// -----------------------------------------------------------------------------
const canvas=document.getElementById("scene");
let renderer,scene,camera,arenaGroup,arenaBoundaryGroup,particleGroup,gridHelper,starField,mediatorGroup,spacetimeGrid,cmbGroup,cmbShell,deepSpaceGroup;
let threeReady=false;
let particles=[];
let running=false;
let expansionEnabled=true;
let simTime=0;
let cosmicSimTime=0;
let scaleFactor=1;
let lastFrame=0;
let selectedParticle=null;
let selectedBlackHole=null;
let selectedCosmicObject=null;
let objectListClock=0,cosmicLabelClock=0;
const sharedParticleGeometries=new Map();
const sharedGlowMaterials=new Map();
let sceneRaycaster=null;
let arenaBoundaryVisible=true,horizonsVisible=true,cmbVisible=true,spacetimeGridVisible=true;
let timeRate=1;
let pointerStart=null;
let cameraTheta=.75,cameraPhi=1.08,cameraDistance=5.8;
let cameraFocusTarget=null,cameraFocusCurrent=null;
const cameraViewHistory=[];
const MAX_CAMERA_VIEW_HISTORY=32;
let dragging=false,lastPointer={x:0,y:0};
const activePointers=new Map();
let pinchStartDistance=0,pinchStartZoom=0;
let placementRequest=null,placementPreview=null,placementPlane=null,placementPoint=null;
const CAMERA_ZOOM_MIN=.0000001,CAMERA_ZOOM_MAX=20000000000000,CAMERA_ZOOM_DEFAULT=5.8;
let forceMagnitude=0;
let mediators=[];
let blackHoles=[];
let cosmicObjects=[],cosmicGroup=null,cosmicRadiationPoints=null,cosmicScale=1,cosmicModeActive=false,cosmicFieldClock=0,celestialImpactEffects=[],celestialCollisionClock=0;
let mediatorClock=0;
let gridRefreshClock=0;
let gravitationalWaveGroup=null,gravitationalWaves=[];
let gravitationalWaveGeometry=null;
let hubbleFlowC=0;
let spacetime4DMode=false,spacetime4DGroup=null,spacetime4DLines=null,spacetime4DClock=0,spacetimeFutureExtent=1,timeArrowsVisible=true,spacetime4DGridLayers=[],spacetime4DGridRibs=null,spacetime4DBoundary=null,spacetime4DLabels=[],spacetime4DParticleMarkers=null,spacetime4DBHMarkers=null,spacetime4DBHHorizons=null,spacetime4DCelestialMarkers=null,spacetime4DParticleArrows=null,spacetime4DBHArrows=null,spacetime4DCMB=null;
const zeroVector={x:0,y:0,z:0};
let sharedGlowTexture=null;
let cosmicEpoch="inflation";
const encounterCooldowns=new Map();
populateLanguageSelector();
// applyTranslations() is deferred until SATELLITE_ORBITS has been initialized.
// The catalogue builder reads that map while constructing the celestial selector.

function createDeepSpaceUniverse(){
 if(!deepSpaceGroup)return;
 const makeLayer=(name)=>{const g=new THREE.Group();g.name=name;deepSpaceGroup.add(g);return g;};
 const makeSpiral=(parent,name,position,radius,color,seed=1,count=1500)=>{
  const pts=[],cols=[];let state=seed>>>0;
  const rand=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296;};
  const palette=color.map(c=>new THREE.Color(c));
  for(let i=0;i<count;i++){
   const arm=i%4,rad=Math.sqrt(rand())*.98,angle=arm*Math.PI/2+rad*8.6+(rand()-.5)*(.13+.22*rad);
   const thickness=(.012+.055*rad);
   const x=Math.cos(angle)*rad*radius+(rand()-.5)*thickness*radius;
   const z=Math.sin(angle)*rad*radius+(rand()-.5)*thickness*radius;
   const y=(rand()-.5)*(.025+.12*rad)*radius;
   pts.push(x,y,z);
   const c=palette[Math.floor(rand()*palette.length)].clone().lerp(new THREE.Color(0xffffff),.08+.22*(1-rad));
   cols.push(c.r,c.g,c.b);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  const cloud=new THREE.Points(geo,new THREE.PointsMaterial({size:Math.max(18,radius*.0018),vertexColors:true,transparent:true,opacity:.9,depthWrite:false,sizeAttenuation:true}));
  const core=new THREE.Points(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0)]),new THREE.PointsMaterial({color:0xffe6c1,size:Math.max(80,radius*.006),transparent:true,opacity:.95,depthWrite:false}));
  const group=new THREE.Group();group.name=name;group.position.copy(position);group.add(cloud,core);parent.add(group);return group;
 };
 const milky=makeLayer('Milky Way · galactic scale');
 // The Sun is not at the galactic centre: it lies in the Orion/Local Arm,
 // roughly halfway from the centre to the outer disk. The Solar System stays at (0,0,0).
 makeSpiral(milky,'Milky Way',new THREE.Vector3(-7300000,0,0),14100000,[0xffd5a0,0xffa8bd,0x9caeff,0xd7d8ff],17,9000);
 const local=makeLayer('Local Group · nearby galaxies');
 makeSpiral(local,'Andromeda Galaxy',new THREE.Vector3(700000000,28000000,-190000000),31000000,[0xffd7b0,0xb7c9ff,0xe9c9ff],23,3600);
 makeSpiral(local,'Triangulum Galaxy',new THREE.Vector3(820000000,-24000000,160000000),14000000,[0xffd9ba,0xaec8ff,0xf2c5e0],31,1700);
 makeSpiral(local,'Large Magellanic Cloud',new THREE.Vector3(-45000000,-9000000,19000000),5200000,[0xffc7a6,0x9dbaff,0xe6b8dc],41,1100);
 makeSpiral(local,'Small Magellanic Cloud',new THREE.Vector3(-57000000,12000000,38000000),3100000,[0xffc7a6,0x9dbaff,0xe6b8dc],47,800);
 // Nebulae and star-forming regions scattered through the Milky Way disk.
 const nebula=makeLayer('Nebulae · star-forming regions');
 const nebulaSpecs=[
  ['Orion Nebula',[-380000,18000,210000],18000,0xff8cbd],['Eagle Nebula',[1950000,-26000,-1450000],26000,0x8e9dff],
  ['Carina Nebula',[-2350000,38000,920000],42000,0xff9d79],['Lagoon Nebula',[1120000,14000,1050000],24000,0xff7fb7],
  ['Rosette Nebula',[1450000,-16000,-390000],30000,0xffa0cf],['North America Nebula',[-720000,20000,-920000],34000,0x7faeff],
  ['Veil Nebula',[340000, -36000,1850000],26000,0x83caff],['Heart and Soul Nebula',[-2050000,24000,1200000],39000,0xff8b9f]
 ];
 for(let n=0;n<nebulaSpecs.length;n++){
  const [name,pos,radius,color]=nebulaSpecs[n],points=[],colors=[];let st=900+n*71;
  const rnd=()=>{st=(1664525*st+1013904223)>>>0;return st/4294967296;};
  const base=new THREE.Color(color);
  for(let i=0;i<520;i++){
   const a=rnd()*Math.PI*2,u=Math.pow(rnd(),.7),v=(rnd()-.5)*.42;
   const rr=radius*u;points.push(Math.cos(a)*rr,Math.sin(a)*rr*.55+v*radius,Math.sin(a)*rr*.8);
   const c=base.clone().lerp(new THREE.Color(0x263b8c),rnd()*.45);colors.push(c.r,c.g,c.b);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const cloud=new THREE.Points(geo,new THREE.PointsMaterial({size:Math.max(14,radius*.025),vertexColors:true,transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending}));
  cloud.name=name;cloud.position.set(...pos);nebula.add(cloud);
 }
 const virgo=makeLayer('Virgo Supercluster');
 const vPts=[],vCols=[];let seed=71;const vr=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<5200;i++){
  const a=vr()*Math.PI*2,r=Math.pow(vr(),.55)*2900000,y=(vr()-.5)*r*.35;
  vPts.push(Math.cos(a)*r,y,-9000000+Math.sin(a)*r);
  const c=new THREE.Color([0x9ebcff,0xffd0a8,0xd7baff,0xffb7cf][i%4]);vCols.push(c.r,c.g,c.b);
 }
 const vg=new THREE.BufferGeometry();vg.setAttribute('position',new THREE.Float32BufferAttribute(vPts,3));vg.setAttribute('color',new THREE.Float32BufferAttribute(vCols,3));
 virgo.add(new THREE.Points(vg,new THREE.PointsMaterial({size:4200000,vertexColors:true,transparent:true,opacity:.85,depthWrite:false})));
 const laniakea=makeLayer('Laniakea · supercluster scale');
 const nodes=[[-260000000000,0,-520000000000],[-120000000000,55000000000,-650000000000],[40000000000,-25000000000,-500000000000],[220000000000,35000000000,-590000000000],[370000000000,-50000000000,-450000000000],[-40000000000,110000000000,-850000000000]];
 const webPos=[],webCol=[];
 for(let n=0;n<nodes.length;n++){
  const [cx,cy,cz]=nodes[n];
  for(let i=0;i<1000;i++){
   const a=vr()*Math.PI*2,rad=Math.pow(vr(),.6)*82000000000,y=(vr()-.5)*rad*.65;
   webPos.push(cx+Math.cos(a)*rad,cy+y,cz+Math.sin(a)*rad);
   const c=new THREE.Color([0x8db7ff,0xbba7ff,0xffcba8][n%3]);webCol.push(c.r,c.g,c.b);
  }
 }
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(webPos,3));lg.setAttribute('color',new THREE.Float32BufferAttribute(webCol,3));
 laniakea.add(new THREE.Points(lg,new THREE.PointsMaterial({size:12000000000,vertexColors:true,transparent:true,opacity:.72,depthWrite:false})));
 const observable=makeLayer('Observable universe · cosmic web');
 const cosmicPos=[],cosmicCol=[];
 // A sparse large-scale cosmic web: nodes and filaments, not one mesh per galaxy.
 const hubs=[];for(let i=0;i<36;i++){const a=i*2.399963;const r=1300000000000+((i*97000000000)%5000000000000);hubs.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(a*.73)*r*.42,-6500000000000+Math.sin(a)*r));}
 for(let h=0;h<hubs.length;h++)for(let j=0;j<110;j++){
  const t=vr(),angle=vr()*Math.PI*2,spread=(vr()-.5)*250000000000,target=hubs[(h+1+Math.floor(vr()*5))%hubs.length];
  const q=hubs[h].clone().lerp(target,t);q.x+=Math.cos(angle)*spread;q.y+=Math.sin(angle)*spread;q.z+=(vr()-.5)*spread;
  cosmicPos.push(q.x,q.y,q.z);const c=new THREE.Color([0x7daeff,0xb19cff,0xf0c6a2][h%3]);cosmicCol.push(c.r,c.g,c.b);
 }
 const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(cosmicPos,3));cg.setAttribute('color',new THREE.Float32BufferAttribute(cosmicCol,3));
 observable.add(new THREE.Points(cg,new THREE.PointsMaterial({size:350000000000,vertexColors:true,transparent:true,opacity:.58,depthWrite:false})));
 deepSpaceGroup.userData.layers={milky,local,nebula,virgo,laniakea,observable};
 updateDeepSpaceLOD();
}
function updateDeepSpaceLOD(){
 if(!deepSpaceGroup||!deepSpaceGroup.userData.layers)return;
 const d=cameraDistance,l=deepSpaceGroup.userData.layers;
 const active=cosmicModeActive&&!spacetime4DMode;
 l.milky.visible=active&&d>9000000&&d<520000000;
 l.local.visible=active&&d>50000000&&d<1500000000;
 l.nebula.visible=active&&d>1500000&&d<50000000;
 l.virgo.visible=active&&d>8000000000&&d<50000000000;
 l.laniakea.visible=active&&d>50000000000&&d<1500000000000;
 l.observable.visible=active&&d>1000000000000;
}

function init3D(){
 if(!window.THREE)throw new Error("Three.js unavailable");
 // Construct Three.js objects only after confirming the library is present.
 sceneRaycaster=new THREE.Raycaster();
 cameraFocusTarget=new THREE.Vector3();cameraFocusCurrent=new THREE.Vector3();
 placementPlane=new THREE.Plane();placementPoint=new THREE.Vector3();
 renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,.85));
 renderer.info.autoReset=true;
 renderer.setClearColor(0x020204,1);
 renderer.sortObjects=false;
 scene=new THREE.Scene();
 scene.fog=null;
 camera=new THREE.PerspectiveCamera(48,1,.00000001,50000000000000);
 scene.add(new THREE.AmbientLight(0xffffff,1.15));
 const key=new THREE.PointLight(0xffffff,2.4,80);key.position.set(4,6,5);scene.add(key);
 const blue=new THREE.PointLight(0x3266aa,1.2,80);blue.position.set(-5,-2,-4);scene.add(blue);
 arenaGroup=new THREE.Group();scene.add(arenaGroup);
 arenaBoundaryGroup=new THREE.Group();arenaGroup.add(arenaBoundaryGroup);
 particleGroup=new THREE.Group();scene.add(particleGroup);
 cosmicGroup=new THREE.Group();scene.add(cosmicGroup);
 deepSpaceGroup=new THREE.Group();scene.add(deepSpaceGroup);createDeepSpaceUniverse();
 const radGeo=new THREE.BufferGeometry();radGeo.setAttribute("position",new THREE.Float32BufferAttribute([],3));radGeo.setAttribute("color",new THREE.Float32BufferAttribute([],3));cosmicRadiationPoints=new THREE.Points(radGeo,new THREE.PointsMaterial({size:.05,vertexColors:true,transparent:true,opacity:.8,depthWrite:false}));cosmicGroup.add(cosmicRadiationPoints);
 mediatorGroup=new THREE.Group();scene.add(mediatorGroup);
 gravitationalWaveGroup=new THREE.Group();scene.add(gravitationalWaveGroup);
 gravitationalWaveGeometry=new THREE.SphereGeometry(1,28,18);
 createSpacetimeGrid();
 const box=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-BASE_ARENA/2,-BASE_ARENA/2,-BASE_ARENA/2),new THREE.Vector3(BASE_ARENA/2,BASE_ARENA/2,BASE_ARENA/2)),0x4c4c4c);
 arenaBoundaryGroup.add(box);
 const edges=new THREE.EdgesGeometry(new THREE.BoxGeometry(BASE_ARENA,BASE_ARENA,BASE_ARENA));
 const wire=new THREE.LineSegments(edges,new THREE.LineBasicMaterial({color:0x5c5130,transparent:true,opacity:.65}));
 arenaBoundaryGroup.add(wire);
 const axes=new THREE.AxesHelper(.8);axes.material.transparent=true;axes.material.opacity=.35;arenaBoundaryGroup.add(axes);
 createCMB();
 createSpacetime4D();
 starField=null; // Fond noir sans étoiles décoratives.
 resize3D();
 window.addEventListener("resize",resize3D);
 canvas.addEventListener("pointerdown",onPointerDown);
 canvas.addEventListener("pointermove",updatePlacementPreviewFromEvent);
 window.addEventListener("pointermove",onPointerMove,{passive:false});
 window.addEventListener("pointerup",onPointerUp);
 window.addEventListener("pointercancel",onPointerUp);
 document.getElementById("zoomInButton").addEventListener("click",()=>zoomCamera(.78));
 document.getElementById("zoomOutButton").addEventListener("click",()=>zoomCamera(1.28));
 document.getElementById("zoomResetButton").addEventListener("click",returnToSolarSystemView);
 document.getElementById("cameraBackButton").addEventListener("click",restorePreviousCameraView);
 document.getElementById("solarSystemViewButton").addEventListener("click",returnToSolarSystemView);

 document.getElementById("timeRate").addEventListener("input",e=>{timeRate=Number(e.target.value);document.getElementById("timeRateValue").textContent=timeRate.toFixed(1)+"×"});
 canvas.addEventListener("wheel",e=>{e.preventDefault();cameraDistance=THREE.MathUtils.clamp(cameraDistance*Math.exp(e.deltaY*.00115),CAMERA_ZOOM_MIN,CAMERA_ZOOM_MAX);},{passive:false});
 threeReady=true;
 document.getElementById("cubeButton").textContent=tr("cubeOn");if(document.getElementById("horizonButton"))document.getElementById("horizonButton").textContent=tr("horizonOn");document.getElementById("gridButton").textContent=tr(spacetimeGridVisible?"gridOn":"gridOff");if(document.getElementById("clearParticlesButton"))document.getElementById("clearParticlesButton").textContent=tr("clearParticles");document.getElementById("cmbButton").textContent=tr("cmbOn");
}
function resize3D(){
 if(!renderer||!camera)return;
 const r=canvas.getBoundingClientRect();const w=Math.max(1,r.width),h=Math.max(1,r.height);
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
function pointerGap(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function zoomCamera(factor){cameraDistance=THREE.MathUtils.clamp(cameraDistance*factor,CAMERA_ZOOM_MIN,CAMERA_ZOOM_MAX)}
function onPointerDown(e){
 if(placementRequest){e.preventDefault();activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture?.(e.pointerId);pointerStart={x:e.clientX,y:e.clientY};dragging=false;return;}
 activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 canvas.setPointerCapture?.(e.pointerId);
 if(activePointers.size===1){
  dragging=true;pointerStart={x:e.clientX,y:e.clientY};lastPointer={x:e.clientX,y:e.clientY};
 }else if(activePointers.size===2){
  dragging=false;pointerStart=null;
  const pts=[...activePointers.values()];pinchStartDistance=pointerGap(pts[0],pts[1]);pinchStartZoom=cameraDistance;
 }
}
function onPointerUp(e){
 if(placementRequest){const start=pointerStart;activePointers.delete(e.pointerId);pointerStart=null;dragging=false;if(e.type==="pointercancel")return;if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<12)commitPlacement(e);return;}
 const wasSingle=activePointers.size===1;
 const start=pointerStart;
 activePointers.delete(e.pointerId);
 if(wasSingle&&start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<6)pickSceneObject(e);
 if(activePointers.size===1){
  const remaining=[...activePointers.values()][0];
  lastPointer={x:remaining.x,y:remaining.y};pointerStart=null;dragging=true;
 }else{
  dragging=false;pointerStart=null;
  if(activePointers.size===0){pinchStartDistance=0;}
 }
}
function beginPlacement(kind,key){
 if(!threeReady)return;
 placementRequest={kind,key};
 if(!placementPreview){
  const material=new THREE.MeshBasicMaterial({color:0xd8d5ce,wireframe:true,transparent:true,opacity:.72,depthWrite:false});
  placementPreview=new THREE.Mesh(new THREE.SphereGeometry(.075,14,10),material);
  placementPreview.renderOrder=999;scene.add(placementPreview);
 }
 placementPreview.visible=true;
 const cancel=document.getElementById("cancelPlacementButton");if(cancel)cancel.style.display="inline-block";
 setStatus(tr("placementHint"));
}
function cancelPlacement(){
 placementRequest=null;dragging=false;pointerStart=null;activePointers.clear();
 if(placementPreview)placementPreview.visible=false;
 const cancel=document.getElementById("cancelPlacementButton");if(cancel)cancel.style.display="none";
}
function getPlacementPoint(e){
 if(!camera||!renderer)return null;
 const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;
 const mouse=new THREE.Vector2(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
 sceneRaycaster.setFromCamera(mouse,camera);
 const normal=camera.getWorldDirection(new THREE.Vector3());
 placementPlane.setFromNormalAndCoplanarPoint(normal,new THREE.Vector3(0,0,0));
 if(!sceneRaycaster.ray.intersectPlane(placementPlane,placementPoint))return null;
 const limit=cosmicModeActive?2.45:BASE_ARENA*1.45;
 placementPoint.clamp(new THREE.Vector3(-limit,-limit,-limit),new THREE.Vector3(limit,limit,limit));
 return placementPoint.clone();
}
function updatePlacementPreviewFromEvent(e){
 if(!placementRequest||!placementPreview)return;
 const point=getPlacementPoint(e);if(point){placementPreview.position.copy(point);placementPreview.visible=true;}else placementPreview.visible=false;
}
function commitPlacement(e){
 if(!placementRequest)return;
 const point=getPlacementPoint(e);if(!point)return;
 const request=placementRequest;cancelPlacement();
 const physicalPoint=cosmicModeActive?point.clone().multiplyScalar(1/Math.max(cosmicScale,1e-12)):point.clone();
 if(request.kind==="particle"){
  const p=makeParticle(request.key,physicalPoint);if(!p){setStatus(tr("maxReached"));return;}
  setStatus(tr("added")+": "+particleName(p.type));
 }else if(request.kind==="blackHole"){
  const preset=BLACK_HOLE_PRESETS[request.key]||BLACK_HOLE_PRESETS.intermediate;
  const bh=buildBlackHole(preset.mass,physicalPoint,preset.spin,randomDirection().multiplyScalar(.006+randomUnit()*.012));
  emitGravitationalWave(bh.position,bh.mass,.72,"formation");updateCosmicMode();updateSpacetimeGrid();selectedBlackHole=bh;selectedParticle=null;selectedCosmicObject=null;showSelectionEditor();focusSelectedObject();refreshObjectList();
  setStatus(tr("blackHoleCreated")+" · "+blackHolePresetLabel(request.key)+" · r₊="+bh.rs.toExponential(2)+" m");
 }else if(request.kind==="celestial") addCelestialObject(point);
}
function pickSceneObject(e){
 if(!camera||!renderer)return;
 const rect=canvas.getBoundingClientRect();const mouse=new THREE.Vector2(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
 sceneRaycaster.setFromCamera(mouse,camera);
 const targets=[...particles.map(p=>p.mesh),...blackHoles.map(b=>b.core),...cosmicObjects.map(o=>o.mesh)];
 const hit=sceneRaycaster.intersectObjects(targets,true)[0];
 if(!hit){clearSelection();return;}
 let object=hit.object;while(object&&!object.userData.particleId&&!object.userData.blackHoleId&&!object.userData.celestialId)object=object.parent;
 if(!object){clearSelection();return;}
 selectObjectFromList(object.userData.particleId?'p:'+object.userData.particleId:object.userData.blackHoleId?'b:'+object.userData.blackHoleId:'c:'+object.userData.celestialId);
}
function onPointerMove(e){
 if(placementRequest){updatePlacementPreviewFromEvent(e);if(activePointers.has(e.pointerId))activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});return;}
 if(!activePointers.has(e.pointerId))return;
 activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(activePointers.size>=2){
  const pts=[...activePointers.values()],distance=pointerGap(pts[0],pts[1]);
  if(pinchStartDistance>0)cameraDistance=THREE.MathUtils.clamp(pinchStartZoom*(pinchStartDistance/Math.max(1,distance)),CAMERA_ZOOM_MIN,CAMERA_ZOOM_MAX);
  e.preventDefault();return;
 }
 if(!dragging)return;
 const dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y;
 cameraTheta-=dx*.006;cameraPhi=Math.max(.12,Math.min(Math.PI-.12,cameraPhi+dy*.006));
 lastPointer={x:e.clientX,y:e.clientY};
}
function updateCamera(){
 const s=cosmicModeActive?1:Math.max(1,scaleFactor);
 const d=cameraDistance*Math.pow(s,.82);
 // Smoothly track the selected body instead of forcing the camera to the origin.
 cameraFocusCurrent.lerp(cameraFocusTarget,.16);
 const offset=new THREE.Vector3(d*Math.sin(cameraPhi)*Math.cos(cameraTheta),d*Math.cos(cameraPhi),d*Math.sin(cameraPhi)*Math.sin(cameraTheta));
 camera.position.copy(cameraFocusCurrent).add(offset);
 camera.lookAt(cameraFocusCurrent);
 updateDeepSpaceLOD();
}
function saveCameraView(){
 cameraViewHistory.push({focus:cameraFocusTarget.clone(),distance:cameraDistance,theta:cameraTheta,phi:cameraPhi});
 if(cameraViewHistory.length>MAX_CAMERA_VIEW_HISTORY)cameraViewHistory.shift();
}
function restorePreviousCameraView(){
 const previous=cameraViewHistory.pop();
 if(!previous)return;
 cameraFocusTarget.copy(previous.focus);cameraDistance=previous.distance;cameraTheta=previous.theta;cameraPhi=previous.phi;
}
function returnToSolarSystemView(){
 saveCameraView();cameraFocusTarget.set(0,0,0);cameraDistance=CAMERA_ZOOM_DEFAULT;cameraTheta=.75;cameraPhi=1.08;
}
function focusSelectedObject(){
 if(!camera)return;
 let object=null,renderRadius=.02;
 if(selectedCosmicObject){object=selectedCosmicObject.mesh;renderRadius=selectedCosmicObject.displayRadius||.00001;}
 else if(selectedBlackHole){object=selectedBlackHole.core;renderRadius=selectedBlackHole.visualRadius||.01;}
 else if(selectedParticle){object=selectedParticle.mesh;renderRadius=selectedParticle.visualRadius||.015;}
 if(!object)return;
 saveCameraView();
 object.getWorldPosition(cameraFocusTarget);
 // Keep the selected body comfortably large in frame, including Earth and small moons.
 cameraDistance=THREE.MathUtils.clamp(renderRadius*3.2,CAMERA_ZOOM_MIN*1.5,CAMERA_ZOOM_MAX);
}

// -----------------------------------------------------------------------------
// SPACETIME GEOMETRY, MEDIATOR EXCHANGES AND BLACK HOLES
// -----------------------------------------------------------------------------
function createSpacetimeGrid(){
 // A cubic 3D lattice: lines run along X, Y and Z, not on a single plane.
 const positions=[];const segments=16,extent=BASE_ARENA*1.35,steps=18;
 for(let axis=0;axis<3;axis++)for(let i=0;i<=segments;i++)for(let j=0;j<=segments;j++){
  for(let k=0;k<steps;k++){
   const t0=-extent+2*extent*k/steps,t1=-extent+2*extent*(k+1)/steps;
   const a=[-extent+2*extent*i/segments,-extent+2*extent*j/segments,0];
   const b=[...a];
   if(axis===0){a[0]=t0;b[0]=t1;a[1]=-extent+2*extent*i/segments;a[2]=-extent+2*extent*j/segments;b[1]=a[1];b[2]=a[2];}
   if(axis===1){a[1]=t0;b[1]=t1;a[0]=-extent+2*extent*i/segments;a[2]=-extent+2*extent*j/segments;b[0]=a[0];b[2]=a[2];}
   if(axis===2){a[2]=t0;b[2]=t1;a[0]=-extent+2*extent*i/segments;a[1]=-extent+2*extent*j/segments;b[0]=a[0];b[1]=a[1];}
   positions.push(...a,...b);
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
 spacetimeGrid=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0x426b86,transparent:true,opacity:.19,depthWrite:false}));
 spacetimeGrid.userData.basePositions=new Float32Array(positions);spacetimeGrid.visible=spacetimeGridVisible;scene.add(spacetimeGrid);
}
function updateSpacetimeGrid(){
 if(!spacetimeGrid)return;
 const attr=spacetimeGrid.geometry.attributes.position,base=spacetimeGrid.userData.basePositions;
 // A 3D embedding-like distortion around black holes. The deformation is
 // deliberately exaggerated so it remains visible at this metre-scale view.
 for(let i=0;i<attr.count;i++){
  const x=base[i*3],y=base[i*3+1],z=base[i*3+2];let dx=0,dy=0,dz=0;
  for(const bh of blackHoles){
   const vx=bh.position.x-x,vy=bh.position.y-y,vz=bh.position.z-z;
   const r=Math.sqrt(vx*vx+vy*vy+vz*vz)+.035;
   const strength=Math.min(.85,bh.visualRadius*.82/(r+.04));
   const ux=vx/r,uy=vy/r,uz=vz/r;
   const tangentX=bh.axis.y*uz-bh.axis.z*uy;
   const tangentY=bh.axis.z*ux-bh.axis.x*uz;
   const tangentZ=bh.axis.x*uy-bh.axis.y*ux;
   const twist=strength*bh.spin*.22;
   dx+=ux*strength+tangentX*twist;dy+=uy*strength+tangentY*twist;dz+=uz*strength+tangentZ*twist;
  }
  attr.setXYZ(i,x+dx,y+dy,z+dz);
 }
 attr.needsUpdate=true;spacetimeGrid.geometry.computeBoundingSphere();
}
function createCMB(){
 cmbGroup=new THREE.Group();
 arenaGroup.add(cmbGroup);
 const geo=new THREE.IcosahedronGeometry(BASE_ARENA*.48,5);
 const colors=[];
 const pos=geo.attributes.position;
 const cold=new THREE.Color(0x244d91);
 const hot=new THREE.Color(0xd58a4a);
 const color=new THREE.Color();
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  // Carte anisotrope schematique du fond diffus cosmologique.
  const n=Math.sin(x*5.7+y*3.1)*Math.cos(z*4.8)+.45*Math.sin(y*8.2-z*2.7);
  color.copy(cold).lerp(hot,Math.max(0,Math.min(1,.5+n*.12)));
  colors.push(color.r,color.g,color.b);
 }
 geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
 const shell=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}));
 shell.frustumCulled=false;
 cmbGroup.add(shell);
 cmbShell=shell;
}
function populateInitialParticles(){
 if(!threeReady||particles.length)return;
 // A hot primordial plasma: photons, gluons, quarks/antiquarks, leptons,
 // neutrinos and electroweak bosons. Hadrons are intentionally absent at t≈0.
 const mix=[
  "photon","photon","photon","photon","photon",
  "gluon1","gluon2","gluon3","gluon4","gluon5","gluon6","gluon7","gluon8",
  "up","antiUp","down","antiDown","strange","antiStrange",
  "electron","positron","muon","antimuon","nue","antinue","numu","antinumu",
  "Wplus","Wminus","Z","higgs"
 ];
 for(let i=0;i<INITIAL_PARTICLES;i++){
  const type=mix[Math.floor(randomUnit()*mix.length)];
  const p=makeParticle(type,new THREE.Vector3(0,0,0));
  if(!p)continue;
  // The early universe is represented by a tiny but spatially distributed
  // patch, not particles exploding from one privileged point.
  const dir=randomDirection();
  const radius=INITIAL_UNIVERSE_RADIUS*Math.cbrt(randomUnit());
  p.pos.copy(dir).multiplyScalar(radius);
  // Isotropic random momenta; the expansion of space is handled separately.
  p.mesh.position.copy(p.pos);
 }
 updateParticleCount();
}
function clearMediators(){
 for(const m of mediators){mediatorGroup.remove(m.dot);m.dot.geometry.dispose();m.dot.material.dispose();}
 mediators=[];encounterCooldowns.clear();
}
function spawnMediator(a,b,type){
 // A mediator is shown only as a tiny, short-lived contact flash. No connector
 // or coloured beam is drawn between the two interacting particles.
 if(mediators.length>=110)return;
 const color=type==="virtualPhoton"?0x9bdcff:type==="weakBoson"?0xd4a0ff:0xffbd4a;
 const midpoint=a.pos.clone().add(b.pos).multiplyScalar(.5);
 const dot=new THREE.Mesh(
  new THREE.SphereGeometry(.006,8,8),
  new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95})
 );
 dot.position.copy(midpoint);mediatorGroup.add(dot);
 mediators.push({a,b,type,dot,origin:midpoint,age:0,life:.07+randomUnit()*.06});
}
function updateMediatorExchanges(dt){
 // Exchanges are generated by close encounters, never by distant pairs.
 const cellSize=.075, buckets=new Map(), seen=new Set();
 for(const p of particles){
  const key=[Math.floor(p.pos.x/cellSize),Math.floor(p.pos.y/cellSize),Math.floor(p.pos.z/cellSize)].join(',');
  if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(p);
 }
 for(const [key,list] of buckets){
  const [cx,cy,cz]=key.split(',').map(Number);
  for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++)for(let oz=-1;oz<=1;oz++){
   const other=buckets.get([cx+ox,cy+oy,cz+oz].join(','));if(!other)continue;
   for(const a of list)for(const b of other){
    if(a===b)continue;
    const pair=a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id;if(seen.has(pair))continue;seen.add(pair);
    const delta=b.pos.clone().sub(a.pos),distance=delta.length();
    const contact=(a.visualRadius+b.visualRadius)*1.55;
    if(distance>contact)continue;
    const last=encounterCooldowns.get(pair)||-Infinity;
    if(simTime-last<.12)continue;
    let exchanged=false;
    if(a.charge!==0&&b.charge!==0){spawnMediator(a,b,"virtualPhoton");exchanged=true;}
    const strongKinds=["quark","gauge-boson","hadron"];
    if(strongKinds.includes(a.spec.kind)&&strongKinds.includes(b.spec.kind)&&
       (a.spec.kind==="quark"||b.spec.kind==="quark"||a.type.startsWith("gluon")||b.type.startsWith("gluon"))){
     spawnMediator(a,b,"gluon");exchanged=true;
     // Schematic colour exchange among quarks/gluons, not a full SU(3) solver.
     if(a.spec.kind==="quark"&&b.spec.kind==="quark"){
      const old=a.colorCharge;a.colorCharge=b.colorCharge;b.colorCharge=old;
      const colors={red:0xff5050,green:0x55ff9a,blue:0x559bff};
      a.mesh.material.color.setHex(colors[a.colorCharge]);b.mesh.material.color.setHex(colors[b.colorCharge]);
     }
    }
    const isWeakCarrier=t=>{const q=t.toLowerCase();return q.startsWith("nu")||(q.startsWith("anti")&&q.includes("nu"))||t==="Wplus"||t==="Wminus"||t==="Z";};
    if((isWeakCarrier(a.type)||isWeakCarrier(b.type))&&randomUnit()<.12){
     spawnMediator(a,b,"weakBoson");exchanged=true;
    }
    if(exchanged)encounterCooldowns.set(pair,simTime);
   }
  }
 }
 for(let i=mediators.length-1;i>=0;i--){
  const m=mediators[i];m.age+=dt;
  if(m.age>m.life||!particles.includes(m.a)||!particles.includes(m.b)){
   mediatorGroup.remove(m.dot);m.dot.geometry.dispose();m.dot.material.dispose();mediators.splice(i,1);continue;
  }
  const t=m.age/m.life;
  m.dot.position.copy(m.a.pos).add(m.b.pos).multiplyScalar(.5);
  const pulse=.55+Math.sin(t*Math.PI)*1.8;
  m.dot.scale.setScalar(pulse);m.dot.material.opacity=1-t;
 }
 if(encounterCooldowns.size>3000){
  for(const [key,time] of encounterCooldowns)if(simTime-time>2)encounterCooldowns.delete(key);
 }
}
const SOLAR_MASS=1.98847e30;
const BLACK_HOLE_PRESETS={
 ultraMicro:{label:"Ultra-microscopic",mass:1e8,spin:0},
 micro:{label:"Micro / primordial",mass:1e12,spin:0},
 primordial:{label:"Primordial",mass:1e22,spin:.08},
 intermediate:{label:"Intermediate",mass:1e26,spin:.25},
 stellar:{label:"Stellar-mass",mass:10*SOLAR_MASS,spin:.55},
 kerr:{label:"Rotating Kerr",mass:10*SOLAR_MASS,spin:.95},
 supermassive:{label:"Supermassive (Sgr A* scale)",mass:4.3e6*SOLAR_MASS,spin:.72},
 ultramassive:{label:"Ultramassive (M87* scale)",mass:6.5e9*SOLAR_MASS,spin:.88}
};
const BLACK_HOLE_LABEL_KEYS={ultraMicro:"bhUltraMicro",micro:"bhMicro",primordial:"bhPrimordial",intermediate:"bhIntermediate",stellar:"bhStellar",kerr:"bhKerr",supermassive:"bhSupermassive",ultramassive:"bhUltramassive"};
function blackHolePresetLabel(key){return tr(BLACK_HOLE_LABEL_KEYS[key]||"bhIntermediate")}
function blackHoleVisualRadius(mass){
 // Display marker only: never inflate the event horizon into a giant shell.
 // The physical Kerr radius remains in bh.rs for gravity/accretion calculations.
 const decades=Math.max(0,Math.min(1,(Math.log10(Math.max(1,mass))-8)/19));
 return .014 + decades*.022;
}
function refreshBlackHoleVisualScale(){
 if(!blackHoles.length)return;
 const maxRs=Math.max(...blackHoles.map(b=>b.rs));
 const displayMetersPerUnit=maxRs<BASE_ARENA*.05?maxRs/.30:Math.max(BASE_ARENA/2/1.1,maxRs/1.1);
 for(const bh of blackHoles){
  bh.visualRadius=cosmicModeActive?Math.max(1e-30,bh.rs*cosmicScale):Math.max(1e-30,bh.rs/displayMetersPerUnit);
  bh.core.geometry.dispose();bh.core.geometry=new THREE.SphereGeometry(bh.visualRadius,24,18);
  bh.horizon.geometry.dispose();bh.horizon.geometry=new THREE.SphereGeometry(bh.visualRadius,12,8);bh.horizon.material.transparent=true;bh.horizon.material.opacity=0;bh.horizon.material.depthWrite=false;bh.horizon.visible=false;
  const pos=cosmicModeActive?bh.position.clone().multiplyScalar(cosmicScale):bh.position;
  bh.core.position.copy(pos);bh.core.visible=true;bh.horizon.position.copy(pos);bh.horizon.visible=false;bh.horizon.material.transparent=true;bh.horizon.material.opacity=0;bh.horizon.material.depthWrite=false;if(bh.disk){bh.disk.position.copy(pos);}
  const parent=cosmicModeActive?cosmicGroup:particleGroup;
  if(bh.core.parent!==parent){bh.core.parent?.remove(bh.core);parent.add(bh.core);}
  if(bh.horizon.parent)bh.horizon.parent.remove(bh.horizon);
  if(bh.disk&&bh.disk.parent!==parent){bh.disk.parent?.remove(bh.disk);parent.add(bh.disk);}
 }
}
function kerrHorizonRadius(mass,spin){
 const rg=G*mass/(C*C),a=Math.max(0,Math.min(.998,spin||0));
 return rg*(1+Math.sqrt(1-a*a));
}
function createAccretionDisc(radius,parent,position,spin=0){
 const group=new THREE.Group();group.position.copy(position);
 const inner=new THREE.Mesh(new THREE.TorusGeometry(radius*1.58,Math.max(.0007,radius*.095),7,48),new THREE.MeshBasicMaterial({color:0xffd0a0,transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false}));
 const outer=new THREE.Mesh(new THREE.TorusGeometry(radius*2.02,Math.max(.00045,radius*.035),6,48),new THREE.MeshBasicMaterial({color:0xffc58a,transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false}));
 inner.rotation.x=outer.rotation.x=Math.PI/2;
 group.add(inner,outer);group.rotation.y=spin*.35;parent.add(group);return group;
}
function disposeAccretionDisc(group){
 if(!group)return;group.parent?.remove(group);group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
}
function refreshAccretionDisc(bh,parent,position){
 disposeAccretionDisc(bh.disk);bh.disk=createAccretionDisc(bh.visualRadius,parent,position,bh.spin);
}
function buildBlackHole(mass,position,spin=0,velocity=null){
 const rs=kerrHorizonRadius(mass,spin),visualRadius=blackHoleVisualRadius(mass);
 const parent=cosmicModeActive?cosmicGroup:particleGroup,displayPosition=cosmicModeActive?position.clone().multiplyScalar(cosmicScale):position;
 const core=new THREE.Mesh(new THREE.SphereGeometry(visualRadius,32,24),new THREE.MeshBasicMaterial({color:0x000000}));core.position.copy(displayPosition);core.visible=true;parent.add(core);
 // The compact black core is the visual marker. The legacy horizon shell is retained for compatibility but is fully transparent (opacity 0); physical radius remains stored separately in bh.rs.
 const horizon=new THREE.Mesh(new THREE.SphereGeometry(visualRadius,12,8),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,depthWrite:false}));horizon.position.copy(displayPosition);horizon.visible=false;horizon.raycast=()=>{};horizon.scale.set(1,1-.12*spin,1);
 const axis=new THREE.Vector3(0,1,0);
 const disk=createAccretionDisc(visualRadius,parent,displayPosition,spin);
 const bh={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+randomUnit()),position:position.clone(),velocity:velocity?velocity.clone():new THREE.Vector3(),mass,rs,spin,visualRadius,core,horizon,disk,axis,angularPhase:randomUnit()*Math.PI*2,history:[],historyClock:0,lastWaveVelocity:velocity?velocity.clone():new THREE.Vector3(),waveClock:0,createdAt:simTime};
 core.userData.blackHoleId=bh.id;horizon.userData.blackHoleId=bh.id;blackHoles.push(bh);refreshBlackHoleVisualScale();refreshObjectList();return bh;
}
function emitGravitationalWave(position,mass=1e30,strength=1,reason="perturbation"){
 if(!gravitationalWaveGroup||!gravitationalWaveGeometry)return;
 const source=cosmicModeActive?position.clone().multiplyScalar(cosmicScale):position.clone();
 const material=new THREE.MeshBasicMaterial({color:0x9b83ff,wireframe:true,transparent:true,opacity:0,depthWrite:false});
 const shell=new THREE.Mesh(gravitationalWaveGeometry,material);
 // The old purple expanding wireframe was visually indistinguishable from a fake horizon.
 // Keep the wave event bookkeeping, but never render a spherical shell in 3D.
 shell.visible=false; shell.position.copy(source);shell.scale.setScalar(.001);gravitationalWaveGroup.add(shell);
 const wave={source:source.clone(),age:0,mass:Math.max(1,mass),strength:Math.max(.15,Math.min(3,strength)),reason,
  cosmic:cosmicModeActive,sceneScale:cosmicModeActive?cosmicScale:1,scaleAtEmission:scaleFactor,shell,material,fourD:[]};
 // In 4D, successive spherical wavefronts form a world-tube advancing along
 // the time axis. This is the gravitational wave itself, not a light-cone guide.
 if(spacetime4DGroup){
  const mat4=new THREE.MeshBasicMaterial({color:0x8e78ed,wireframe:true,transparent:true,opacity:0,depthWrite:false});
  for(let i=1;i<=7;i++){
   const mesh=new THREE.Mesh(gravitationalWaveGeometry,mat4);
   mesh.scale.setScalar(.001);mesh.visible=false;spacetime4DGroup.add(mesh);
   wave.fourD.push({mesh,fraction:i/7});
  }
  wave.material4D=mat4;
 }
 gravitationalWaves.push(wave);
 updateGravitationalWaves(0);
 // Bound memory and GPU work during repeated interactions.
 while(gravitationalWaves.length>12){const old=gravitationalWaves.shift();disposeGravitationalWave(old);}
}
function disposeGravitationalWave(wave){
 wave.shell.parent?.remove(wave.shell);wave.material.dispose();
 for(const item of wave.fourD)item.mesh.parent?.remove(item.mesh);
 if(wave.material4D)wave.material4D.dispose();
}
function updateGravitationalWaves(simDt){
 if(!gravitationalWaves.length)return;
 const timeAxis=new THREE.Vector3(.62,.48,.62).normalize();
 for(let i=gravitationalWaves.length-1;i>=0;i--){
  const w=gravitationalWaves[i];w.age+=simDt;
  const expansion=w.cosmic?1:(w.scaleAtEmission>0?scaleFactor/w.scaleAtEmission:1);
  const center=w.source.clone().multiplyScalar(expansion);
  // Local propagation is exactly c, matching photons. The scale-factor term
  // adds metric recession on top of local propagation (Hubble flow).
  const radius=C*w.age*w.sceneScale*expansion;
  const maxRadius=BASE_ARENA*4*w.sceneScale*Math.max(1,scaleFactor);
  w.shell.position.copy(center);w.shell.scale.setScalar(Math.max(.001,radius));w.shell.visible=false;
  const pulse=.72+.22*Math.sin(w.age/(TIME_SCALE*.11));
  w.material.opacity=0;w.shell.visible=false;
  for(const item of w.fourD){
   const r=Math.max(.001,radius*item.fraction);
   item.mesh.position.copy(center).addScaledVector(timeAxis,r);
   item.mesh.scale.setScalar(r);
   item.mesh.visible=false;
  }
  if(radius>maxRadius||!Number.isFinite(radius)){
   gravitationalWaves.splice(i,1);disposeGravitationalWave(w);
  }
 }
}
function clearGravitationalWaves(){
 for(const wave of gravitationalWaves)disposeGravitationalWave(wave);
 gravitationalWaves=[];
}

function addBlackHole(){
 if(!threeReady)return;
 const key=document.getElementById("blackHoleType").value;beginPlacement("blackHole",key);
}
function addBlackHoleAt(position,key){
 const preset=BLACK_HOLE_PRESETS[key]||BLACK_HOLE_PRESETS.intermediate;
 const velocity=randomDirection().multiplyScalar(0.006+randomUnit()*.012);
 const bh=buildBlackHole(preset.mass,position,preset.spin,velocity);
 emitGravitationalWave(bh.position,bh.mass,.72,"formation");
 if(cosmicModeActive)rebuildCelestialSceneLayout();updateCosmicMode();updateSpacetimeGrid();selectedBlackHole=bh;selectedParticle=null;selectedCosmicObject=null;showSelectionEditor();focusSelectedObject();refreshObjectList();setStatus(tr("blackHoleCreated")+" · "+blackHolePresetLabel(key)+" · r₊="+bh.rs.toExponential(2)+" m");
}
function removeBlackHole(bh){bh.core.parent?.remove(bh.core);bh.horizon.parent?.remove(bh.horizon);disposeAccretionDisc(bh.disk);bh.core.geometry.dispose();bh.core.material.dispose();bh.horizon.geometry.dispose();bh.horizon.material.dispose();blackHoles=blackHoles.filter(x=>x!==bh);if(selectedBlackHole===bh)selectedBlackHole=null;refreshObjectList();if(cosmicModeActive)rebuildCelestialSceneLayout();else refreshBlackHoleVisualScale();updateCosmicMode();updateSpacetimeGrid();}
function updateBlackHoleMass(bh,mass){
 emitGravitationalWave(bh.position,bh.mass,1.05,"mass-change");
 bh.mass=Math.max(1,mass);bh.rs=kerrHorizonRadius(bh.mass,bh.spin);bh.visualRadius=blackHoleVisualRadius(bh.mass);
 bh.core.geometry.dispose();bh.core.geometry=new THREE.SphereGeometry(bh.visualRadius,32,24);
 bh.horizon.geometry.dispose();bh.horizon.geometry=new THREE.SphereGeometry(bh.visualRadius,12,8);bh.horizon.material.transparent=true;bh.horizon.material.opacity=0;bh.horizon.material.depthWrite=false;bh.horizon.visible=false;bh.horizon.scale.set(1,1-.12*bh.spin,1);refreshAccretionDisc(bh,cosmicModeActive?cosmicGroup:particleGroup,cosmicModeActive?bh.position.clone().multiplyScalar(cosmicScale):bh.position);if(cosmicModeActive)rebuildCelestialSceneLayout();else refreshBlackHoleVisualScale();updateCosmicMode();
}
function updateBlackHoleSpin(bh,spin){emitGravitationalWave(bh.position,bh.mass,.9,"spin-change");bh.spin=Math.max(0,Math.min(.998,spin));bh.rs=kerrHorizonRadius(bh.mass,bh.spin);bh.horizon.scale.set(1,1-.12*bh.spin,1);if(cosmicModeActive)rebuildCelestialSceneLayout();else refreshBlackHoleVisualScale();updateCosmicMode();}
function mergeBlackHoles(a,b){
 const total=a.mass+b.mass;
 const position=a.position.clone().multiplyScalar(a.mass).addScaledVector(b.position,b.mass).multiplyScalar(1/total);
 const velocity=a.velocity.clone().multiplyScalar(a.mass).addScaledVector(b.velocity,b.mass).multiplyScalar(1/total);
 const separation=b.position.clone().sub(a.position);
 const relativeVelocity=b.velocity.clone().sub(a.velocity);
 const reducedMass=a.mass*b.mass/total;
 // Dimensionless Kerr spin from the vector sum of both spins and orbital angular momentum.
 const angularMomentum=a.axis.clone().multiplyScalar(a.spin*G*a.mass*a.mass/C)
  .add(b.axis.clone().multiplyScalar(b.spin*G*b.mass*b.mass/C))
  .add(separation.clone().cross(relativeVelocity).multiplyScalar(reducedMass));
 const finalMass=total*.95; // approximate gravitational-wave energy loss for an illustrative merger
 const finalSpin=Math.min(.998,angularMomentum.length()*C/(G*finalMass*finalMass));
 const wasSelected=selectedBlackHole===a||selectedBlackHole===b;
 emitGravitationalWave(position,finalMass,1.8,"merger");
 removeBlackHole(a);removeBlackHole(b);
 const merged=buildBlackHole(finalMass,position,finalSpin,velocity);
 if(angularMomentum.lengthSq()>0)merged.axis.copy(angularMomentum.clone().normalize());
 updateCosmicMode();
 if(wasSelected){selectedBlackHole=merged;selectedParticle=null;showSelectionEditor()}
 setStatus(tr("blackHolesMerged")+" · "+tr("finalMassLabel")+" "+finalMass.toExponential(3)+" kg · "+tr("spinLabel")+" "+finalSpin.toFixed(3));
 updateSpacetimeGrid();
}
function updateBlackHoleDynamics(dt,expansionRatio=1){
 if(blackHoles.length<1)return;
 // Pairwise Newtonian attraction with softened close-range force; the emitted
 // radiation is a visible pedagogical analogue of the quadrupole signal.
 for(let i=0;i<blackHoles.length;i++)for(let j=i+1;j<blackHoles.length;j++){
  const a=blackHoles[i],b=blackHoles[j],delta=b.position.clone().sub(a.position),r=Math.max(delta.length(),.015),n=delta.clone().normalize();
  const dvA=Math.min(C*.08, G*b.mass/(r*r)*dt);const dvB=Math.min(C*.08,G*a.mass/(r*r)*dt);
  a.velocity.addScaledVector(n,dvA);b.velocity.addScaledVector(n,-dvB);
  const damping=Math.max(0,1-Math.min(.015,dt*2e7));a.velocity.multiplyScalar(damping);b.velocity.multiplyScalar(damping);
 }
 for(const bh of blackHoles){
  const bhSpeed=bh.velocity.length();if(bhSpeed>=C)bh.velocity.setLength(C*(1-1e-12));
  const previous=bh.lastWaveVelocity||bh.velocity.clone();
  const deltaV=bh.velocity.clone().sub(previous),acceleration=deltaV.length()/Math.max(dt,1e-30);
  bh.waveClock=(bh.waveClock||0)+dt;
  if(acceleration>1e7&&bh.waveClock>=TIME_SCALE*.28){
   emitGravitationalWave(bh.position,bh.mass,Math.min(1.7,.65+Math.log10(1+acceleration)*.045),"accelerated-motion");
   bh.waveClock=0;
  }
  if(bh.lastWaveVelocity)bh.lastWaveVelocity.copy(bh.velocity);else bh.lastWaveVelocity=bh.velocity.clone();
  // Unbound black holes follow the expanding metric in both spatial views.
  if(expansionEnabled&&expansionRatio>1&&!cosmicModeActive)bh.position.multiplyScalar(expansionRatio);
  bh.position.addScaledVector(bh.velocity,dt);
  bh.historyClock=(bh.historyClock||0)+dt;
  if(bh.historyClock>=.10){bh.historyClock=0;bh.history.push({pos:bh.position.clone(),time:simTime});if(bh.history.length>12)bh.history.shift();}
  const renderPos=cosmicModeActive?bh.position.clone().multiplyScalar(cosmicScale):bh.position;
  bh.core.position.copy(renderPos);bh.horizon.position.copy(renderPos);if(bh.disk){bh.disk.position.copy(renderPos);bh.disk.rotation.y+=dt*(.08+bh.spin*.32);}
  bh.angularPhase+=dt*(.2+bh.spin*3);bh.core.rotation.y=bh.angularPhase*.15;
 }
 // Merge when the physical Kerr radii overlap.
 let merged=true,guard=0;
 while(merged&&guard++<10){merged=false;outer:for(let i=0;i<blackHoles.length;i++)for(let j=i+1;j<blackHoles.length;j++){
  const a=blackHoles[i],b=blackHoles[j],distance=a.position.distanceTo(b.position);
  if(distance<(a.rs+b.rs)*.72){mergeBlackHoles(a,b);merged=true;break outer;}
 }}
}
function applyBlackHoleGravity(dt){
 if(!blackHoles.length)return;
 for(const p of [...particles])for(const bh of blackHoles){
  const delta=bh.position.clone().sub(p.pos);const r=delta.length();
  const captureRadius=Math.max(bh.rs, bh.visualRadius*.72);
  if(r<captureRadius){removeParticle(p);break;}
  // Newtonian far-field plus a bounded Kerr-inspired frame-dragging term.
  const safeR=Math.max(r,captureRadius);const a=G*bh.mass/(safeR*safeR);
  const relativisticBoost=1+Math.min(30,bh.rs/(Math.max(safeR-bh.rs,.002))*.18);
  const dv=Math.min(C*.12,a*relativisticBoost*dt);
  if(Number.isFinite(dv))p.vel.add(delta.normalize().multiplyScalar(dv));
  if(bh.spin>0){const dragAxis=bh.axis.clone().cross(delta).normalize();p.vel.addScaledVector(dragAxis,Math.min(C*.002,bh.spin*G*bh.mass/(C*safeR*safeR)*dt));}
  const speed=p.vel.length();if(speed>=C)p.vel.setLength(C*(1-1e-12));
 }
}

// -----------------------------------------------------------------------------
// PARTICLE KINEMATICS AND RELATIVISTIC ENERGY
// -----------------------------------------------------------------------------
function randomDirection(){
 const z=randomUnit()*2-1,a=randomUnit()*Math.PI*2,r=Math.sqrt(1-z*z);
 return new THREE.Vector3(r*Math.cos(a),z,r*Math.sin(a));
}
function betaFor(type){
 if(type==="photon"||SPECIES[type]?.kind==="gauge-boson"&&SPECIES[type].mass===0)return 1;
 if(type.toLowerCase().includes("nu"))return .999999;
 if(type==="electron"||type==="positron")return .82+randomUnit()*.15;
 if(type==="proton"||type==="neutron")return .18+randomUnit()*.35;
 return .55+randomUnit()*.25;
}
function ensureSharedGlowTexture(){
 if(sharedGlowTexture)return sharedGlowTexture;
 const glowCanvas=document.createElement("canvas");
 glowCanvas.width=glowCanvas.height=64;
 const gctx=glowCanvas.getContext("2d");
 const gradient=gctx.createRadialGradient(32,32,1,32,32,31);
 gradient.addColorStop(0,"rgba(255,255,255,.9)");
 gradient.addColorStop(.16,"rgba(255,255,255,.42)");
 gradient.addColorStop(.42,"rgba(255,255,255,.12)");
 gradient.addColorStop(1,"rgba(255,255,255,0)");
 gctx.fillStyle=gradient;
 gctx.fillRect(0,0,64,64);
 sharedGlowTexture=new THREE.CanvasTexture(glowCanvas);
 return sharedGlowTexture;
}

function makeParticle(type,position){
 const spec=SPECIES[type];if(!spec||particles.length>=MAX_PARTICLES)return null;
 const direction=randomDirection();
 const beta=betaFor(type);
 const speed=spec.mass===0?C:C*beta;
 const velocity=direction.multiplyScalar(speed);
 const pos=position||randomDirection().multiplyScalar(BASE_ARENA*.28);
 const geometryKey=spec.radius.toPrecision(5);
 let geom=sharedParticleGeometries.get(geometryKey);
 if(!geom){geom=new THREE.SphereGeometry(spec.radius,8,6);sharedParticleGeometries.set(geometryKey,geom);}
 const quarkColors={red:0xff5050,green:0x55ff9a,blue:0x559bff};
 const isQuark=spec.kind==="quark";
 const colorCharge=isQuark?["red","green","blue"][Math.floor(randomUnit()*3)]:null;
 const mat=new THREE.MeshBasicMaterial({color:isQuark?quarkColors[colorCharge]:spec.color});
 const mesh=new THREE.Mesh(geom,mat);
 mesh.position.copy(pos);
 mesh.scale.setScalar(type==="photon"?1.0:.92);
 mesh.userData.particleId=crypto.randomUUID?crypto.randomUUID():String(Date.now()+randomUnit());
 particleGroup.add(mesh);
 // Add a soft additive halo so even small particles remain clearly visible.
 const glowTexture=ensureSharedGlowTexture();
 const glowColor=isQuark?quarkColors[colorCharge]:spec.color;
 let glowMat=sharedGlowMaterials.get(glowColor);
 if(!glowMat){glowMat=new THREE.SpriteMaterial({map:glowTexture,color:glowColor,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.82});sharedGlowMaterials.set(glowColor,glowMat);}
 const glow=new THREE.Sprite(glowMat);glow.scale.set(type==="photon"?.14:.112,type==="photon"?.14:.112,1);glow.material=glowMat;mesh.add(glow);
 let trail=null;
 if(type==="photon"&&particles.length<90){
   const points=[pos.clone().add(new THREE.Vector3(-.2,0,0)),pos.clone()];
   const tg=new THREE.BufferGeometry().setFromPoints(points);
   trail=new THREE.Line(tg,new THREE.LineBasicMaterial({color:spec.color,transparent:true,opacity:.9}));
   particleGroup.add(trail);
 }
 const p={id:mesh.userData.particleId,type,spec,mesh,glow,glowTexture,trail,pos:pos.clone(),vel:velocity,mass:spec.mass,charge:spec.charge,force:new THREE.Vector3(),age:0,energyJ:type==="photon"?2.0*EV:0,colorCharge,visualRadius:spec.radius,unstableRemaining:null,history:[],historyClock:0,createdAt:simTime};
 particles.push(p);selectedParticle=p;selectedBlackHole=null;selectedCosmicObject=null;focusSelectedObject();updateSelectedReadout();updateParticleCount();refreshObjectList();
 return p;
}
function addSelectedParticle(){
 const type=document.getElementById("particleType").value;beginPlacement("particle",type);
}
function removeParticle(p){
 particleGroup.remove(p.mesh);p.mesh.material.dispose();
 if(p.trail){particleGroup.remove(p.trail);p.trail.geometry.dispose();p.trail.material.dispose()}
 particles=particles.filter(x=>x!==p);
 if(selectedParticle===p)selectedParticle=null;
 refreshObjectList();
 if(!selectedParticle&&!selectedBlackHole&&document.getElementById("selectionPanel"))showSelectionEditor();
}
function updateParticleCount(){document.getElementById("particleCount").textContent=particles.length}
function relativisticEnergy(p){
 if(p.mass===0)return p.type==="photon"?Math.max(0,p.energyJ||1e-18):Math.max(0,p.energyJ||1e-19);
 const v=Math.min(p.vel.length(),C*(1-1e-12));
 const beta2=(v*v)/(C*C);
 const gamma=1/Math.sqrt(1-beta2);
 return gamma*p.mass*C*C;
}
function formatEnergy(j){
 if(!Number.isFinite(j)||j<=0)return "—";
 const ev=j/EV;
 if(ev>=1e9)return (ev/1e9).toPrecision(4)+" GeV";
 if(ev>=1e6)return (ev/1e6).toPrecision(4)+" MeV";
 if(ev>=1e3)return (ev/1e3).toPrecision(4)+" keV";
 if(ev>=1)return ev.toPrecision(4)+" eV";
 return j.toExponential(3)+" J";
}
function updateSelectedReadout(){
 const p=selectedParticle;
 if(selectedCosmicObject){
  document.getElementById("selectedSpeed").textContent=(selectedCosmicObject.velocity.length()).toExponential(2);
  document.getElementById("selectedEnergy").textContent=formatEnergy(selectedCosmicObject.mass*C*C);
  document.getElementById("selectedForce").textContent="—";
  document.getElementById("arenaSize").textContent="R " + selectedCosmicObject.radius.toExponential(2)+" m";return;
 }
 if(selectedBlackHole){
  document.getElementById("selectedSpeed").textContent="—";
  document.getElementById("selectedEnergy").textContent=formatEnergy(selectedBlackHole.mass*C*C);
  document.getElementById("selectedForce").textContent="—";
  document.getElementById("arenaSize").textContent="rₛ "+selectedBlackHole.rs.toExponential(3)+" m";
  return;
 }
 if(!p){["selectedSpeed","selectedEnergy","selectedForce"].forEach(id=>document.getElementById(id).textContent="—");document.getElementById("arenaSize").textContent=(BASE_ARENA*scaleFactor).toFixed(3)+" m";return}
 const speed=p.vel.length();
 document.getElementById("selectedSpeed").textContent=(speed/C*100).toFixed(6)+"% c";
 document.getElementById("selectedEnergy").textContent=formatEnergy(relativisticEnergy(p));
 document.getElementById("selectedForce").textContent=p.force.length().toExponential(2)+" N";
}
function setStatus(s){document.getElementById("status").textContent=s}

// -----------------------------------------------------------------------------
// SIMPLIFIED INTERACTIONS
// Coulomb force is computed in SI, then converted to a bounded visual impulse.
// Gravity between elementary particles is negligible at this scale and is not
// numerically applied. Strong/weak interactions are described, not solved.
// -----------------------------------------------------------------------------
function calculateForces(){
 // Spatial hash: local Coulomb neighbourhood only; avoids the all-pairs scan.
 const cutoff=.85,cellSize=cutoff,buckets=new Map(),cells=new Array(particles.length);
 let total=0;
 for(let i=0;i<particles.length;i++){
  const p=particles[i];p.force.set(0,0,0);if(!p.charge)continue;
  const cx=Math.floor(p.pos.x/cellSize),cy=Math.floor(p.pos.y/cellSize),cz=Math.floor(p.pos.z/cellSize);
  cells[i]=[cx,cy,cz];const key=cx+','+cy+','+cz;
  let bucket=buckets.get(key);if(!bucket)buckets.set(key,bucket=[]);bucket.push(i);
 }
 const cutoff2=cutoff*cutoff,minR2=.025*.025;
 for(let i=0;i<particles.length;i++){
  const a=particles[i],cell=cells[i];if(!cell)continue;
  for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++)for(let oz=-1;oz<=1;oz++){
   const bucket=buckets.get((cell[0]+ox)+','+(cell[1]+oy)+','+(cell[2]+oz));if(!bucket)continue;
   for(let n=0;n<bucket.length;n++){
    const j=bucket[n];if(j<=i)continue;const b=particles[j];if(!b.charge)continue;
    const dx=a.pos.x-b.pos.x,dy=a.pos.y-b.pos.y,dz=a.pos.z-b.pos.z;
    const d2=dx*dx+dy*dy+dz*dz;if(d2>cutoff2)continue;
    const r2=Math.max(d2,minR2),r=Math.sqrt(r2),scale=(K_E*a.charge*b.charge/r2)/r;
    const fx=dx*scale,fy=dy*scale,fz=dz*scale;
    a.force.x+=fx;a.force.y+=fy;a.force.z+=fz;
    b.force.x-=fx;b.force.y-=fy;b.force.z-=fz;
   }
  }
 }
 for(let i=0;i<particles.length;i++){
  const p=particles[i],f=p.force.length();total+=f;
  if(p.mass>0&&p.charge!==0&&f>0){
   const accel=f/p.mass;
   if(Number.isFinite(accel)&&accel>0){
    const impulse=Math.min(C*.00002,Math.log1p(accel)*.000015);
    p.vel.addScaledVector(p.force,impulse/f);
    const v=p.vel.length();if(v>=C)p.vel.setLength(C*(1-1e-12));
   }
  }
 }
 forceMagnitude=total;
}
function resolveParticleEncounters(){
 // Spatial hash: only neighbouring cells are tested, avoiding O(N²) scans.
 const cellSize=.06,buckets=new Map(),particleIndex=new Map();
 for(let i=0;i<particles.length;i++){
  const p=particles[i];particleIndex.set(p,i);
  const key=[Math.floor(p.pos.x/cellSize),Math.floor(p.pos.y/cellSize),Math.floor(p.pos.z/cellSize)].join(',');
  let bucket=buckets.get(key);if(!bucket)buckets.set(key,bucket=[]);bucket.push(p);
 }
 for(const [key,list] of buckets){
  const [cx,cy,cz]=key.split(',').map(Number);
  for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++)for(let oz=-1;oz<=1;oz++){
   const other=buckets.get([cx+ox,cy+oy,cz+oz].join(','));if(!other)continue;
   for(const a of list)for(const b of other){
    if(a===b||particleIndex.get(b)<=particleIndex.get(a))continue;
    const dx=b.pos.x-a.pos.x,dy=b.pos.y-a.pos.y,dz=b.pos.z-a.pos.z;
    const d2=dx*dx+dy*dy+dz*dz, distance=Math.sqrt(d2);
    if(distance<1e-9)continue;
    const minDistance=(a.visualRadius+b.visualRadius)*1.12;
    const isStrong=(a.spec.kind==="quark"||a.type.startsWith("gluon")||a.spec.kind==="composite")&&
                   (b.spec.kind==="quark"||b.type.startsWith("gluon")||b.spec.kind==="composite");
    const range=minDistance*2.8;
    if(isStrong&&distance<range){
     // Bounded short-range colour attraction; visual teaching approximation only.
     const falloff=1-distance/range, impulse=C*0.00000035*falloff;
     const nx=dx/distance,ny=dy/distance,nz=dz/distance;
     a.vel.x+=nx*impulse;a.vel.y+=ny*impulse;a.vel.z+=nz*impulse;
     b.vel.x-=nx*impulse;b.vel.y-=ny*impulse;b.vel.z-=nz*impulse;
     for(const q of [a,b])if(q.vel.length()>=C)q.vel.setLength(q.mass===0?C:C*(1-1e-12));
    }
    if(distance>=minDistance)continue;
    const nx=dx/distance,ny=dy/distance,nz=dz/distance,overlap=minDistance-distance;
    // Contact response prevents visual overlap; effective inertia is illustrative.
    const ma=a.mass>0?a.mass:1e-30,mb=b.mass>0?b.mass:1e-30,total=ma+mb;
    a.pos.x-=nx*overlap*(mb/total);a.pos.y-=ny*overlap*(mb/total);a.pos.z-=nz*overlap*(mb/total);
    b.pos.x+=nx*overlap*(ma/total);b.pos.y+=ny*overlap*(ma/total);b.pos.z+=nz*overlap*(ma/total);
    const rvx=b.vel.x-a.vel.x,rvy=b.vel.y-a.vel.y,rvz=b.vel.z-a.vel.z;
    const closing=rvx*nx+rvy*ny+rvz*nz;
    if(closing<0){
     const impulse=-(1.25*closing)/(1/ma+1/mb);
     a.vel.x-=nx*impulse/ma;a.vel.y-=ny*impulse/ma;a.vel.z-=nz*impulse/ma;
     b.vel.x+=nx*impulse/mb;b.vel.y+=ny*impulse/mb;b.vel.z+=nz*impulse/mb;
     for(const p of [a,b])if(p.mass>0&&p.vel.length()>=C)p.vel.setLength(C*(1-1e-12));
    }
   }
  }
 }
}

function updatePhysics(realDt){
 const dt=realDt*TIME_SCALE*timeRate;
 simTime+=dt;
 const oldScaleFactor=scaleFactor;
 if(expansionEnabled){
   // Compressed teaching timeline with qualitatively distinct eras:
   // inflation -> radiation domination -> matter domination -> dark energy.
   // The clock is accelerated and is NOT calibrated to seconds after the Big Bang.
   const t=Math.max(0,simTime/TIME_SCALE);
   let a;
   if(t<0.5){cosmicEpoch="inflation";a=Math.exp(2.4*t);}
   else if(t<8){cosmicEpoch="radiation";a=Math.exp(1.2)*Math.sqrt((t+.5)/1.0);}
   else if(t<80){cosmicEpoch="matter";const a8=Math.exp(1.2)*Math.sqrt(8.5);a=a8*Math.pow((t+.5)/8.5,2/3);}
   else{cosmicEpoch="darkEnergy";const a8=Math.exp(1.2)*Math.sqrt(8.5);const a80=a8*Math.pow(80.5/8.5,2/3);a=a80*Math.exp(.004*(t-80));}
   scaleFactor=Math.min(1e6,Math.max(1,a));
 }else{cosmicEpoch="expansionPaused";}
 const expansionRatio=oldScaleFactor>0?scaleFactor/oldScaleFactor:1;
 const hubbleRate=expansionEnabled&&dt>0?Math.log(Math.max(1,expansionRatio))/dt:0;
 hubbleFlowC=Math.max(0,hubbleRate*BASE_ARENA*1.35/C);
 const hubbleEl=document.getElementById("hubbleFlowValue");if(hubbleEl)hubbleEl.textContent=hubbleFlowC.toFixed(2)+" c";
 calculateForces();
 updateBlackHoleDynamics(dt,expansionRatio);
 applyBlackHoleGravity(dt);
 const half=BASE_ARENA*scaleFactor/2;
 for(const p of [...particles]){
   const localRate=gravitationalTimeRateAt(p.pos,false);
   const properDt=dt*localRate;
   p.localTimeRate=localRate;
   p.age+=properDt;
   // Massive particles are always strictly subluminal. Photons travel at c.
   const v=p.vel.length();
   if(p.mass===0)p.vel.setLength(C);
   else if(v>=C)p.vel.setLength(C*(1-1e-12));
   // Cosmological Hubble flow stretches large-scale separations. This is a
   // pedagogical FRW-like approximation; local bound systems are not expanded.
   if(expansionEnabled&&expansionRatio>1)p.pos.multiplyScalar(expansionRatio);
   // Peculiar motion is then integrated in physical coordinates.
   p.pos.add(p.vel.clone().multiplyScalar(properDt));
   // Reflect at expanding comoving arena boundary. This is a visual boundary,
   // not a claim that the universe has a physical wall.
   // No reflecting walls: the cubic boundary is only a visibility guide.
   p.mesh.position.copy(p.pos);
   p.historyClock+=realDt*localRate;
   if(p.historyClock>=.10){
    p.historyClock=0;p.history.push({pos:p.pos.clone(),time:simTime});
    if(p.history.length>12)p.history.shift();
   }
   if(p.unstableRemaining!==null){p.unstableRemaining-=realDt*timeRate*localRate;if(p.unstableRemaining<=0){removeParticle(p);continue;}}
   // Keep apparent particle size above a readable minimum while perspective
   // makes distant objects look smaller.
   const visualRadius=Math.max(MIN_VISUAL_RADIUS*.72,p.visualRadius/Math.pow(scaleFactor,.18));
   p.mesh.scale.setScalar(visualRadius/p.spec.radius);
   if(p.trail){
     const back=p.pos.clone().sub(p.vel.clone().normalize().multiplyScalar(p.type==="photon"?.24:.12));
     p.trail.geometry.setFromPoints([back,p.pos]);
   }
 }
 resolveParticleEncounters();
 updateMediatorExchanges(realDt);
 for(const p of particles)p.mesh.position.copy(p.pos);
 // Remove very old particles only if the hard cap is reached, keeping memory bounded.
 while(particles.length>MAX_PARTICLES)removeParticle(particles[0]);
 document.getElementById("simTime").textContent=simTime.toExponential(3)+" s";
 document.getElementById("scaleFactor").textContent=scaleFactor.toFixed(3)+"×";
 document.getElementById("hudScale").textContent=scaleFactor.toFixed(3)+"×";
 document.getElementById("arenaSize").textContent=(BASE_ARENA*scaleFactor).toFixed(3)+" m";
 updateSelectedReadout();
}

// -----------------------------------------------------------------------------
// OBJECT SELECTION AND EDITING
// -----------------------------------------------------------------------------
function refreshObjectList(){
 const select=document.getElementById("objectList");if(!select)return;
 const current=selectedParticle?'p:'+selectedParticle.id:selectedBlackHole?'b:'+selectedBlackHole.id:selectedCosmicObject?'c:'+selectedCosmicObject.id:select.value;
 const entries=[];
 for(const p of particles)entries.push({value:'p:'+p.id,label:tr('objectParticle')+' · '+particleName(p.type)+' · '+p.id.slice(0,7)});
 for(const bh of blackHoles)entries.push({value:'b:'+bh.id,label:tr('objectBlackHole')+' · '+bh.mass.toExponential(2)+' kg · '+bh.id.slice(0,7)});
 for(const o of cosmicObjects){const dKm=(o.radius*2/1000).toLocaleString(lang==='fr'?'fr-FR':'en-US',{maximumFractionDigits:0});const satelliteOrbit=SATELLITE_ORBITS[o.key];const orbit=satelliteOrbit?' · '+(satelliteOrbit.radius/1000).toLocaleString(lang==='fr'?'fr-FR':'en-US',{maximumFractionDigits:0})+' km / '+localizeCelestialName(satelliteOrbit.parent,CELESTIAL_CATALOG[satelliteOrbit.parent]?.name||satelliteOrbit.parent):o.orbitAU?' · '+o.orbitAU+(lang==='fr'?' UA':' AU'):'';entries.push({value:'c:'+o.id,label:tr('objectCelestial')+' · '+localizeCelestialName(o.key,o.name)+' · Ø '+dKm+' km'+orbit});}
 const signature=entries.map(e=>e.value+':'+e.label).join('|');
 if(select.dataset.signature!==signature){
  select.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent=tr("objectListEmpty");select.appendChild(empty);
  for(const entry of entries){const option=document.createElement('option');option.value=entry.value;option.textContent=entry.label;select.appendChild(option);}
  select.dataset.signature=signature;
 }
 select.value=entries.some(e=>e.value===current)?current:'';
}
function selectObjectFromList(value){
 selectedParticle=null;selectedBlackHole=null;selectedCosmicObject=null;
 if(value){
  const kind=value.slice(0,2),id=value.slice(2);
  if(kind==='p:')selectedParticle=particles.find(x=>x.id===id)||null;
  else if(kind==='b:')selectedBlackHole=blackHoles.find(x=>x.id===id)||null;
  else if(kind==='c:')selectedCosmicObject=cosmicObjects.find(x=>x.id===id)||null;
 }
 showSelectionEditor();updateSelectedReadout();focusSelectedObject();
 if(selectedCosmicObject)setStatus(tr("objectSelected")+' · '+localizeCelestialName(selectedCosmicObject.key,selectedCosmicObject.name));
 else if(selectedBlackHole)setStatus(tr("blackHoleSelectedStatus")+' · '+selectedBlackHole.mass.toExponential(3)+' kg');
 else if(selectedParticle)setStatus(tr("particleSelectedStatus")+' · '+particleName(selectedParticle.type));
 refreshObjectList();
}

function showSelectionEditor(){
 const panel=document.getElementById("selectionPanel");
 if(!selectedParticle&&!selectedBlackHole&&!selectedCosmicObject){panel.classList.remove("visible");return;}
 panel.classList.add("visible");
 const isBH=!!selectedBlackHole,isCosmic=!!selectedCosmicObject,p=selectedParticle;
 document.getElementById("editType").disabled=isBH||isCosmic;
 document.getElementById("editMass").disabled=isCosmic;
 document.getElementById("editCharge").disabled=isBH||isCosmic;
 document.getElementById("editRadius").disabled=isBH||isCosmic;
 document.getElementById("applyEditButton").disabled=isCosmic;
 document.getElementById("editSpin").disabled=!isBH;document.getElementById("spinField").style.display=isBH?"flex":"none";
 document.getElementById("editType").value=p?p.type:"photon";
 document.getElementById("editMass").value=isBH?selectedBlackHole.mass:isCosmic?selectedCosmicObject.mass:p.mass;
 document.getElementById("editCharge").value=p?p.charge/E_CHARGE:0;
 document.getElementById("editRadius").value=p?p.visualRadius:isBH?selectedBlackHole.visualRadius:selectedCosmicObject.displayRadius;
 document.getElementById("editSpin").value=isBH?selectedBlackHole.spin:0;
 document.getElementById("selectionTitle").textContent=isBH?tr("blackHoleSelected"):isCosmic?tr("celestialSelected"):tr("particleSelected");
 const selectedSatelliteOrbit=isCosmic?SATELLITE_ORBITS[selectedCosmicObject.key]:null;
 const locale=lang==="fr"?"fr-FR":"en-US";
 const orbit=selectedSatelliteOrbit?(selectedSatelliteOrbit.radius/1000).toLocaleString(locale,{maximumFractionDigits:2})+" km "+tr("around")+" "+localizeCelestialName(selectedSatelliteOrbit.parent,CELESTIAL_CATALOG[selectedSatelliteOrbit.parent]?.name||selectedSatelliteOrbit.parent):selectedCosmicObject?.orbitAU?selectedCosmicObject.orbitAU+(lang==="fr"?" UA":" AU"):tr("notDefined");
 document.getElementById("selectionHint").textContent=isBH?tr("blackHoleEditHint"):isCosmic?
  tr("physicalMass")+": "+selectedCosmicObject.mass.toExponential(3)+" kg · "+tr("radiusLabel")+": "+selectedCosmicObject.radius.toLocaleString(locale)+" m · "+tr("diameterLabel")+": "+(selectedCosmicObject.radius*2/1000).toLocaleString(locale,{maximumFractionDigits:2})+" km · "+tr("orbitalDistanceLabel")+": "+orbit+". "+tr("minimumSizeNote"):
  tr("selectionHint");
 updateSelectedReadout();
}
function clearSelection(){selectedParticle=null;selectedBlackHole=null;selectedCosmicObject=null;showSelectionEditor();updateSelectedReadout();refreshObjectList()}
function deleteSelectedObject(){
 if(selectedParticle)removeParticle(selectedParticle);
 else if(selectedBlackHole)removeBlackHole(selectedBlackHole);
 else if(selectedCosmicObject){const body=selectedCosmicObject;disposeCelestialBody(body);cosmicObjects=cosmicObjects.filter(x=>x!==body);rebuildCelestialSceneLayout();updateCosmicMode();refreshObjectList();}
 clearSelection();updateParticleCount();setStatus(tr("deleted"));
}
function applySelectedChanges(){
 const mass=Number(document.getElementById("editMass").value);
 if(selectedBlackHole){
  if(!Number.isFinite(mass)||mass<=0){setStatus(tr("massPositive"));return;}
  const spin=Number(document.getElementById("editSpin").value);if(!Number.isFinite(spin)){setStatus(tr("spinRange"));return;}
  updateBlackHoleMass(selectedBlackHole,mass);updateBlackHoleSpin(selectedBlackHole,spin);updateSpacetimeGrid();showSelectionEditor();setStatus(tr("blackHoleUpdated")+" · rₛ = "+selectedBlackHole.rs.toExponential(3)+" m");return;
 }
 const p=selectedParticle;if(!p)return;
 const charge=Number(document.getElementById("editCharge").value)*E_CHARGE;
 const radius=Number(document.getElementById("editRadius").value);
 const target=document.getElementById("editType").value;
 if(!Number.isFinite(mass)||mass<0||!Number.isFinite(charge)||!Number.isFinite(radius)||radius<=0){setStatus(tr("invalidParticleProperties"));return;}
 const targetSpec=SPECIES[target];
 const massMatch=(targetSpec.mass===0&&mass===0)||(targetSpec.mass>0&&Math.abs(mass-targetSpec.mass)<=targetSpec.mass*1e-6);
 const chargeMatch=Math.abs(charge-targetSpec.charge)<=E_CHARGE*1e-6;
 p.mass=mass;p.charge=charge;p.visualRadius=Math.max(.001,Math.min(.5,radius));
 if(massMatch&&chargeMatch){
  p.type=target;p.spec=targetSpec;p.mass=targetSpec.mass;p.charge=targetSpec.charge;p.unstableRemaining=null;
  p.colorCharge=targetSpec.kind==="quark"?["red","green","blue"][Math.floor(randomUnit()*3)]:null;
  if(targetSpec.mass===0)p.vel.setLength(C);else if(p.vel.length()>=C)p.vel.setLength(C*(1-1e-12));
  let targetGeometry=sharedParticleGeometries.get(targetSpec.radius.toPrecision(5));
  if(!targetGeometry){targetGeometry=new THREE.SphereGeometry(targetSpec.radius,8,6);sharedParticleGeometries.set(targetSpec.radius.toPrecision(5),targetGeometry);}
  p.mesh.geometry=targetGeometry;
  p.glow.material=p.glow.material.clone();
  const qcolors={red:0xff5050,green:0x55ff9a,blue:0x559bff};
  p.mesh.material.color.setHex(p.colorCharge?qcolors[p.colorCharge]:targetSpec.color);
  p.glow.material.color.setHex(p.colorCharge?qcolors[p.colorCharge]:targetSpec.color);
  setStatus(tr("converted")+" · "+particleName(target));
 }else{
  p.unstableRemaining=2.0;
  p.mesh.material.color.setHex(0xff3030);p.glow.material.color.setHex(0xff3030);
  setStatus(tr("unstable")+" · "+tr("particleDestruction"));
 }
 p.mesh.scale.setScalar(p.visualRadius/p.spec.radius);
 updateSelectedReadout();showSelectionEditor();
}

function isStellarBody(body){
 const category=(body.category||"").toLowerCase();
 return category.includes("étoile")||category.includes("naine blanche")||
  category.includes("supergéante")||category.includes("quasar")||
  category.includes("stellar");
}

function attachCelestialVisualEffects(mesh,color,isStar){
 const texture=ensureSharedGlowTexture();
 let glow=null,heatGlow=null,corona=null;
 if(isStar){
  glow=new THREE.Sprite(new THREE.SpriteMaterial({
   map:texture,color,transparent:true,blending:THREE.AdditiveBlending,
   depthWrite:false,opacity:.88
  }));
  glow.scale.set(5.2,5.2,1);
  mesh.add(glow);

  corona=new THREE.Sprite(new THREE.SpriteMaterial({
   map:texture,color:0xffb45c,transparent:true,
   blending:THREE.AdditiveBlending,depthWrite:false,opacity:.42
  }));
  corona.scale.set(7.4,7.4,1);
  mesh.add(corona);
 }else{
  heatGlow=new THREE.Sprite(new THREE.SpriteMaterial({
   map:texture,color:0xff3b16,transparent:true,
   blending:THREE.AdditiveBlending,depthWrite:false,opacity:0
  }));
  heatGlow.scale.set(3.6,3.6,1);
  mesh.add(heatGlow);
 }
 return {glow,corona,heatGlow};
}

function isRockyBody(body){
 const category=(body.category||"").toLowerCase();
 return category.includes("planète")||category.includes("géante")||category.includes("astéroïde")||
  category.includes("météoroïde")||category.includes("satellite")||
  category.includes("comète")||category.includes("transneptunien");
}

function createEarthSurfaceTexture(){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const ctx=canvas.getContext('2d');
 const ocean=ctx.createLinearGradient(0,0,0,1024);
 ocean.addColorStop(0,'#173b68');ocean.addColorStop(.28,'#17628b');ocean.addColorStop(.52,'#0b4777');ocean.addColorStop(.78,'#155d83');ocean.addColorStop(1,'#102f59');
 ctx.fillStyle=ocean;ctx.fillRect(0,0,2048,1024);
 // Subtle oceanic variation and darker basins.
 for(let i=0;i<4200;i++){
  const x=(i*7919%2048),y=(i*3571%1024),r=3+(i%17)*2;
  ctx.fillStyle=i%3?'rgba(75,151,177,.055)':'rgba(2,20,48,.09)';
  ctx.beginPath();ctx.ellipse(x,y,r*1.8,r,((i%11)-5)*.08,0,Math.PI*2);ctx.fill();
 }
 const continents=[
  {c:'#4f7d42',p:[[.055,.16],[.09,.10],[.15,.09],[.19,.15],[.205,.23],[.19,.30],[.17,.35],[.16,.43],[.14,.49],[.12,.46],[.105,.38],[.08,.32],[.06,.24]]},
  {c:'#527d43',p:[[.16,.46],[.19,.43],[.22,.48],[.225,.57],[.21,.68],[.19,.79],[.17,.88],[.15,.81],[.145,.69],[.15,.58]]},
  {c:'#66834a',p:[[.34,.16],[.39,.12],[.45,.14],[.49,.12],[.55,.16],[.61,.15],[.67,.20],[.72,.24],[.75,.31],[.71,.37],[.66,.35],[.62,.41],[.58,.40],[.55,.47],[.51,.45],[.49,.39],[.45,.37],[.42,.31],[.38,.29],[.35,.24]]},
  {c:'#657e43',p:[[.46,.40],[.49,.42],[.51,.50],[.50,.59],[.48,.69],[.45,.78],[.42,.75],[.40,.64],[.41,.54],[.43,.46]]},
  {c:'#9a985b',p:[[.52,.40],[.56,.39],[.59,.43],[.58,.49],[.55,.52],[.52,.48]]},
  {c:'#6d8749',p:[[.72,.54],[.76,.50],[.81,.53],[.84,.59],[.82,.67],[.78,.71],[.74,.67],[.71,.60]]},
  {c:'#87945a',p:[[.30,.09],[.33,.06],[.36,.08],[.355,.15],[.33,.18],[.31,.14]]},
  {c:'#9c985c',p:[[.59,.47],[.62,.49],[.63,.55],[.61,.59],[.58,.55]]}
 ];
 function path(poly){ctx.beginPath();poly.forEach(([x,y],i)=>{const X=x*2048,Y=y*1024;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)});ctx.closePath()}
 for(const land of continents){
  path(land.p);const g=ctx.createLinearGradient(0,90,0,900);g.addColorStop(0,'#8a9657');g.addColorStop(.28,land.c);g.addColorStop(.68,'#496d3e');g.addColorStop(1,'#8a8755');ctx.fillStyle=g;ctx.fill();
  ctx.strokeStyle='rgba(190,178,119,.45)';ctx.lineWidth=3;ctx.stroke();
 }
 // Desert belts: Sahara, Arabian peninsula, central Asia and Australia.
 const deserts=[[[.405,.29],[.46,.28],[.49,.34],[.46,.39],[.42,.37]],[[.51,.34],[.55,.35],[.57,.39],[.54,.42],[.51,.39]],[[.59,.27],[.65,.29],[.67,.34],[.63,.37],[.59,.34]],[[.75,.57],[.80,.57],[.81,.63],[.78,.66],[.75,.63]]];
 for(const poly of deserts){path(poly);ctx.fillStyle='#c2a66a';ctx.globalAlpha=.88;ctx.fill();ctx.globalAlpha=1;}
 // Mountain chains with brown foothills and grey rocky summits.
 const ranges=[[[.43,.25],[.47,.27],[.50,.30],[.48,.32],[.45,.30]],[[.18,.52],[.20,.55],[.205,.61],[.19,.59]],[[.56,.24],[.60,.25],[.63,.28],[.60,.30]],[[.48,.44],[.50,.46],[.51,.50],[.49,.49]]];
 for(const poly of ranges){path(poly);ctx.fillStyle='#80634b';ctx.fill();ctx.lineWidth=7;ctx.strokeStyle='#8c8d89';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#c4c5bd';ctx.stroke();}
 // Polar ice caps and Greenland.
 ctx.fillStyle='#d9e8e9';ctx.beginPath();ctx.ellipse(1024,24,950,42,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(1024,1000,900,35,0,0,Math.PI*2);ctx.fill();
 path([[.275,.12],[.29,.08],[.315,.09],[.325,.15],[.31,.22],[.29,.20]]);ctx.fillStyle='#d2dedb';ctx.fill();
 // Fine forest and terrain mottling clipped to land masses.
 for(const land of continents){ctx.save();path(land.p);ctx.clip();for(let i=0;i<1800;i++){const x=randomUnit()*2048,y=randomUnit()*1024,r=1+randomUnit()*5;ctx.fillStyle=i%4?'rgba(25,65,35,.12)':'rgba(214,190,115,.12)';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}ctx.restore();}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}

function createEarthCloudTexture(){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
 // Procedural cloud bands made of overlapping soft-edged cells, with
 // transparent gaps so the oceans and continents remain visible below.
 for(let band=0;band<7;band++){
  const baseY=90+band*132;
  for(let i=0;i<150;i++){
   const x=(i*137.5+band*83)%2048;
   const y=baseY+Math.sin(i*.31+band)*48+(randomUnit()-.5)*42;
   const rx=12+randomUnit()*34,ry=4+randomUnit()*13;
   const g=ctx.createRadialGradient(x,y,1,x,y,rx);
   g.addColorStop(0,'rgba(255,255,255,'+(.34+randomUnit()*.30)+')');
   g.addColorStop(.55,'rgba(238,246,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,rx,ry,randomUnit()*.35,0,Math.PI*2);ctx.fill();
  }
 }
 // Broad storm systems and spiral-like cloud formations.
 for(let s=0;s<18;s++){
  const cx=(s*317+160)%2048,cy=100+(s*173)%820;
  for(let j=0;j<28;j++){
   const a=j*.48,r=5+j*1.35,x=cx+Math.cos(a)*r*1.7,y=cy+Math.sin(a)*r*.58;
   const g=ctx.createRadialGradient(x,y,0,x,y,13);
   g.addColorStop(0,'rgba(255,255,255,.42)');g.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.fill();
  }
 }
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}

function addCelestialObject(position=null,options={}){
 if(!position){beginPlacement("celestial",document.getElementById("celestialType").value);return;}
 const key=document.getElementById("celestialType").value;
 const item=CELESTIAL_CATALOG[key];
 if(!item||cosmicObjects.length>=MAX_CELESTIAL_OBJECTS)return;

 const extended=item.category.includes("Nébuleuse")||
  item.category.includes("Galaxie")||item.category.includes("Superamas");
 const isStar=isStellarBody(item);
 const geometry=new THREE.SphereGeometry(1,key==="earth"?72:36,key==="earth"?48:24);
 const displayColor=new THREE.Color(item.color);
 const displayHSL={h:0,s:0,l:0};
 displayColor.getHSL(displayHSL);
 displayColor.setHSL(displayHSL.h,Math.min(displayHSL.s,.48),Math.max(.28,Math.min(.76,displayHSL.l*.96)));
 const displayHex=displayColor.getHex();
 let material;
 if(key==="earth"){
  material=new THREE.MeshBasicMaterial({map:createEarthSurfaceTexture(),color:0xffffff});
 }else{
  material=new THREE.MeshBasicMaterial({
   color:displayHex,transparent:extended,opacity:extended?0:1,
   wireframe:false,depthWrite:!extended
  });
 }
 const mesh=new THREE.Mesh(geometry,material);
 let earthCloudLayer=null;
 if(key==="earth"){
  earthCloudLayer=new THREE.Mesh(new THREE.SphereGeometry(1.012,72,48),new THREE.MeshBasicMaterial({map:createEarthCloudTexture(),transparent:true,opacity:.78,depthWrite:false,side:THREE.FrontSide}));
  earthCloudLayer.renderOrder=2;mesh.add(earthCloudLayer);
 }
 mesh.userData.visualType=item.category.includes("Galaxie")?"galaxy":item.category.includes("Nébuleuse")?"nebula":item.category.includes("Superamas")?"cluster":isStar?"star":"planet";
 mesh.userData.visualPhase=randomUnit()*Math.PI*2;
 cosmicGroup.add(mesh);
 // Ordinary stars, planets, asteroids and galaxies have no event-horizon shell.
 const horizon=null;

 if(item.category.includes("Galaxie")||item.category.includes("Superamas")||item.category.includes("Nébuleuse")){
  const isGalaxy=item.category.includes("Galaxie"),isNebula=item.category.includes("Nébuleuse");
  const pts=[],pointColors=[],count=isNebula?620:isGalaxy?900:560;
  const baseTint=new THREE.Color(item.color);
  const palette=isGalaxy?[0xffd5a0,0xffa9bd,0x9caeff,0xd7d8ff]:isNebula?[0xff91d5,0x9b8cff,0x77cfff,0xffc1a0]:[0x91baff,0xd0b7ff,0xffd5b0];
  for(let i=0;i<count;i++){
   let x,y,z,rad=0;
   if(isGalaxy){
    const arm=i%4;rad=randomUnit()<.24?Math.pow(randomUnit(),2)*.42:Math.sqrt(randomUnit())*.98;
    const angle=arm*Math.PI/2+rad*8.5+(randomUnit()-.5)*(.12+.18*rad);
    x=Math.cos(angle)*rad;y=(randomUnit()-.5)*(.025+.12*rad);z=Math.sin(angle)*rad;
   }else{
    x=(randomUnit()*2-1);y=(randomUnit()*2-1);z=(randomUnit()*2-1);
    if(x*x+y*y+z*z>1){i--;continue;}
    rad=Math.sqrt(x*x+y*y+z*z);
   }
   pts.push(x,y,z);
   const tint=new THREE.Color(palette[Math.floor(randomUnit()*palette.length)]);
   const blend=isGalaxy?.20+.48*(1-rad):isNebula?.30+.42*(1-rad):.24;
   const mixed=baseTint.clone().lerp(tint,blend);
   pointColors.push(mixed.r,mixed.g,mixed.b);
  }
  const pg=new THREE.BufferGeometry();
  pg.setAttribute("position",new THREE.Float32BufferAttribute(pts,3));
  pg.setAttribute("color",new THREE.Float32BufferAttribute(pointColors,3));
  const pm=new THREE.PointsMaterial({
   color:0xffffff,vertexColors:true,size:isGalaxy?.013:isNebula?.021:.017,
   transparent:true,opacity:isNebula?.30:.9,
   depthWrite:false,blending:THREE.AdditiveBlending
  });
  mesh.add(new THREE.Points(pg,pm));
 }

 if(["jupiter","saturn","uranus","neptune"].includes(key)){
  const ringSets={
   jupiter:[{a:1.24,b:1.48,c:0x8c8170,o:.20},{a:1.49,b:1.82,c:0xa99b86,o:.12}],
   saturn:[{a:1.23,b:1.34,c:0x9b896d,o:.46},{a:1.35,b:1.52,c:0xd9c7a2,o:.76},{a:1.54,b:1.91,c:0xc9b58e,o:.68},{a:1.93,b:2.02,c:0x786c59,o:.22},{a:2.04,b:2.27,c:0xb7a27f,o:.48}],
   uranus:[{a:1.42,b:1.58,c:0x555d5d,o:.48},{a:1.63,b:1.78,c:0x9ba1a0,o:.28},{a:1.83,b:2.02,c:0x596568,o:.38}],
   neptune:[{a:1.48,b:1.62,c:0x7e8d9d,o:.22},{a:1.68,b:1.88,c:0x9ca6b1,o:.16}]
  };
  for(const band of ringSets[key]){
   const ring=new THREE.Mesh(new THREE.RingGeometry(band.a,band.b,128,2),new THREE.MeshBasicMaterial({color:band.c,transparent:true,opacity:band.o,side:THREE.DoubleSide,depthWrite:false}));
   ring.rotation.x=Math.PI/2;
   ring.rotation.z=key==="saturn"?Math.PI/2.25:key==="uranus"?.34:key==="neptune"?.12:.04;
   ring.renderOrder=3;mesh.add(ring);
  }
 }

 if(item.category==="Quasar"){
  const jetGeo=new THREE.BufferGeometry();
  jetGeo.setAttribute("position",new THREE.Float32BufferAttribute([0,-2.8,0,0,-.8,0,0,.8,0,0,2.8,0],3));
  mesh.add(new THREE.LineSegments(jetGeo,new THREE.LineBasicMaterial({color:0xffe6a1,transparent:true,opacity:.9})));
 }

 const effects=attachCelestialVisualEffects(mesh,displayHex,isStar);
 const light=(item.luminosity||isStar)?new THREE.PointLight(
  item.color,
  item.luminosity?Math.min(18,Math.log10(1+item.luminosity)*.65):4.5,
  isStar?5.5:3.2,2
 ):null;
 if(light)cosmicGroup.add(light);

 const body={
  id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+randomUnit()),key,name:item.name,category:item.category,mass:item.mass,radius:item.radius,
  color:displayHex,baseColor:displayColor.clone(),
  luminosity:item.luminosity||0,temperature:item.temperature||0,
  orbitAU:item.orbitAU||0,period:item.period||0,eccentricity:item.eccentricity||0,inclinationDeg:item.inclinationDeg||0,
  orbitAngle:randomUnit()*Math.PI*2,
  orbitSpeed:item.period?(.7/Math.sqrt(Math.max(.01,item.orbitAU||1))):0,
  orbitDistance:0,mesh,light,horizon,cloud:mesh.children.find(child=>child.isPoints)||null,createdAt:cosmicSimTime,
  glow:effects.glow,corona:effects.corona,heatGlow:effects.heatGlow,earthCloudLayer,
  isStar,pulsePhase:randomUnit()*Math.PI*2,
  heatUntil:0,heatLevel:0,impactDamage:0,impactEnergy:0,
  position:position?position.clone():new THREE.Vector3(),customPosition:!!position&&!options.initialOrbit,velocity:new THREE.Vector3(),placementAdjusted:false,
  history:[],historyClock:0,displayRadius:.02
 };

 mesh.userData.celestialId=body.id;
 cosmicObjects.push(body);
 if(!options.deferLayout){
  rebuildCelestialSceneLayout();
  updateCosmicMode();
  selectedParticle=null;selectedBlackHole=null;selectedCosmicObject=body;showSelectionEditor();focusSelectedObject();refreshObjectList();
  const satelliteOrbit=SATELLITE_ORBITS[key];
  const orbitText=satelliteOrbit?" · "+tr("orbitLabel")+"="+(satelliteOrbit.radius/1000).toLocaleString(lang==="fr"?"fr-FR":"en-US",{maximumFractionDigits:0})+" km "+tr("around")+" "+localizeCelestialName(satelliteOrbit.parent,CELESTIAL_CATALOG[satelliteOrbit.parent].name):item.orbitAU?" · a="+item.orbitAU+(lang==="fr"?" UA":" AU"):"";
  setStatus(localizeCelestialName(key,item.name)+" · M="+item.mass.toExponential(3)+" kg · R="+item.radius.toExponential(3)+" m"+orbitText+(body.placementAdjusted?" · "+tr("safeOrbitPosition"):""));
  if(spacetime4DMode)updateSpacetime4D();
  updateGravitationalWaves(0);
 }
}

// Only bodies belonging to the Solar System are seeded by default.
// Exoplanets remain available in the catalogue, but must not be silently placed
// around the Sun as though Proxima, TRAPPIST-1, Kepler-22 and 51 Pegasi were here.
const DEFAULT_SOLAR_SYSTEM=[
 "sun","mercury","venus","earth","moon","mars","phobos","deimos","ceres","vesta","pallas","juno","hygiea","psyche","eros","bennu","itokawa","jupiter","io","europa","ganymede","callisto","saturn","enceladus","rhea","titan","iapetus","uranus","miranda","ariel","umbriel","titania","oberon","neptune","triton","nereid","pluto","charon","haumea","makemake","quaoar","salacia","orcus","eris","gonggong","halley","ceresComet"
];
let asteroidBeltGroup=null;
function updateSolarSystemBelts(){
 if(!asteroidBeltGroup||!cosmicScale)return;
 // Rebuild the belt's initial conditions in the same physical coordinate
 // system as the celestial bodies. The particles are subsequently integrated
 // under the full N-body gravitational field; they are not decorative rings.
 const sun=cosmicObjects.find(o=>o.key==="sun"||o.key==="merged-star")||cosmicObjects.find(o=>o.isStar);
 for(const child of asteroidBeltGroup.children){
  const data=child.userData,a=child.geometry.attributes.position;
  const velocities=new Float64Array(a.count*3);
  for(let i=0;i<a.count;i++){
   if(data.active&&!data.active[i]){a.setXYZ(i,1e20,1e20,1e20);continue;}
   const angle=data.angles[i],radius=data.radii[i]*AU*cosmicScale;
   const height=data.heights[i]*AU*cosmicScale;
   const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
   a.setXYZ(i,x,height,z);
   if(sun){
    const r=Math.max(1e-12,Math.hypot(x-sun.position.x,height-sun.position.y,z-sun.position.z));
    const speed=Math.sqrt(Math.max(0,cosmicGravityConstant*sun.mass/r));
    // Tangential prograde velocity plus the star's own barycentric velocity.
    velocities[i*3]=sun.velocity.x-speed*Math.sin(angle);
    velocities[i*3+1]=sun.velocity.y;
    velocities[i*3+2]=sun.velocity.z+speed*Math.cos(angle);
   }
  }
  data.velocities=velocities;
  a.needsUpdate=true;child.geometry.computeBoundingSphere();
 }
}
function updateSolarSystemBeltsDynamics(realDt){
 if(!asteroidBeltGroup||!cosmicScale||!cosmicObjects.length||realDt<=0)return;
 const sources=cosmicObjects.filter(o=>o.mass>0);
 if(!sources.length)return;
 const softening=Math.max(1e-12,AU*cosmicScale*2e-8);
 const steps=Math.max(1,Math.min(5,Math.ceil(realDt/.004)));
 const dt=realDt/steps;
 for(const child of asteroidBeltGroup.children){
  const data=child.userData,attr=child.geometry.attributes.position,vel=data.velocities;
  if(!vel||vel.length!==attr.count*3)continue;
  for(let step=0;step<steps;step++){
   for(let i=0;i<attr.count;i++){
    if(data.active&&!data.active[i])continue;
    const k=i*3,x=attr.array[k],y=attr.array[k+1],z=attr.array[k+2];
    let ax=0,ay=0,az=0;
    for(const body of sources){
     const dx=body.position.x-x,dy=body.position.y-y,dz=body.position.z-z;
     const r2=dx*dx+dy*dy+dz*dz+softening*softening;
     const inv=1/(r2*Math.sqrt(r2)),gm=cosmicGravityConstant*body.mass*inv;
     ax+=dx*gm;ay+=dy*gm;az+=dz*gm;
    }
    vel[k]+=ax*dt;vel[k+1]+=ay*dt;vel[k+2]+=az*dt;
    attr.array[k]+=vel[k]*dt;attr.array[k+1]+=vel[k+1]*dt;attr.array[k+2]+=vel[k+2]*dt;
   }
  }
  attr.needsUpdate=true;child.geometry.computeBoundingSphere();
 }
}
function createSolarSystemBelts(){
 if(asteroidBeltGroup)return;
 asteroidBeltGroup=new THREE.Group();asteroidBeltGroup.renderOrder=1;cosmicGroup.add(asteroidBeltGroup);
 const definitions=[
  {kind:"asteroid",count:1600,min:2.05,max:3.35,size:.0032,opacity:.54,color:0xb8afa3},
  {kind:"kuiper",count:2000,min:30,max:50,size:.0037,opacity:.42,color:0x9da9b7}
 ];
 for(const def of definitions){
  const geometry=new THREE.BufferGeometry();
  const positions=new Float32Array(def.count*3),angles=[],radii=[],heights=[];
  for(let i=0;i<def.count;i++){
   const angle=randomUnit()*Math.PI*2;
   // A mild concentration toward the middle gives a more natural, non-uniform belt.
   const radius=def.min+(def.max-def.min)*(.12+.76*randomUnit()+.12*randomUnit());
   const thickness=def.kind==="asteroid"?.018:.11;
   const height=(randomUnit()-.5)*thickness;
   angles.push(angle);radii.push(radius);heights.push(height);
  }
  geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
  const points=new THREE.Points(geometry,new THREE.PointsMaterial({color:def.color,size:def.size,transparent:true,opacity:def.opacity,depthWrite:false,sizeAttenuation:true}));
  points.userData={beltKind:def.kind,angles,radii,heights,velocities:null,active:new Uint8Array(def.count).fill(1),massPerPoint:def.kind==="asteroid"?2.5e8:8e7,physicalRadius:def.kind==="asteroid"?30:18,hitCooldown:new Float32Array(def.count)};asteroidBeltGroup.add(points);
 }
 updateSolarSystemBelts();
}
function initializeDefaultSolarSystem(){
 const select=document.getElementById("celestialType");
 if(!select)return;
 const previous=select.value;
 for(const key of DEFAULT_SOLAR_SYSTEM){
  if(!CELESTIAL_CATALOG[key])continue;
  select.value=key;
  addCelestialObject(new THREE.Vector3(),{initialOrbit:true,deferLayout:true});
 }
 select.value=CELESTIAL_CATALOG[previous]?previous:"sun";
 rebuildCelestialSceneLayout();
 createSolarSystemBelts();
 updateCosmicMode();
 selectedParticle=null;selectedBlackHole=null;selectedCosmicObject=null;
 showSelectionEditor();refreshObjectList();
 cameraDistance=5.8;
 cameraFocusTarget.set(0,0,0);cameraFocusCurrent.set(0,0,0);updateDeepSpaceLOD();
}

const SATELLITE_ORBITS={
 moon:{parent:'earth',radius:384400000,inclinationDeg:5.14,eccentricity:.0549},
 io:{parent:'jupiter',radius:421700000,inclinationDeg:.04,eccentricity:.0041},
 europa:{parent:'jupiter',radius:671100000,inclinationDeg:.47,eccentricity:.009},
 ganymede:{parent:'jupiter',radius:1070400000,inclinationDeg:.21,eccentricity:.0013},
 callisto:{parent:'jupiter',radius:1882700000,inclinationDeg:.28,eccentricity:.0074},
 enceladus:{parent:'saturn',radius:238000000,inclinationDeg:.0,eccentricity:.0047},
 titan:{parent:'saturn',radius:1221870000,inclinationDeg:.33,eccentricity:.0288},
 rhea:{parent:'saturn',radius:527000000,inclinationDeg:.35,eccentricity:.001},
 iapetus:{parent:'saturn',radius:3561000000,inclinationDeg:15.47,eccentricity:.028},
 miranda:{parent:'uranus',radius:129900000,inclinationDeg:4.34,eccentricity:.0013},
 ariel:{parent:'uranus',radius:190900000,inclinationDeg:.04,eccentricity:.0012},
 umbriel:{parent:'uranus',radius:266000000,inclinationDeg:.13,eccentricity:.0039},
 titania:{parent:'uranus',radius:435900000,inclinationDeg:.08,eccentricity:.0011},
 oberon:{parent:'uranus',radius:583500000,inclinationDeg:.07,eccentricity:.0014},
 phobos:{parent:'mars',radius:9376000,inclinationDeg:1.08,eccentricity:.0151},
 deimos:{parent:'mars',radius:23463000,inclinationDeg:1.79,eccentricity:.00033},
 triton:{parent:'neptune',radius:354800000,inclinationDeg:156.9,eccentricity:.000016},
 nereid:{parent:'neptune',radius:5513400000,inclinationDeg:7.2,eccentricity:.75},
 charon:{parent:'pluto',radius:19596000,inclinationDeg:.0,eccentricity:.0002}
};
const CELESTIAL_NAME_EN={
 sun:"Sun",mercury:"Mercury",venus:"Venus",earth:"Earth",moon:"Moon",mars:"Mars",jupiter:"Jupiter",saturn:"Saturn",uranus:"Uranus",neptune:"Neptune",pluto:"Pluto",ceres:"Ceres",eris:"Eris",haumea:"Haumea",makemake:"Makemake",proximaB:"Proxima Centauri b",trappist1e:"TRAPPIST-1 e",kepler22b:"Kepler-22b",pegasi51b:"51 Pegasi b",vesta:"Vesta",pallas:"Pallas",juno:"Juno",hygiea:"Hygiea",psyche:"Psyche",eros:"Eros",bennu:"Bennu",itokawa:"Itokawa",halley:"Halley's Comet",ceresComet:"Comet 67P",charon:"Charon",io:"Io",europa:"Europa",ganymede:"Ganymede",callisto:"Callisto",titan:"Titan",triton:"Triton",nereid:"Nereid",enceladus:"Enceladus",rhea:"Rhea",iapetus:"Iapetus",miranda:"Miranda",ariel:"Ariel",umbriel:"Umbriel",titania:"Titania",oberon:"Oberon"
};
const CELESTIAL_CATEGORY_EN={
 "Étoiles":"Stars","Planète tellurique":"Terrestrial planet","Géante gazeuse":"Gas giant","Géante glacée":"Ice giant","Exoplanète":"Exoplanet","Planète naine":"Dwarf planet","Satellite":"Natural satellite","Astéroïde":"Asteroid","Météoroïde":"Meteoroid","Comète":"Comet","Objet transneptunien":"Trans-Neptunian object","Quasar":"Quasar","Nébuleuse":"Nebula","Galaxie":"Galaxy","Galaxie elliptique":"Elliptical galaxy","Superamas":"Supercluster"
};
const CELESTIAL_SUBTYPE_EN={
 "Étoile de séquence principale":"Main-sequence star","Étoile blanche de séquence principale":"White main-sequence star","Naine blanche":"White dwarf","Naine rouge":"Red dwarf","Supergéante rouge":"Red supergiant","Supergéante bleue":"Blue supergiant","Étoile à neutrons":"Neutron star"
};
CELESTIAL_NAME_EN.meteorite="Rocky meteoroid";
CELESTIAL_NAME_EN.ironMeteor="Metallic meteoroid";
CELESTIAL_NAME_EN.europa="Europa (Jupiter)";
CELESTIAL_NAME_EN.juno="3 Juno";
CELESTIAL_NAME_EN.hygiea="10 Hygiea";
CELESTIAL_NAME_EN.psyche="16 Psyche";
CELESTIAL_NAME_EN.davida="511 Davida";
CELESTIAL_NAME_EN.interamnia="704 Interamnia";
CELESTIAL_NAME_EN.lutetia="21 Lutetia";
CELESTIAL_NAME_EN.orcus="90482 Orcus";
CELESTIAL_NAME_EN.quaoar="50000 Quaoar";
CELESTIAL_NAME_EN.gonggong="225088 Gonggong";
CELESTIAL_NAME_EN.salacia="120347 Salacia";
CELESTIAL_NAME_EN.sedna="90377 Sedna";
CELESTIAL_NAME_EN.enceladus="Enceladus";
CELESTIAL_NAME_EN.rhea="Rhea";
CELESTIAL_NAME_EN.iapetus="Iapetus";
CELESTIAL_NAME_EN.nereid="Nereid";
CELESTIAL_NAME_EN.proximaCentauri="Proxima Centauri";
CELESTIAL_NAME_EN.betelgeuse="Betelgeuse";
CELESTIAL_NAME_EN.neutronStar="Neutron star";
CELESTIAL_NAME_EN.magnetar="Magnetar";
CELESTIAL_NAME_EN.orionNebula="Orion Nebula";
CELESTIAL_NAME_EN.crabNebula="Crab Nebula";
CELESTIAL_NAME_EN.eagleNebula="Eagle Nebula";
CELESTIAL_NAME_EN.milkyway="Milky Way";
CELESTIAL_NAME_EN.andromeda="Andromeda Galaxy";
CELESTIAL_NAME_EN.m87="M87 Galaxy";
CELESTIAL_NAME_EN.laniakea="Laniakea Supercluster";
function localizeCelestialName(key,fallback){return lang==="fr"?fallback:(CELESTIAL_NAME_EN[key]||fallback);}
function localizeCelestialCategory(category){return lang==="fr"?category:(CELESTIAL_CATEGORY_EN[category]||category);}
function localizeCelestialSubtype(subtype){return lang==="fr"?subtype:(CELESTIAL_SUBTYPE_EN[subtype]||subtype);}
// Build translated selectors only after every catalogue dependency exists.
applyTranslations();
let cosmicGravityConstant=0;
function rebuildCelestialSceneLayout(){
 if(!cosmicObjects.length){cosmicScale=1;cosmicGravityConstant=0;return;}
 const hasSun=cosmicObjects.some(o=>o.key==='sun'||o.key==='merged-star');
 // Fit the complete currently loaded planetary system, including distant
 // trans-Neptunian objects (e.g. Sedna), instead of fitting only the inner 75 AU.
 const outermostOrbitAU=cosmicObjects.reduce((m,o)=>Math.max(m,o.orbitAU||0),SOLAR_SYSTEM_VIEW_AU);
 let maxExtent=hasSun?outermostOrbitAU*AU:1;
 for(const o of cosmicObjects){
  if(!hasSun||!o.orbitAU)maxExtent=Math.max(maxExtent,o.radius*1.35);
 }
 for(const bh of blackHoles)maxExtent=Math.max(maxExtent,bh.rs*1.25);
 cosmicScale=2.25/maxExtent;
 const referenceDistance=AU*cosmicScale;
 // Preserve SI time in scaled scene coordinates: x' = cosmicScale · x,
 // therefore G' = G · cosmicScale³. At 1×, a 1 AU orbit around one solar
 // mass takes one physical sidereal year rather than a few animation seconds.
 cosmicGravityConstant=G*Math.pow(cosmicScale,3);
 const byKey=new Map(cosmicObjects.map(o=>[o.key,o]));
 const byId=new Map(cosmicObjects.map(o=>[o.id,o]));
 const layoutOrder=[...cosmicObjects.filter(o=>o.isStar),...cosmicObjects.filter(o=>!o.isStar&&!SATELLITE_ORBITS[o.key]),...cosmicObjects.filter(o=>SATELLITE_ORBITS[o.key])];
 for(const o of layoutOrder){
  const centralStar=o.key==='sun'||o.key==='merged-star';
  const satellite=SATELLITE_ORBITS[o.key];
  const parent=satellite?byKey.get(satellite.parent):null;
  if(parent&&!o.customPosition){
   const a=satellite.radius*cosmicScale;
   const e=satellite.eccentricity||0;
   const angle=o.orbitAngle||randomUnit()*Math.PI*2;
   const inc=(satellite.inclinationDeg||0)*Math.PI/180;
   const p=a*(1-e*e);
   const r=p/(1+e*Math.cos(angle));
   const localX=r*Math.cos(angle),localZ=r*Math.sin(angle);
   const localY=-localZ*Math.sin(inc),rotZ=localZ*Math.cos(inc);
   o.position.copy(parent.position).add(new THREE.Vector3(localX,localY,rotZ));
   o.orbitParentId=parent.id;
   const mu=cosmicGravityConstant*(parent.mass+o.mass);
   const speedFactor=Math.sqrt(Math.max(0,mu/Math.max(p,1e-30)));
   const vx=-speedFactor*Math.sin(angle),vz=speedFactor*(e+Math.cos(angle));
   o.velocity.copy(parent.velocity).add(new THREE.Vector3(vx,-vz*Math.sin(inc),vz*Math.cos(inc)));
  }else if(o.customPosition){
   if(!o.velocity||o.velocity.lengthSq()<1e-18){
    let primary=null,bestField=0;
    for(const candidate of cosmicObjects){
     if(candidate===o||candidate.mass<=0)continue;
     const d2=o.position.distanceToSquared(candidate.position);
     if(d2<=1e-20)continue;
     const field=candidate.mass/d2;
     if(field>bestField){bestField=field;primary=candidate;}
    }
    if(primary){
     o.orbitParentId=primary.id;
     let radial=o.position.clone().sub(primary.position);
     let distance=radial.length();
     if(distance<1e-12){radial.set(1,0,0);distance=1e-12;}
     radial.normalize();
     const parentDensity=primary.mass/Math.max(1e-30,Math.pow(primary.radius,3));
     const bodyDensity=o.mass/Math.max(1e-30,Math.pow(o.radius,3));
     const roche=2.44*primary.radius*Math.pow(Math.max(1e-12,parentDensity/bodyDensity),1/3);
     const safeDistance=Math.max(3.25*(primary.radius+o.radius)*cosmicScale,roche*cosmicScale);
     if(distance<safeDistance){
      o.position.copy(primary.position).addScaledVector(radial,safeDistance);
      distance=safeDistance;
      o.placementAdjusted=true;
     }
     let tangent=new THREE.Vector3(0,1,0).cross(radial);
     if(tangent.lengthSq()<1e-10)tangent=new THREE.Vector3(1,0,0).cross(radial);
     tangent.normalize();
     const speed=Math.sqrt(Math.max(0,cosmicGravityConstant*(primary.mass+o.mass)/Math.max(distance,1e-30)));
     o.velocity.copy(primary.velocity).addScaledVector(tangent,speed);
     // Preserve the two-body barycentre when the inserted object is massive.
     primary.velocity.addScaledVector(tangent,-speed*o.mass/(primary.mass+o.mass));
    }
   }
  }else if(centralStar){
   o.position.set(0,0,0);o.velocity.set(0,0,0);o.orbitParentId=null;
  }else if(hasSun&&o.orbitAU){
   const a=o.orbitAU*AU*cosmicScale;
   const e=Math.max(0,Math.min(.95,o.eccentricity||0));
   const angle=o.orbitAngle||randomUnit()*Math.PI*2;
   const inc=(o.inclinationDeg||0)*Math.PI/180;
   const p=a*(1-e*e);
   const r=p/(1+e*Math.cos(angle));
   const x=r*Math.cos(angle),z=r*Math.sin(angle),y=-z*Math.sin(inc),rotZ=z*Math.cos(inc);
   o.position.set(x,y,rotZ);
   const star=byKey.get('sun')||cosmicObjects.find(x=>x.isStar);
   o.orbitParentId=star?star.id:null;
   if(star){
    const mu=cosmicGravityConstant*(star.mass+o.mass);
    const f=Math.sqrt(Math.max(0,mu/Math.max(p,1e-30)));
    const vx=-f*Math.sin(angle),vz=f*(e+Math.cos(angle));
    o.velocity.set(vx,-vz*Math.sin(inc),vz*Math.cos(inc));
   }else o.velocity.set(0,0,0);
  }else{
   const distance=o.radius*1.35*cosmicScale,angle=(layoutOrder.indexOf(o)/Math.max(1,layoutOrder.length))*Math.PI*2;
   o.position.set(Math.cos(angle)*distance,0,Math.sin(angle)*distance);o.velocity.set(0,0,0);o.orbitParentId=null;
  }
  o.orbitDistance=o.orbitParentId&&byId.get(o.orbitParentId)?o.position.distanceTo(byId.get(o.orbitParentId).position):0;
  o.physicalDisplayRadius=Math.max(o.radius*cosmicScale,1e-12);
  o.collisionRadius=o.physicalDisplayRadius;
  // Exaggerated rendering radius, strictly capped so no body can cover its
  // orbit or overlap its primary. Physics/collisions continue using physical radii.
  const relativeRadius=Math.max(.00001,o.radius/6.371e6);
  const boosted=o.isStar?.0035:.0055*Math.pow(relativeRadius,.42);
  let clearance=Infinity;
  if(o.orbitAU>0)clearance=o.orbitAU*AU*cosmicScale*.06;
  const sat=SATELLITE_ORBITS[o.key];
  if(sat&&parent)clearance=sat.radius*cosmicScale*.22;
  if(centralStar){
   const innerOrbit=cosmicObjects.filter(x=>x!==o&&x.orbitAU>0&&!SATELLITE_ORBITS[x.key]).reduce((m,x)=>Math.min(m,x.orbitAU*AU*cosmicScale),Infinity);
   if(Number.isFinite(innerOrbit))clearance=innerOrbit*.30;
  }
  o.displayRadius=Math.max(o.physicalDisplayRadius,Math.min(boosted,clearance));
  o.mesh.position.copy(o.position);o.mesh.scale.setScalar(o.displayRadius);
  if(o.horizon){o.horizon.position.copy(o.position);o.horizon.scale.setScalar(o.displayRadius);}
  if(o.light)o.light.position.copy(o.position);
 }
 refreshBlackHoleVisualScale();
 if(asteroidBeltGroup)updateSolarSystemBelts();
}

function updateCosmicGravity(realDt){
 if(cosmicObjects.length<2||cosmicGravityConstant<=0)return;
 const count=cosmicObjects.length;
 const softening=Math.max(1e-12,AU*cosmicScale*2e-8);
 // Semi-implicit Euler with bounded substeps and force recalculation keeps
 // mutual attraction responsive as the bodies move during the same frame.
 const steps=Math.max(1,Math.min(10,Math.ceil(realDt/.0035)));
 const dt=realDt/steps;
 for(let step=0;step<steps;step++){
  const accelerations=cosmicObjects.map(()=>new THREE.Vector3());
  for(let i=0;i<count;i++){
   const a=cosmicObjects[i];
   for(let j=i+1;j<count;j++){
    const b=cosmicObjects[j];
    const delta=b.position.clone().sub(a.position);
    const r2=delta.lengthSq()+softening*softening;
    const invR3=1/(r2*Math.sqrt(r2));
    accelerations[i].addScaledVector(delta,cosmicGravityConstant*b.mass*invR3);
    accelerations[j].addScaledVector(delta,-cosmicGravityConstant*a.mass*invR3);
   }
  }
  for(let i=0;i<count;i++){
   const body=cosmicObjects[i];
   body.velocity.addScaledVector(accelerations[i],dt);
   const maxSpeed=C*cosmicScale*(1-1e-12);
   if(body.velocity.length()>maxSpeed)body.velocity.setLength(maxSpeed);
   body.position.addScaledVector(body.velocity,dt);
  }
 }
 for(const body of cosmicObjects){
  body.mesh.position.copy(body.position);
  if(body.horizon)body.horizon.position.copy(body.position);
  if(body.light)body.light.position.copy(body.position);
 }
}

function aggregateMatterMode(){
 return cosmicModeActive||blackHoles.some(b=>b.rs>BASE_ARENA*10);
}

function updateCosmicMode(){
 cosmicModeActive=cosmicObjects.length>0;
 const aggregate=aggregateMatterMode();
 if(arenaGroup)arenaGroup.visible=!cosmicModeActive;
 if(spacetimeGrid)spacetimeGrid.visible=spacetimeGridVisible&&!spacetime4DMode;
 for(const p of particles){p.mesh.visible=!aggregate;if(p.trail)p.trail.visible=!aggregate;}
 if(cosmicGroup)cosmicGroup.visible=aggregate&&!spacetime4DMode;
 if(asteroidBeltGroup)asteroidBeltGroup.visible=cosmicObjects.some(o=>o.key==="sun")&&!spacetime4DMode;
 if(particleGroup)particleGroup.visible=!spacetime4DMode&&cosmicObjects.length===0;
 refreshBlackHoleVisualScale();
 const info=document.getElementById("cosmicInfo");
 updateDeepSpaceLOD();
 if(info)info.textContent=cosmicModeActive?tr("cosmicSolarInfo"):
  aggregate?tr("cosmicBlackHoleInfo"):tr("cosmicMicroInfo");
}

function spawnCelestialImpact(position,radius,stellar=false){
 if(!cosmicGroup)return;
 const texture=ensureSharedGlowTexture();
 const group=new THREE.Group();
 group.position.copy(position);
 cosmicGroup.add(group);

 const color=stellar?0xd9cdb5:0xb98d78;
 const flash=new THREE.Sprite(new THREE.SpriteMaterial({
  map:texture,color,transparent:true,blending:THREE.AdditiveBlending,
  depthWrite:false,opacity:1
 }));
 flash.scale.set(radius*5.5,radius*5.5,1);
 group.add(flash);

 const ring=new THREE.Mesh(
  new THREE.TorusGeometry(1,.018,4,28),
  new THREE.MeshBasicMaterial({
   color:stellar?0xcbb99a:0xa98270,transparent:true,
   blending:THREE.AdditiveBlending,depthWrite:false,opacity:.9
  })
 );
 ring.rotation.x=Math.PI/2;
 group.add(ring);

 const light=new THREE.PointLight(color,stellar?4.5:3.2,Math.max(.8,radius*15),2);
 group.add(light);

 // Layered shock fronts: a hot inner ring and a broad expanding outer ring.
 const outerRing=new THREE.Mesh(
  new THREE.TorusGeometry(1,.009,4,36),
  new THREE.MeshBasicMaterial({color:stellar?0xd0c2aa:0xb18d78,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.85})
 );
 outerRing.rotation.x=Math.PI/2;group.add(outerRing);
 const innerRing=new THREE.Mesh(
  new THREE.TorusGeometry(1,.022,4,28),
  new THREE.MeshBasicMaterial({color:stellar?0xe1d8c8:0xc2a994,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.95})
 );
 innerRing.rotation.y=Math.PI/2;group.add(innerRing);

 // A small GPU-rendered ejecta cloud with deterministic per-frame ballistic motion.
 const sparkCount=stellar?28:18;
 const sparkPositions=new Float32Array(sparkCount*3);
 const sparkVelocities=[];
 for(let i=0;i<sparkCount;i++){
  const d=randomDirection();
  const speed=radius*(1.8+randomUnit()*5.5);
  sparkPositions[i*3]=d.x*radius*.12;
  sparkPositions[i*3+1]=d.y*radius*.12;
  sparkPositions[i*3+2]=d.z*radius*.12;
  sparkVelocities.push(d.multiplyScalar(speed));
 }
 const sparkGeometry=new THREE.BufferGeometry();
 sparkGeometry.setAttribute('position',new THREE.BufferAttribute(sparkPositions,3).setUsage(THREE.DynamicDrawUsage));
 const sparks=new THREE.Points(sparkGeometry,new THREE.PointsMaterial({color:stellar?0xd9cbb0:0xb99a82,size:Math.max(.006,radius*.045),transparent:true,opacity:.72,depthWrite:false,sizeAttenuation:true}));
 group.add(sparks);

 celestialImpactEffects.push({
  group,flash,ring,outerRing,innerRing,light,sparks,sparkVelocities,
  radius:Math.max(radius,.006),age:0,duration:stellar?1.8:1.45,rotationRate:.8+randomUnit()*2.8,pulseRate:5+randomUnit()*9,phase:randomUnit()*Math.PI*2
 });
 if(celestialImpactEffects.length>32){
  const old=celestialImpactEffects.shift();
  cosmicGroup.remove(old.group);
  old.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
 }
}

function updateCelestialImpactEffects(dt){
 for(let i=celestialImpactEffects.length-1;i>=0;i--){
  const e=celestialImpactEffects[i];
  e.age+=dt;
  const t=Math.min(1,e.age/e.duration);
  const fade=1-t;
  const pulse=.88+.12*Math.sin(e.age*e.pulseRate+e.phase);
  const spread=1+t*(6.4+1.8*Math.sin(e.age*2.7+e.phase));
  e.flash.scale.set(e.radius*5.5*spread*pulse,e.radius*5.5*spread*pulse,1);
  e.flash.material.opacity=fade*fade;
  e.ring.scale.setScalar(e.radius*spread);
  e.ring.material.opacity=fade*.9;
  e.outerRing.scale.setScalar(e.radius*(.45+t*9.5));
  e.outerRing.rotation.z+=dt*e.rotationRate;
  e.outerRing.material.opacity=fade*.82;
  e.innerRing.scale.setScalar(e.radius*(.3+t*4.2));
  e.innerRing.rotation.x-=dt*(e.rotationRate*.72);
  e.innerRing.material.opacity=fade*.95;
  const sparkAttr=e.sparks.geometry.getAttribute('position');
  for(let k=0;k<e.sparkVelocities.length;k++){
   const v=e.sparkVelocities[k];
   v.multiplyScalar(Math.max(0,1-dt*1.25));
   sparkAttr.array[k*3]+=v.x*dt;
   sparkAttr.array[k*3+1]+=v.y*dt;
   sparkAttr.array[k*3+2]+=v.z*dt;
  }
  sparkAttr.needsUpdate=true;
  e.sparks.material.opacity=fade;
  e.light.intensity=fade*fade*12;
  if(t>=1){
   cosmicGroup.remove(e.group);
   e.group.traverse(o=>{
    if(o.geometry)o.geometry.dispose();
    if(o.material)o.material.dispose();
   });
   celestialImpactEffects.splice(i,1);
  }
 }
}

function disposeCelestialBody(body){
 cosmicGroup.remove(body.mesh);
 if(selectedCosmicObject===body)selectedCosmicObject=null;

 if(body.horizon){cosmicGroup.remove(body.horizon);body.horizon.geometry.dispose();body.horizon.material.dispose();}
 body.mesh.traverse(o=>{
  if(o.geometry)o.geometry.dispose();
  if(o.material){
   if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());
   else o.material.dispose();
  }
 });
 if(body.light)cosmicGroup.remove(body.light);
}

function mergeCelestialBodies(a,b){
 const totalMass=a.mass+b.mass;
 if(!Number.isFinite(totalMass)||totalMass<=0)return false;

 const stellar=isStellarBody(a)||isStellarBody(b);
 const position=a.position.clone().add(b.position).multiplyScalar(.5);
 const velocity=a.velocity.clone().multiplyScalar(a.mass/totalMass)
  .add(b.velocity.clone().multiplyScalar(b.mass/totalMass));
 const volume=a.radius*a.radius*a.radius+b.radius*b.radius*b.radius;
 const radius=Math.cbrt(volume)*(stellar?1.16:1.08);
 const weightB=b.mass/totalMass;
 const mergedColor=new THREE.Color(a.color).lerp(new THREE.Color(b.color),weightB);
 const color=mergedColor.getHex();
 const luminosity=stellar?
  Math.max(0,a.luminosity||0)+Math.max(0,b.luminosity||0):0;
 const temperature=stellar?
  ((a.temperature||4500)*a.mass+(b.temperature||4500)*b.mass)/totalMass:0;
 const name=stellar?tr("mergedStar"):tr("mergedBody");
 const category=stellar?tr("mergedStar"):tr("mergedBody");

 spawnCelestialImpact(position,Math.max(a.displayRadius,b.displayRadius),stellar);
 disposeCelestialBody(a);
 disposeCelestialBody(b);
 cosmicObjects=cosmicObjects.filter(o=>o!==a&&o!==b);

 const geometry=new THREE.SphereGeometry(1,36,28);
 const material=new THREE.MeshBasicMaterial({color});
 const mesh=new THREE.Mesh(geometry,material);
 mesh.userData.visualType=stellar?"star":"planet";
 mesh.userData.visualPhase=randomUnit()*Math.PI*2;
 cosmicGroup.add(mesh);
 const horizon=null; // Merged stars/rocky bodies do not acquire a decorative horizon.
 const effects=attachCelestialVisualEffects(mesh,color,stellar);
 const light=new THREE.PointLight(
  stellar?color:0xff5a22,
  stellar?Math.min(22,5+Math.log10(1+luminosity)*.75):3.5,
  stellar?7:4,2
 );
 cosmicGroup.add(light);

 const merged={
  key:stellar?"merged-star":"merged-body",name,category,
  mass:totalMass,radius,color,baseColor:new THREE.Color(color),
  luminosity,temperature,orbitAU:0,period:0,orbitAngle:0,
  orbitSpeed:0,orbitDistance:0,mesh,light,horizon,cloud:mesh.children.find(child=>child.isPoints)||null,createdAt:cosmicSimTime,
  glow:effects.glow,corona:effects.corona,heatGlow:effects.heatGlow,earthCloudLayer:null,
  isStar:stellar,pulsePhase:randomUnit()*Math.PI*2,
  heatUntil:stellar?0:simTime+5,heatLevel:stellar?0:1,impactDamage:0,impactEnergy:0,
  position,customPosition:true,velocity,history:[],historyClock:0,
  displayRadius:radius*cosmicScale
 };
 mesh.position.copy(position);
 mesh.scale.setScalar(merged.displayRadius);
 light.position.copy(position);
 cosmicObjects.push(merged);

 // A stellar merger releases a conspicuous flash; rocky impacts leave a
 // temporarily incandescent, red-orange remnant.
 if(!stellar&&merged.heatGlow){
  merged.heatGlow.material.opacity=.95;
  merged.heatGlow.material.color.setHex(0xff3215);
 }
 updateCosmicMode();
 if(spacetime4DMode)updateSpacetime4D();
 setStatus((stellar?tr("stellarMerger"):tr("impactAccretion"))+" · M="+totalMass.toExponential(3)+" kg · R="+radius.toExponential(3)+" m");
 return true;
}

function impactMaterialModel(body){
 // Approximate material parameters. This is a reduced-order impact model,
 // not an equation-of-state table or a hydrocode.
 const cat=(body.category||'').toLowerCase();
 if(body.isStar||isStellarBody(body))return {density:Math.max(1,body.mass/(4*Math.PI*Math.pow(body.radius,3)/3)),strength:0,volatile:0};
 if(cat.includes('comète'))return {density:550,strength:2e3,volatile:.65};
 if(cat.includes('astéroïde')||cat.includes('météoroïde'))return {density:2200,strength:8e5,volatile:.03};
 if(cat.includes('géante'))return {density:1300,strength:1e4,volatile:.55};
 if(cat.includes('satellite')||cat.includes('lune'))return {density:2600,strength:1.5e6,volatile:.12};
 return {density:Math.max(1800,body.mass/(4*Math.PI*Math.pow(body.radius,3)/3)),strength:4e6,volatile:.08};
}
function impactThresholdQ(body,material){
 // Benz–Asphaug-inspired strength + gravity scaling, deliberately approximate.
 const radius=Math.max(1,body.radius);
 const rho=Math.max(100,material.density);
 const strengthTerm=material.strength*Math.pow(radius/1000,-.36);
 const gravityTerm=0.5*G*body.mass/radius;
 return Math.max(1e3,strengthTerm+gravityTerm);
}
function applyCelestialImpact(target,impactor,impactPosition,relativeSpeed,source='body'){
 if(!cosmicObjects.includes(target))return;
 const targetMass=Math.max(1,target.mass),incomingMass=Math.max(1,impactor.mass||1);
 const speedSim=Math.max(0,relativeSpeed||0);
 // The rendered N-body clock is accelerated and dimensionless. Convert its
 // velocity to an approximate physical impact speed using the local orbital
 // calibration, and clamp only to avoid numerical explosions.
 const referenceSimSpeed=Math.sqrt(Math.max(1e-30,cosmicGravityConstant*SOLAR_MASS/Math.max(AU*cosmicScale,1e-30)));
 const speed=Math.min(1.2e6,speedSim*(29780/Math.max(referenceSimSpeed,1e-12)));
 const ratio=incomingMass/targetMass;
 const reducedMass=incomingMass*targetMass/(incomingMass+targetMass);
 const specificEnergy=.5*reducedMass*speed*speed/Math.max(1,targetMass+incomingMass);
 const material=impactMaterialModel(target);
 const qStar=impactThresholdQ(target,material);
 const severity=specificEnergy/Math.max(1,qStar);
 target.impactEnergy=(target.impactEnergy||0)+specificEnergy*(targetMass+incomingMass);
 target.impactDamage=Math.min(2,(target.impactDamage||0)+Math.max(0,severity)*.055);
 target.heatUntil=Math.max(target.heatUntil||0,cosmicSimTime+1.8+Math.min(8,severity*2));
 target.heatLevel=Math.min(1,target.impactDamage);
 target.lastImpact={source,relativeSpeed:speed,specificEnergy,qStar,severity,time:cosmicSimTime};
 target.surfaceState=target.surfaceState||{crust:1,mantle:1,volatile:material.volatile,atmosphere:1};
 // Energy partition: excavation/ejecta, heating and volatile loss. The removed
 // mass is explicitly accounted for rather than silently changing the radius.
 const erosionFraction=Math.min(.08,Math.max(1e-10,severity*.0018));
 if(!target.isStar&&isRockyBody(target)){
  const oldMass=target.mass;
  const removed=oldMass*erosionFraction;
  target.mass=Math.max(oldMass-removed,oldMass*1e-12);
  target.radius*=Math.cbrt(target.mass/oldMass);
  target.surfaceState.crust=Math.max(0,target.surfaceState.crust-erosionFraction*1.7);
  target.surfaceState.mantle=Math.max(0,target.surfaceState.mantle-erosionFraction*.18);
  target.surfaceState.volatile=Math.max(0,target.surfaceState.volatile-erosionFraction*(1+severity)*material.volatile);
  target.surfaceState.atmosphere=Math.max(0,target.surfaceState.atmosphere-erosionFraction*(.4+severity)*1.8);
  target.physicalDisplayRadius=Math.max(target.radius*cosmicScale,1e-12);
  target.collisionRadius=target.physicalDisplayRadius;
  target.displayRadius=Math.max(target.physicalDisplayRadius,target.displayRadius*Math.cbrt(target.mass/oldMass));
  target.mesh.scale.setScalar(target.displayRadius);
 }
 spawnCelestialImpact(impactPosition,Math.max(target.displayRadius*.22,.002),!!target.isStar);
 // Catastrophic disruption is based on specific impact energy relative to Q*;
 // repeated sub-catastrophic impacts accumulate through target.impactEnergy.
 const cumulativeQ=(target.impactEnergy||0)/Math.max(1,target.mass);
 const cumulativeSeverity=cumulativeQ/qStar;
 if((severity>=1 || cumulativeSeverity>=1.15 || target.impactDamage>=.9) && cosmicObjects.includes(target)){
  fragmentCelestialBody(target,impactPosition,Math.min(2,Math.max(severity,cumulativeSeverity)));
  return;
 }
 if(target.heatGlow){target.heatGlow.material.opacity=Math.min(.95,.18+target.impactDamage*.78);target.heatGlow.material.color.setHex(0xff4a20);}
 if(target.light)target.light.intensity=Math.min(8,1+Math.min(2,severity)*3);
}

function fragmentCelestialBody(body,impactPosition,severity=1){
 if(!cosmicObjects.includes(body))return;
 const totalMass=body.mass,position=body.position.clone(),velocity=body.velocity.clone();
 const parentColor=body.color,stellar=!!body.isStar;
 // A compact, bounded fragment cloud replaces unbounded particle spawning.
 const count=stellar?5:Math.min(MAX_COLLISION_FRAGMENTS_PER_EVENT,Math.max(3,Math.round(3+severity*2)));
 const retainedFraction=severity>=1.35?(stellar?.04:.02):(severity>=.85?.22:(stellar?.42:.58));
 const fragmentMass=totalMass*(1-retainedFraction)/count;
 const retainedMass=totalMass*retainedFraction;
 spawnCelestialImpact(impactPosition||position,Math.max(body.displayRadius,.004),stellar);
 disposeCelestialBody(body);
 cosmicObjects=cosmicObjects.filter(o=>o!==body);
 if(retainedMass>totalMass*1e-8){
  const remnant=addFragmentBody(body,position,velocity,retainedMass,Math.cbrt(body.radius**3*retainedFraction),parentColor,0);
  if(remnant)remnant.name=stellar?"Résidu stellaire":"Fragment principal";
 }
 for(let i=0;i<count;i++){
  const dir=randomDirection();
  const offset=dir.clone().multiplyScalar(Math.max(body.displayRadius*.35,.003));
  const kick=dir.clone().multiplyScalar(.012+randomUnit()*.025);
  addFragmentBody(body,position.clone().add(offset),velocity.clone().add(kick),fragmentMass,Math.cbrt(body.radius**3*(1-retainedFraction)/count),parentColor,i+1);
 }
 if(selectedCosmicObject===body)selectedCosmicObject=null;
 setStatus((stellar?tr("stellarDisruption"):tr("catastrophicFragmentation"))+" · "+localizeCelestialName(body.key,body.name)+" · fragments="+count);
 updateCosmicMode();refreshObjectList();
}

function addFragmentBody(parent,position,velocity,mass,radius,colorOrIndex,index){
 if(cosmicObjects.length>=MAX_CELESTIAL_OBJECTS||mass<=0||radius<=0)return null;
 const geometry=new THREE.SphereGeometry(1,12,8);
 const fragmentColor=typeof colorOrIndex==="number"?parent.color:colorOrIndex;
 const material=new THREE.MeshBasicMaterial({color:fragmentColor});
 const mesh=new THREE.Mesh(geometry,material);cosmicGroup.add(mesh);
 const displayRadius=Math.max(radius*cosmicScale,.0015);
 mesh.position.copy(position);mesh.scale.setScalar(displayRadius);
 mesh.userData.visualType=parent.isStar?"star":"planet";
 const effects=attachCelestialVisualEffects(mesh,fragmentColor,!!parent.isStar);
 const light=parent.isStar?new THREE.PointLight(parent.color,1.2,Math.max(.2,displayRadius*12),2):null;
 if(light){light.position.copy(position);cosmicGroup.add(light);}
 const body={id:"fragment-"+Date.now()+"-"+randomUnit(),key:"fragment",name:"Fragment "+(index??0),category:parent.category,mass,radius,color:fragmentColor,baseColor:new THREE.Color(fragmentColor),luminosity:0,temperature:parent.temperature||0,orbitAU:0,period:0,eccentricity:0,inclinationDeg:0,orbitAngle:0,orbitSpeed:0,orbitDistance:0,mesh,light,horizon:null,cloud:null,createdAt:cosmicSimTime,glow:effects.glow,corona:effects.corona,heatGlow:effects.heatGlow,earthCloudLayer:null,isStar:!!parent.isStar,pulsePhase:randomUnit()*6.28,heatUntil:cosmicSimTime+2,heatLevel:.6,impactDamage:0,impactEnergy:0,position:position.clone(),customPosition:true,velocity:velocity.clone(),history:[],historyClock:0,displayRadius,physicalDisplayRadius:Math.max(radius*cosmicScale,1e-12),collisionRadius:Math.max(radius*cosmicScale,1e-12),fragmentExpires:cosmicSimTime+120+randomUnit()*180};
 mesh.userData.celestialId=body.id;cosmicObjects.push(body);return body;
}

function updateBeltImpacts(){
 if(!asteroidBeltGroup||!cosmicObjects.length)return;
 const targets=cosmicObjects.filter(o=>isRockyBody(o)||o.isStar);
 for(const cloud of asteroidBeltGroup.children){
  const data=cloud.userData,attr=cloud.geometry.attributes.position,vel=data.velocities;
  if(!vel||!data.active)continue;
  for(let i=0;i<attr.count;i++){
   if(!data.active[i])continue;
   const k=i*3,x=attr.array[k],y=attr.array[k+1],z=attr.array[k+2];
   let hit=null,hitD2=Infinity;
   for(const body of targets){
    const dx=x-body.position.x,dy=y-body.position.y,dz=z-body.position.z;
    const r=(body.collisionRadius||body.physicalDisplayRadius||body.displayRadius)+Math.max(1e-8,data.physicalRadius*cosmicScale);
    const d2=dx*dx+dy*dy+dz*dz;
    if(d2<r*r&&d2<hitD2){hit=body;hitD2=d2;}
   }
   if(hit){
    data.active[i]=0;attr.array[k]=1e20;attr.array[k+1]=1e20;attr.array[k+2]=1e20;
    const impactPos=hit.position.clone();
    const iv=new THREE.Vector3(vel[k],vel[k+1],vel[k+2]);
    applyCelestialImpact(hit,{mass:data.massPerPoint},impactPos,iv.sub(hit.velocity).length(),"belt");
   }
  }
  attr.needsUpdate=true;
 }
}

function updateCelestialCollisions(){
 if(cosmicObjects.length<2)return;
 // Pairwise narrow phase is cheap for the capped catalogue; only one destructive
 // event is resolved per tick to avoid allocation spikes and cascading removals.
 for(let i=0;i<cosmicObjects.length;i++){
  const a=cosmicObjects[i];if(!(isStellarBody(a)||isRockyBody(a)))continue;
  for(let j=i+1;j<cosmicObjects.length;j++){
   const b=cosmicObjects[j];if(!(isStellarBody(b)||isRockyBody(b)))continue;
   const ra=a.collisionRadius||a.physicalDisplayRadius||a.displayRadius;
   const rb=b.collisionRadius||b.physicalDisplayRadius||b.displayRadius;
   const contact=ra+rb;
   const d2=a.position.distanceToSquared(b.position);
   if(d2>contact*contact)continue;
   const relativeSpeed=a.velocity.clone().sub(b.velocity).length();
   const smaller=a.mass<=b.mass?a:b,larger=smaller===a?b:a;
   const ratio=smaller.mass/Math.max(1,larger.mass);
   const impactPosition=a.position.clone().add(b.position).multiplyScalar(.5);
   if(ratio<.08 && !larger.isStar){
    applyCelestialImpact(larger,smaller,impactPosition,relativeSpeed,"asteroid");
    // The projectile is consumed; only its ejecta fraction remains as bounded debris.
    if(cosmicObjects.includes(smaller)){
     const fragmentSource={...smaller,isStar:false};
     disposeCelestialBody(smaller);cosmicObjects=cosmicObjects.filter(o=>o!==smaller);
     if(smaller.mass>1e10)addFragmentBody(fragmentSource,impactPosition,smaller.velocity.clone(),smaller.mass*.18,smaller.radius*.56,smaller.color,1);
    }
   }else if(ratio<.35 && !larger.isStar){
    applyCelestialImpact(larger,smaller,impactPosition,relativeSpeed,"impact");
    if(cosmicObjects.includes(smaller)){disposeCelestialBody(smaller);cosmicObjects=cosmicObjects.filter(o=>o!==smaller);}
   }else{
    const combinedRadius=Math.max(1e-12,ra+rb);
    const escapeSpeed=Math.sqrt(Math.max(0,2*cosmicGravityConstant*(a.mass+b.mass)/combinedRadius));
    if(!a.isStar&&!b.isStar&&relativeSpeed>Math.max(.008,escapeSpeed*1.5)){
     fragmentCelestialBody(a,impactPosition,1.05);
     if(cosmicObjects.includes(b))fragmentCelestialBody(b,impactPosition,1.05);
    }else{
     mergeCelestialBodies(a,b);
    }
   }
   return;
  }
 }
}
function updateCelestialBlackHoleInteractions(realDt){
 if(!cosmicObjects.length||!blackHoles.length)return;
 const captured=[];
 for(const body of cosmicObjects){
  for(const bh of blackHoles){
   // Both positions are compared in the same rendered cosmic coordinate system.
   const bhPosition=bh.position.clone().multiplyScalar(cosmicScale);
   const delta=bhPosition.clone().sub(body.position);
   const distance=delta.length();
   const horizonDisplay=Math.max(1e-9,bh.visualRadius);
   const captureRadius=Math.max(horizonDisplay*1.02,body.displayRadius*.08);
   if(distance<=captureRadius){
    captured.push({body,bh,position:body.position.clone(),stellar:!!body.isStar});
    break;
   }
   // A black hole exerts a persistent visual tidal pull on orbital bodies.
   // The softened field prevents numerical singularities at the displayed horizon.
   const influence=horizonDisplay*9;
   if(distance<influence&&distance>.0001){
    const r2=Math.max(distance*distance,horizonDisplay*horizonDisplay*.7);
    const strength=Math.min(2.8,(horizonDisplay*influence*1.8)/r2);
    const direction=delta.multiplyScalar(1/distance);
    const pull=strength*realDt;
    if(body.orbitDistance>0){
     body.orbitDistance=Math.max(captureRadius*.82,body.orbitDistance-pull*.22);
     body.orbitSpeed+=Math.min(.9,pull*.35);
    }else{
     body.velocity.addScaledVector(direction,pull);
     body.position.addScaledVector(body.velocity,realDt);
     body.mesh.position.copy(body.position);
     if(body.horizon)body.horizon.position.copy(body.position);
     if(body.light)body.light.position.copy(body.position);
    }
   }
  }
 }
 for(const hit of captured){
  const {body,bh,position,stellar}=hit;
  if(!cosmicObjects.includes(body)||!blackHoles.includes(bh))continue;
  // Tidal-disruption flare and ejecta precede the object's removal at the horizon.
  spawnCelestialImpact(position,Math.max(body.displayRadius,bh.visualRadius*cosmicScale*.8),stellar);
  const oldMass=bh.mass;
  disposeCelestialBody(body);
  cosmicObjects=cosmicObjects.filter(o=>o!==body);
  const accretedMass=Math.max(0,body.mass);
  if(accretedMass>0){
   bh.mass=oldMass+accretedMass;
   bh.rs=kerrHorizonRadius(bh.mass,bh.spin);
   bh.visualRadius=blackHoleVisualRadius(bh.mass);
   bh.core.geometry.dispose();
   bh.core.geometry=new THREE.SphereGeometry(bh.visualRadius,32,24);
   bh.horizon.geometry.dispose();
   bh.horizon.geometry=new THREE.SphereGeometry(bh.visualRadius,12,8);
   bh.horizon.visible=false;bh.horizon.material.transparent=true;bh.horizon.material.opacity=0;bh.horizon.material.depthWrite=false;
   bh.core.position.copy(bh.position.clone().multiplyScalar(cosmicScale));
   bh.core.visible=true;
   bh.horizon.position.copy(bh.core.position);
   bh.horizon.scale.set(1,1-.12*bh.spin,1);
  }
  emitGravitationalWave(bh.position,bh.mass,.42,stellar?'stellar-accretion':'celestial-accretion');
  setStatus((stellar?tr("stellarAccretion"):tr("accretion"))+' · '+localizeCelestialName(body.key,body.name)+' '+tr("absorbedByBlackHole")+' · +'+accretedMass.toExponential(2)+' kg');
 }
 if(captured.length){
  refreshBlackHoleVisualScale();
  updateCosmicMode();
  if(spacetime4DMode)updateSpacetime4D();
 }
}

function gravitationalTimeRateAt(position, useCosmicCoordinates=false){
 // Schwarzschild lapse for a stationary clock: dτ/dt = sqrt(1-rs/r).
 // Cosmic display coordinates are converted using the same displayed horizon radius.
 let rate=1;
 for(const bh of blackHoles){
  const bhPos=useCosmicCoordinates?bh.position.clone().multiplyScalar(cosmicScale):bh.position;
  const r=position.distanceTo(bhPos);
  const horizon=useCosmicCoordinates?bh.visualRadius:bh.rs;
  if(r<=horizon*1.001)return .025;
  const lapse=Math.sqrt(Math.max(.000625,1-horizon/Math.max(r,horizon*1.001)));
  rate=Math.min(rate,lapse);
 }
 return Math.max(.025,Math.min(1,rate));
}
function resetTimeRate(){
 timeRate=1;
 const slider=document.getElementById("timeRate");if(slider)slider.value="1";
 const readout=document.getElementById("timeRateValue");if(readout)readout.textContent="1.0×";
}
function updateCelestialDynamics(realDt){
 // Expire only low-mass numerical debris after a long simulated lifetime; the
 // mass is transferred to a diffuse debris reservoir for bookkeeping.
 for(let i=cosmicObjects.length-1;i>=0;i--){
  const body=cosmicObjects[i];
  if(body.fragmentExpires && cosmicSimTime>body.fragmentExpires && body.mass<1e18){
   body.debrisReservoirMass=body.mass;
   disposeCelestialBody(body);cosmicObjects.splice(i,1);
  }
 }
 if(!cosmicObjects.length){updateCelestialImpactEffects(realDt);return;}
 cosmicSimTime+=realDt;
 const hasSun=cosmicObjects.some(o=>o.key==="sun"||o.key==="merged-star");

 for(const o of cosmicObjects){
  const localTimeRate=gravitationalTimeRateAt(o.position,true);
  const localDt=realDt*localTimeRate;
  o.localTimeRate=localTimeRate;

  o.historyClock+=localDt;
  if(o.historyClock>=.2){
   o.historyClock=0;
   o.history.push({pos:o.position.clone(),time:cosmicSimTime});
   if(o.history.length>12)o.history.shift();
  }

  const phase=o.mesh.userData.visualPhase||o.pulsePhase||0;
  const pulse=1+.022*Math.sin(cosmicSimTime*(o.isStar?1.35:.8)+o.pulsePhase)+.009*Math.sin(cosmicSimTime*(o.isStar?2.4:1.4)+phase);
  if(o.isStar){
   if(o.glow){
    o.glow.scale.set(5.2*pulse,5.2*pulse,1);
    o.glow.material.opacity=.58+.08*Math.sin(cosmicSimTime*1.6+o.pulsePhase);
   }
   if(o.corona){
    const coronaPulse=1+.035*Math.sin(cosmicSimTime*1.1+o.pulsePhase);
    o.corona.scale.set(7.4*coronaPulse,7.4*coronaPulse,1);
    o.corona.material.opacity=.24+.06*Math.sin(cosmicSimTime*1.4+o.pulsePhase);
   }
   o.mesh.rotation.y+=localDt*(.12+.05*Math.sin(cosmicSimTime*.7+phase));
   o.mesh.rotation.x=.025*Math.sin(cosmicSimTime*.41+phase);
   if(o.light)o.light.intensity=(o.luminosity?
    Math.min(22,Math.log10(1+o.luminosity)*.72):4.5)*
    (.94+.10*Math.sin(cosmicSimTime*3.4+o.pulsePhase));
  }else if(o.heatGlow){
   const remaining=Math.max(0,o.heatUntil-cosmicSimTime);
   const heat=remaining>0?Math.min(1,remaining/2.5):0;
   o.heatLevel=heat;
   o.heatGlow.material.opacity=.82*heat;
   const glowScale=3.6+1.8*heat;
   o.heatGlow.scale.set(glowScale,glowScale,1);
   if(o.mesh.material&&o.mesh.material.color){
    o.mesh.material.color.copy(o.baseColor).lerp(
     new THREE.Color(0xff3215),heat*.78
    );
   }
   if(o.light){
    o.light.color.setHex(heat>0?0xff4a18:o.color);
    o.light.intensity=heat>0?3.5*heat:0;
   }
  }

  const visualType=o.mesh.userData.visualType;
  if(visualType==="galaxy"||visualType==="nebula"||visualType==="cluster") {
   const phase=o.mesh.userData.visualPhase||0;
   const rate=visualType==="galaxy"?.035:visualType==="nebula"?.012:.006;
   o.mesh.rotation.y+=localDt*rate*(.72+.28*Math.sin(cosmicSimTime*.19+phase));
   o.mesh.rotation.z=.035*Math.sin(cosmicSimTime*.27+phase);
   const cloud=o.cloud;
   if(cloud){
    const wave=.5+.5*Math.sin(cosmicSimTime*(visualType==="nebula"?.83:.37)+phase);
    cloud.material.opacity=visualType==="nebula"?.19+.16*wave:visualType==="galaxy"?.72+.20*wave:.48+.20*wave;
    const shimmer=1+.018*Math.sin(cosmicSimTime*.61+phase);
    cloud.scale.setScalar(shimmer);
   }
  } else if(visualType==="planet") {
   o.mesh.rotation.y+=localDt*(.035+.035*Math.sin(phase+cosmicSimTime*.13));
   o.mesh.rotation.x=.012*Math.sin(cosmicSimTime*.22+phase);
   if(o.earthCloudLayer)o.earthCloudLayer.rotation.y+=localDt*.052;
  }

  if(o.light)o.light.position.copy(o.position);
 }
 updateCosmicGravity(realDt);
 updateSolarSystemBeltsDynamics(realDt);
 updateCelestialImpactEffects(realDt);
 celestialCollisionClock+=realDt;
 if(celestialCollisionClock>=.24){
  celestialCollisionClock=0;
  updateCelestialBlackHoleInteractions(.24);
  updateBeltImpacts();
  updateCelestialCollisions();
 }
}
function updateCosmicRadiationField(){
 if(!cosmicRadiationPoints)return;
 if(!aggregateMatterMode()){cosmicRadiationPoints.geometry.setAttribute("position",new THREE.Float32BufferAttribute([],3));cosmicRadiationPoints.geometry.setAttribute("color",new THREE.Float32BufferAttribute([],3));return;}
 const bins=new Map(),cell=BASE_ARENA/6;
 for(const p of particles){
  const energy=p.mass?Math.max(0,relativisticEnergy(p)):Math.max(0,p.energyJ||2*EV);
  const ix=Math.floor(p.pos.x/cell),iy=Math.floor(p.pos.y/cell),iz=Math.floor(p.pos.z/cell),key=ix+":"+iy+":"+iz;
  let b=bins.get(key);if(!b){b={x:(ix+.5)*cell,y:(iy+.5)*cell,z:(iz+.5)*cell,energy:0,photons:0,count:0};bins.set(key,b);}b.energy+=energy;if(p.type==="photon")b.photons++;b.count++;
 }
 const positions=[],colors=[],sizes=[];let peakT=0,totalPhotons=0;
 const volume=cell*cell*cell;
 for(const b of bins.values()){
  const temp=Math.pow(Math.max(0,b.energy)/(RADIATION_CONSTANT*volume),.25);peakT=Math.max(peakT,temp);totalPhotons+=b.photons;
  positions.push(b.x/BASE_ARENA*1.2,b.y/BASE_ARENA*1.2,b.z/BASE_ARENA*1.2);
  const color=new THREE.Color().setHSL(Math.max(0,Math.min(.62,.62-Math.log10(1+temp)*.08)),.9,.45+Math.min(.25,Math.log10(1+b.count)*.06));colors.push(color.r,color.g,color.b);
 }
 const geo=cosmicRadiationPoints.geometry;geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));geo.computeBoundingSphere();
 cosmicRadiationPoints.material.size=.025+Math.min(.11,Math.log10(1+totalPhotons)*.025);
 const info=document.getElementById("cosmicInfo");if(info)info.textContent=tr("radiationFieldInfo").replace("{particles}",String(particles.length)).replace("{photons}",String(totalPhotons)).replace("{temperature}",peakT?peakT.toExponential(2):"0");
}

function toggleArenaBoundary(){arenaBoundaryVisible=!arenaBoundaryVisible;arenaBoundaryGroup.visible=arenaBoundaryVisible;document.getElementById("cubeButton").textContent=tr(arenaBoundaryVisible?"cubeOn":"cubeOff")}
function toggleHorizons(){
 // Horizons are deliberately not rendered anywhere. Keep the compact black-hole
 // cores visible as object markers; all legacy horizon meshes remain detached.
 horizonsVisible=true;
 for(const bh of blackHoles){
  bh.core.visible=true;
  if(bh.horizon){bh.horizon.visible=false;bh.horizon.material.transparent=true;bh.horizon.material.opacity=0;bh.horizon.material.depthWrite=false;bh.horizon.parent?.remove(bh.horizon);}
 }
 for(const body of cosmicObjects){if(body.horizon){body.horizon.visible=false;body.horizon.parent?.remove(body.horizon);}}
 if(spacetime4DBHMarkers)spacetime4DBHMarkers.visible=true;
 if(spacetime4DBHHorizons){spacetime4DBHHorizons.visible=false;spacetime4DBHHorizons.material.transparent=true;spacetime4DBHHorizons.material.opacity=0;spacetime4DBHHorizons.count=0;}
 const button=document.getElementById("horizonButton");if(button)button.remove();
}


function clearResidualParticles(){
 particles.slice().forEach(removeParticle);
 updateParticleCount();updateSelectedReadout();refreshObjectList();
 setStatus(tr("residualParticlesCleared"));
}

function toggleSpacetimeGrid(){
 spacetimeGridVisible=!spacetimeGridVisible;
 if(spacetimeGrid)spacetimeGrid.visible=spacetimeGridVisible&&!spacetime4DMode;
 for(const layer of spacetime4DGridLayers)layer.visible=spacetimeGridVisible;
 if(spacetime4DGridRibs)spacetime4DGridRibs.visible=spacetimeGridVisible;
 if(spacetime4DBoundary)spacetime4DBoundary.visible=spacetimeGridVisible;
 for(const label of spacetime4DLabels)label.visible=spacetimeGridVisible;
 document.getElementById("gridButton").textContent=tr(spacetimeGridVisible?"gridOn":"gridOff");
}
function toggleCMB(){
 cmbVisible=!cmbVisible;
 if(cmbGroup)cmbGroup.visible=cmbVisible&&!spacetime4DMode;
 if(spacetime4DCMB)spacetime4DCMB.visible=cmbVisible&&spacetime4DMode;
 document.getElementById("cmbButton").textContent=tr(cmbVisible?"cmbOn":"cmbOff");
}

// -----------------------------------------------------------------------------
// 4D SPACETIME VIEW: the exact same 3D lattice continued along a fourth axis.
// Each temporal slice reuses the 3D grid topology; corresponding lattice nodes
// are joined through time, producing a continuous projected hyper-volume.
function createSpacetime4D(){
 spacetime4DGroup=new THREE.Group();
 scene.add(spacetime4DGroup);
 spacetime4DGridLayers=[];
 const base=spacetimeGrid?.userData?.basePositions||new Float32Array();
 const slices=[-1,-.8,-.6,-.4,-.2,.2,.4,.6,.8,1];
 // Each temporal slice is a complete copy of the exact same 3D lattice.
 // Geometry buffers are allocated once and updated in place for performance.
 for(const tau of slices){
  const geometry=new THREE.BufferGeometry();
  const attr=new THREE.BufferAttribute(new Float32Array(base.length),3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position",attr);
  geometry.setDrawRange(0,base.length/3);
  const material=new THREE.LineBasicMaterial({
   color:tau<0?0x4f9bd1:0x9b79ff,
   transparent:true,opacity:.22,depthWrite:false
  });
  const layer=new THREE.LineSegments(geometry,material);
  layer.userData.tau=tau;
  spacetime4DGridLayers.push(layer);
  spacetime4DGroup.add(layer);layer.visible=spacetimeGridVisible;
 }
 // Connect the same eight outer lattice corners through the fourth dimension.
 spacetime4DGridRibs=new THREE.LineSegments(
  new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({color:0x9aa8b5,transparent:true,opacity:.30,depthWrite:false})
 );
 spacetime4DGroup.add(spacetime4DGridRibs);spacetime4DGridRibs.visible=spacetimeGridVisible;
 // Three spatial cube outlines and their temporal edges form the projected tesseract frame.
 spacetime4DBoundary=new THREE.LineSegments(
  new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({color:0xffcc00,transparent:true,opacity:.78,depthWrite:false})
 );
 spacetime4DGroup.add(spacetime4DBoundary);spacetime4DBoundary.visible=spacetimeGridVisible;
 spacetime4DLabels=[];
 const makeTimeLabel=(label,color)=>{
  const c=document.createElement("canvas");c.width=512;c.height=128;
  const ctx=c.getContext("2d");ctx.clearRect(0,0,512,128);
  ctx.font="bold 54px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=18;ctx.fillText(label,256,64);
  const tex=new THREE.CanvasTexture(c);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  sprite.scale.set(.78,.195,1);sprite.visible=spacetimeGridVisible;spacetime4DGroup.add(sprite);spacetime4DLabels.push(sprite);
 };
 makeTimeLabel(lang==="fr"?"PASSÉ":"PAST","#69baff");
 makeTimeLabel(lang==="fr"?"PRÉSENT":"PRESENT","#d9ccf5");
 makeTimeLabel(lang==="fr"?"FUTUR":"FUTURE","#b59aff");
 const worldGeo=new THREE.BufferGeometry();
 const worldCapacity=(MAX_PARTICLES+64+MAX_CELESTIAL_OBJECTS)*48;
 worldGeo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(worldCapacity*3),3).setUsage(THREE.DynamicDrawUsage));
 worldGeo.setAttribute("color",new THREE.BufferAttribute(new Float32Array(worldCapacity*3),3).setUsage(THREE.DynamicDrawUsage));
 worldGeo.setDrawRange(0,0);
 spacetime4DLines=new THREE.LineSegments(worldGeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.95,depthWrite:false}));
 spacetime4DGroup.add(spacetime4DLines);
 // Current 4D positions are actual volumetric markers, not just abstract lines.
 const particleMarkerGeo=new THREE.SphereGeometry(1,10,8);
 const bhMarkerGeo=new THREE.SphereGeometry(1,10,8);
 const temporalCopies=9;
 // One GPU instanced sphere per temporal copy: the actual object is repeated
 // along the time axis without creating hundreds of independent draw calls.
 spacetime4DParticleMarkers=new THREE.InstancedMesh(particleMarkerGeo,new THREE.MeshBasicMaterial({color:0xffffff}),MAX_PARTICLES*temporalCopies);
 spacetime4DBHMarkers=new THREE.InstancedMesh(bhMarkerGeo,new THREE.MeshBasicMaterial({color:0x030207}),64*temporalCopies);
 spacetime4DBHHorizons=new THREE.InstancedMesh(bhMarkerGeo,new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,depthWrite:false}),64*temporalCopies);spacetime4DBHHorizons.visible=false;
 spacetime4DCelestialMarkers=new THREE.InstancedMesh(new THREE.SphereGeometry(1,14,10),new THREE.MeshBasicMaterial({color:0xffffff}),MAX_CELESTIAL_OBJECTS*temporalCopies);
 for(const mesh of [spacetime4DParticleMarkers,spacetime4DBHMarkers,spacetime4DBHHorizons,spacetime4DCelestialMarkers]){mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;}
 spacetime4DGroup.add(spacetime4DParticleMarkers,spacetime4DBHMarkers,spacetime4DBHHorizons,spacetime4DCelestialMarkers);
 const arrowGeo=new THREE.ConeGeometry(.045,.16,7);
 spacetime4DParticleArrows=new THREE.InstancedMesh(arrowGeo,new THREE.MeshBasicMaterial({color:0xffd77b}),MAX_PARTICLES+MAX_CELESTIAL_OBJECTS);
 spacetime4DBHArrows=new THREE.InstancedMesh(new THREE.ConeGeometry(.085,.28,9),new THREE.MeshBasicMaterial({color:0xc39aff}),64);
 spacetime4DParticleArrows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);spacetime4DBHArrows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 spacetime4DParticleArrows.count=0;spacetime4DBHArrows.count=0;
 spacetime4DParticleArrows.frustumCulled=false;spacetime4DBHArrows.frustumCulled=false;
 spacetime4DGroup.add(spacetime4DParticleArrows,spacetime4DBHArrows);
 // Reutilise la meme carte anisotrope du CMB dans la representation 4D.
 // La surface de derniere diffusion est placee sur la tranche temporelle passee.
 if(cmbShell){
  spacetime4DCMB=new THREE.Mesh(cmbShell.geometry,cmbShell.material.clone());
  spacetime4DCMB.material.transparent=true;
  spacetime4DCMB.material.opacity=.20;
  spacetime4DCMB.material.depthWrite=false;
  spacetime4DCMB.frustumCulled=false;
  spacetime4DCMB.visible=false;
  spacetime4DGroup.add(spacetime4DCMB);
 }
 spacetime4DGroup.userData={basePositions:base,slices};
 spacetime4DGroup.visible=false;
}

function updateSpacetime4D(){
 if(!spacetime4DLines||!spacetime4DGroup||!spacetimeGrid)return;
 const base=spacetime4DGroup.userData.basePositions;
 const timeAxis=new THREE.Vector3(.62,.48,.62).normalize();
 const timeDepth=3.25,compression=cosmicModeActive?1:1/Math.pow(Math.max(1,scaleFactor),.12);
 const project=(x,y,z,tau)=>({
  x:x*compression+timeAxis.x*tau*timeDepth,
  y:y*compression+timeAxis.y*tau*timeDepth,
  z:z*compression+timeAxis.z*tau*timeDepth
 });
 spacetime4DGroup.scale.setScalar(cosmicModeActive?1:Math.max(1,scaleFactor));
 if(spacetime4DLabels.length===3){
  [-1,0,1].forEach((tau,i)=>{
   const q=project(0,BASE_ARENA*1.65,0,tau);
   spacetime4DLabels[i].position.set(q.x,q.y,q.z);
  });
 }
 // Le CMB est represente sur la tranche passee tau = -1. Le cone reste invisible.
 if(spacetime4DCMB){
  const cmbPast=project(0,0,0,-1);
  spacetime4DCMB.position.set(cmbPast.x,cmbPast.y,cmbPast.z);
  spacetime4DCMB.visible=cmbVisible&&spacetime4DMode;
 }
 // Rebuild each time slice from the original lattice and the black-hole
 // positions extrapolated to that time. The 3D topology and spacing are unchanged.
 const deformInto=(x,y,z,tau,out)=>{
  let dx=0,dy=0,dz=0;
  for(const bh of blackHoles){
   const vel=bh.velocity||zeroVector,dt=tau*.12*TIME_SCALE;
   const bx=bh.position.x+vel.x*dt,by=bh.position.y+vel.y*dt,bz=bh.position.z+vel.z*dt;
   const vx=bx-x,vy=by-y,vz=bz-z,r=Math.sqrt(vx*vx+vy*vy+vz*vz)+.035;
   const strength=Math.min(.85,bh.visualRadius*.82/(r+.04));
   const ux=vx/r,uy=vy/r,uz=vz/r;
   const tx=bh.axis.y*uz-bh.axis.z*uy,ty=bh.axis.z*ux-bh.axis.x*uz,tz=bh.axis.x*uy-bh.axis.y*ux;
   const twist=strength*bh.spin*.22;
   dx+=ux*strength+tx*twist;dy+=uy*strength+ty*twist;dz+=uz*strength+tz*twist;
  }
  out[0]=x+dx;out[1]=y+dy;out[2]=z+dz;
 };
 const deform=(x,y,z,tau)=>{const out=[0,0,0];deformInto(x,y,z,tau,out);return out;};
 const extent=BASE_ARENA*1.35;
 const scratch=new Float64Array(3);
 for(const layer of spacetime4DGridLayers){
  const tau=layer.userData.tau,arr=layer.geometry.attributes.position.array;
  const sx=timeAxis.x*tau*timeDepth,sy=timeAxis.y*tau*timeDepth,sz=timeAxis.z*tau*timeDepth;
  for(let i=0;i<base.length;i+=3){
   deformInto(base[i],base[i+1],base[i+2],tau,scratch);
   arr[i]=scratch[0]*compression+sx;
   arr[i+1]=scratch[1]*compression+sy;
   arr[i+2]=scratch[2]*compression+sz;
  }
  layer.geometry.attributes.position.needsUpdate=true;
  layer.geometry.computeBoundingSphere();
 }
 // Temporal ribs: the eight corresponding outer corners are carried through
 // all intermediate tau values, making the grid a continuous 4D world-tube.
 const ribPos=[],corners=[];
 for(const x of [-extent,extent])for(const y of [-extent,extent])for(const z of [-extent,extent])corners.push([x,y,z]);
 const ribTimes=[-1,-.75,-.5,-.25,0,.25,.5,.75,1];
 for(const c of corners){
  for(let k=0;k<ribTimes.length-1;k++){
   const a=deform(c[0],c[1],c[2],ribTimes[k]),b=deform(c[0],c[1],c[2],ribTimes[k+1]);
   const pa=project(...a,ribTimes[k]),pb=project(...b,ribTimes[k+1]);
   ribPos.push(pa.x,pa.y,pa.z,pb.x,pb.y,pb.z);
  }
 }
 // Reutilise le buffer existant au lieu de recreer une geometrie a chaque mise a jour.
 const ribGeometry=spacetime4DGridRibs.geometry;
 let ribAttribute=ribGeometry.getAttribute("position");
 if(!ribAttribute||ribAttribute.array.length<ribPos.length){
  ribAttribute=new THREE.BufferAttribute(new Float32Array(ribPos.length),3).setUsage(THREE.DynamicDrawUsage);
  ribGeometry.setAttribute("position",ribAttribute);
 }
 ribAttribute.array.set(ribPos);
 ribAttribute.needsUpdate=true;
 ribGeometry.setDrawRange(0,ribPos.length/3);
 ribGeometry.computeBoundingSphere();

 // The visible frame is the projected tesseract: three cube outlines plus
 // temporal edges joining their matching corners. No light-cone surface is drawn.
 const boundaryPos=[],half=BASE_ARENA/2,cubeCorners=[];
 for(const x of [-half,half])for(const y of [-half,half])for(const z of [-half,half])cubeCorners.push([x,y,z]);
 const edgePairs=[];
 for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){
  const a=cubeCorners[i],b=cubeCorners[j];
  if((Number(a[0]!==b[0])+Number(a[1]!==b[1])+Number(a[2]!==b[2]))===1)edgePairs.push([a,b]);
 }
 for(const tau of [-1,0,1])for(const [a,b] of edgePairs){
  const da=deform(...a,tau),db=deform(...b,tau),pa=project(...da,tau),pb=project(...db,tau);
  boundaryPos.push(pa.x,pa.y,pa.z,pb.x,pb.y,pb.z);
 }
 for(const c of cubeCorners){
  const a=deform(...c,-1),b=deform(...c,1),pa=project(...a,-1),pb=project(...b,1);
  boundaryPos.push(pa.x,pa.y,pa.z,pb.x,pb.y,pb.z);
 }
 // Mise a jour en place du buffer de la frontiere 4D.
 const boundaryGeometry=spacetime4DBoundary.geometry;
 let boundaryAttribute=boundaryGeometry.getAttribute("position");
 if(!boundaryAttribute||boundaryAttribute.array.length<boundaryPos.length){
  boundaryAttribute=new THREE.BufferAttribute(new Float32Array(boundaryPos.length),3).setUsage(THREE.DynamicDrawUsage);
  boundaryGeometry.setAttribute("position",boundaryAttribute);
 }
 boundaryAttribute.array.set(boundaryPos);
 boundaryAttribute.needsUpdate=true;
 boundaryGeometry.setDrawRange(0,boundaryPos.length/3);
 boundaryGeometry.computeBoundingSphere();

 // Each object is literally repeated at successive temporal coordinates.
 // Past copies use recorded positions; future copies follow the current tangent
 // while remaining inside the causal light-speed limit. No random 3D scatter is added.
 const pa=spacetime4DLines.geometry.attributes.position.array;
 const ca=spacetime4DLines.geometry.attributes.color.array;
 let vertex=0,particleCount=0,bhCount=0,celestialCount=0,particleArrowCount=0,bhArrowCount=0;
 const put=(q,c)=>{const k=vertex*3;pa[k]=q.x;pa[k+1]=q.y;pa[k+2]=q.z;ca[k]=c[0];ca[k+1]=c[1];ca[k+2]=c[2];vertex++;};
 const direction=new THREE.Vector3(),quat=new THREE.Quaternion(),matrix=new THREE.Matrix4();
 const up=new THREE.Vector3(0,1,0),identity=new THREE.Quaternion(),instancePosition=new THREE.Vector3(),instanceScale=new THREE.Vector3();
 const tauSamples=[-1,-.75,-.5,-.25,0,.25,.5,.75,1];
 const coneWidth=2.05,maxPast=12;
 const samplePosition=(obj,tau,beta,dirX,dirY,dirZ)=>{
  if(tau<0&&obj.pastSamples&&obj.pastSamples.length>1){
   const h=obj.pastSamples,earliestTau=-Math.min(1,(h.length-1)/3);
   const f=Math.max(0,Math.min(h.length-1,((tau-earliestTau)/(0-earliestTau))*(h.length-1)));
   const lo=Math.max(0,Math.min(h.length-1,Math.floor(f))),hi=Math.min(h.length-1,lo+1),mix=Math.max(0,Math.min(1,f-lo));
   const a=h[lo].pos||h[lo],b=h[hi].pos||h[hi];
   return {x:a.x+(b.x-a.x)*mix,y:a.y+(b.y-a.y)*mix,z:a.z+(b.z-a.z)*mix};
  }
  const futureTau=Math.max(0,tau)*spacetimeFutureExtent;
  return {x:obj.pos.x+dirX*coneWidth*beta*futureTau,y:obj.pos.y+dirY*coneWidth*beta*futureTau,z:obj.pos.z+dirZ*coneWidth*beta*futureTau};
 };
 const addInstance=(mesh,index,q,r,color)=>{
  matrix.compose(instancePosition.set(q.x,q.y,q.z),identity,instanceScale.set(r,r,r));
  mesh.setMatrixAt(index,matrix);
  if(color&&mesh.setColorAt)mesh.setColorAt(index,new THREE.Color(color));
 };
 const addArrow=(mesh,index,q,dir,size)=>{direction.copy(dir);if(direction.lengthSq()<1e-14)direction.set(timeAxis.x,timeAxis.y,timeAxis.z);direction.normalize();quat.setFromUnitVectors(up,direction);matrix.compose(new THREE.Vector3(q.x,q.y,q.z),quat,new THREE.Vector3(size,size,size));mesh.setMatrixAt(index,matrix);};
 const objects=[];
 if(!aggregateMatterMode())for(const p of particles)objects.push({pos:p.pos,vel:p.vel,type:p.type,isBH:false,isCosmic:false,history:p.history||[],createdAt:p.createdAt??0,radius:Math.max(.018,p.visualRadius||.025),color:p.mesh.material.color.getHex()});
 for(const bh of blackHoles){
  const hist=cosmicModeActive?(bh.history||[]).map(h=>({pos:h.pos.clone().multiplyScalar(cosmicScale),time:h.time})):(bh.history||[]);
  objects.push({pos:cosmicModeActive?bh.position.clone().multiplyScalar(cosmicScale):bh.position,vel:cosmicModeActive?(bh.velocity||zeroVector).clone().multiplyScalar(cosmicScale):(bh.velocity||zeroVector),type:"blackHole",isBH:true,isCosmic:false,history:hist,createdAt:bh.createdAt??0,radius:Math.max(1e-30,bh.visualRadius||.1),color:0x050308});
 }
 for(const body of cosmicObjects)objects.push({pos:body.position,vel:body.velocity,type:body.key,isBH:false,isCosmic:true,history:body.history||[],createdAt:body.createdAt??0,radius:Math.max(1e-30,body.displayRadius||.02),color:body.color});
 const pastColor=[.31,.61,.82],nowColor=[1,.80,.0],futureColor=[.61,.48,.95];
 for(const obj of objects){
  obj.pastSamples=(obj.history||[]).slice(-maxPast);
  const vel=obj.vel||zeroVector,speed=Math.hypot(vel.x,vel.y,vel.z),isPhoton=obj.type==="photon";
  const beta=isPhoton?1:Math.min(.999999,Math.max(0,speed/C));
  const inv=speed>1e-12?1/speed:0,dirX=vel.x*inv,dirY=vel.y*inv,dirZ=vel.z*inv;
  let previous=null;
  // Connect the actual temporal copies into one continuous worldline.
  for(let i=0;i<tauSamples.length;i++){
   const tau=tauSamples[i],effectiveTau=tau<0?tau:tau*spacetimeFutureExtent;
   const availablePast=obj.pastSamples?obj.pastSamples.length:0;
   const earliestPastTau=-Math.min(1,Math.max(0,availablePast-1)/3);
   if(tau<0&&(availablePast<2||tau<earliestPastTau-1e-6)){previous=null;continue;}
   const sample=samplePosition(obj,tau,beta,dirX,dirY,dirZ);
   const q=project(sample.x,sample.y,sample.z,effectiveTau);
   const color=tau<-.001?(obj.isBH?[.65,.43,.83]:pastColor):tau===0?nowColor:futureColor;
   if(previous) {put(previous,color);put(q,color);} previous=q;
   if(obj.isBH){
    if(bhCount<64*9){const idx=bhCount;addInstance(spacetime4DBHMarkers,idx,q,obj.radius*.94,0x08060c);bhCount++;}
   }else if(obj.isCosmic){
    if(celestialCount<MAX_CELESTIAL_OBJECTS*9){addInstance(spacetime4DCelestialMarkers,celestialCount++,q,obj.radius,obj.color);}
   }else if(particleCount<MAX_PARTICLES*9){addInstance(spacetime4DParticleMarkers,particleCount++,q,obj.radius,obj.color);}
  }
  const present=project(obj.pos.x,obj.pos.y,obj.pos.z,0);
  const futureTau=spacetimeFutureExtent;
  const future=project(obj.pos.x+dirX*coneWidth*beta*futureTau,obj.pos.y+dirY*coneWidth*beta*futureTau,obj.pos.z+dirZ*coneWidth*beta*futureTau,futureTau);
  const tangent=new THREE.Vector3(dirX*coneWidth*beta+timeAxis.x*timeDepth,dirY*coneWidth*beta+timeAxis.y*timeDepth,dirZ*coneWidth*beta+timeAxis.z*timeDepth);
  if(obj.isBH){if(bhArrowCount<64)addArrow(spacetime4DBHArrows,bhArrowCount++,future,tangent,.95);}
  else if(!obj.isCosmic&&particleArrowCount<MAX_PARTICLES)addArrow(spacetime4DParticleArrows,particleArrowCount++,future,tangent,.72);
 }
 spacetime4DParticleMarkers.count=particleCount;spacetime4DBHMarkers.count=bhCount;spacetime4DBHHorizons.count=0;spacetime4DCelestialMarkers.count=celestialCount;
 spacetime4DParticleMarkers.instanceMatrix.needsUpdate=true;spacetime4DBHMarkers.instanceMatrix.needsUpdate=true;spacetime4DBHHorizons.instanceMatrix.needsUpdate=true;spacetime4DCelestialMarkers.instanceMatrix.needsUpdate=true;
 if(spacetime4DParticleMarkers.instanceColor)spacetime4DParticleMarkers.instanceColor.needsUpdate=true;
 if(spacetime4DCelestialMarkers.instanceColor)spacetime4DCelestialMarkers.instanceColor.needsUpdate=true;
 spacetime4DParticleArrows.count=particleArrowCount;spacetime4DBHArrows.count=bhArrowCount;
 spacetime4DParticleArrows.visible=timeArrowsVisible;spacetime4DBHArrows.visible=timeArrowsVisible;
 spacetime4DParticleMarkers.instanceMatrix.needsUpdate=true;spacetime4DBHMarkers.instanceMatrix.needsUpdate=true;spacetime4DBHHorizons.instanceMatrix.needsUpdate=true;
 spacetime4DParticleArrows.instanceMatrix.needsUpdate=true;spacetime4DBHArrows.instanceMatrix.needsUpdate=true;
 spacetime4DLines.geometry.attributes.position.needsUpdate=true;
 spacetime4DLines.geometry.attributes.color.needsUpdate=true;
 spacetime4DLines.geometry.setDrawRange(0,vertex);
 spacetime4DLines.geometry.computeBoundingSphere();
}

function fourDButtonText(){return tr(spacetime4DMode?"fourDOn":"fourDOff");}
function updateTimeArrowsButton(){
 const el=document.getElementById("timeArrowsButton");
 if(!el)return;
 el.textContent=tr(timeArrowsVisible?"timeArrowsOn":"timeArrowsOff");
}
function toggleTimeArrows(){
 timeArrowsVisible=!timeArrowsVisible;
 if(spacetime4DParticleArrows)spacetime4DParticleArrows.visible=timeArrowsVisible;
 if(spacetime4DBHArrows)spacetime4DBHArrows.visible=timeArrowsVisible;
 updateTimeArrowsButton();
}
function toggleSpacetime4D(){
 const activating=!spacetime4DMode;
 if(activating&&particles.length===0)populateInitialParticles();
 spacetime4DMode=activating;
 if(spacetime4DGroup)spacetime4DGroup.visible=spacetime4DMode;
 if(spacetimeGrid)spacetimeGrid.visible=spacetimeGridVisible&&!spacetime4DMode;
 // The present 3D universe remains visible: 4D extends its grid instead of replacing it.
 if(arenaGroup)arenaGroup.visible=!cosmicModeActive;
 if(arenaBoundaryGroup)arenaBoundaryGroup.visible=spacetime4DMode||cosmicModeActive?false:arenaBoundaryVisible;
 if(particleGroup)particleGroup.visible=!spacetime4DMode&&cosmicObjects.length===0;
 if(mediatorGroup)mediatorGroup.visible=!spacetime4DMode;
 if(cosmicGroup)cosmicGroup.visible=cosmicModeActive&&!spacetime4DMode;
 if(cmbGroup)cmbGroup.visible=cmbVisible&&!spacetime4DMode;
 if(spacetime4DCMB)spacetime4DCMB.visible=cmbVisible&&spacetime4DMode;
 document.getElementById("fourDButton").textContent=fourDButtonText();
 document.getElementById("hudMode").textContent=spacetime4DMode?tr("fourDHud"):tr("hudMode");
 if(spacetime4DMode)updateSpacetime4D();
}
function updateCosmicEpochLabel(){
 const el=document.getElementById("cosmicEpoch");
 if(!el)return;
 const labels={
  fr:{inflation:"INFLATION",radiation:"ÈRE DU RAYONNEMENT",matter:"ÈRE DE LA MATIÈRE",darkEnergy:"ÈRE DE L'ÉNERGIE SOMBRE",expansionPaused:"EXPANSION EN PAUSE"},
  en:{inflation:"INFLATION",radiation:"RADIATION ERA",matter:"MATTER ERA",darkEnergy:"DARK-ENERGY ERA",expansionPaused:"EXPANSION PAUSED"}
 };
 el.textContent=(labels[lang]||labels.en)[cosmicEpoch]||(labels.en[cosmicEpoch]||cosmicEpoch.toUpperCase());
}

// -----------------------------------------------------------------------------
// REPRODUCIBLE EXPERIMENT RECORDS
// -----------------------------------------------------------------------------
function applyExperimentSeed() {
  const input = document.getElementById("experimentSeed");
  const value = Number(input?.value);
  try {
    seedExperiment(value);
    physicsAccumulator = 0;
    resetExperiment();
    setStatus(tr("seedApplied").replace("{seed}",String(experimentSeed)));
    input?.removeAttribute("aria-invalid");
  } catch (error) {
    setStatus(error.message);
    if (input) input.setAttribute("aria-invalid", "true");
  }
}
function exportExperimentRecord() {
  const record = {
    format: "ARRCC-experiment-record",
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    application: {
      title: document.title,
      modelVersion: "2026-12-28-experimental-lab",
      scientificScope: "Reduced-order educational visualization; not a validated hydrocode, N-body ephemeris, QCD solver, molecular-dynamics engine, or biological restoration model."
    },
    reproducibility: {
      seed: experimentSeed,
      randomState: randomState >>> 0,
      physicsStepSeconds: PHYSICS_STEP_SECONDS,
      note: "The same seed and same ordered user actions reproduce seeded random choices. Exact replay also requires the same code version, browser/runtime and action sequence."
    },
    run: {
      running, simulationTime: cosmicObjects.length?cosmicSimTime:simTime, particleSimulationTime:simTime, cosmicSimulationTime:cosmicSimTime, timeRate, expansionEnabled, cosmicEpoch,
      particles: particles.map(p => ({
        id: p.id, type: p.type, massKg: p.mass, chargeC: p.charge,
        positionM: p.pos.toArray(), velocityMPerS: p.vel.toArray(), radiusM: p.spec.radius
      })),
      blackHoles: blackHoles.map(b => ({
        id: b.id, massKg: b.mass, spin: b.spin, positionM: b.position.toArray()
      })),
      celestialBodies: cosmicObjects.map(o => ({
        id: o.id, name: o.name, category: o.category, massKg: o.mass, radiusM: o.radius,
        positionM: o.position?.toArray?.() || null, velocityMPerS: o.velocity?.toArray?.() || null
      }))
    },
    molecularWorkspace: {
      zones: arrccZones.map(z => ({
        id: z.id, label: z.label, damaged: !!z.damaged, repairing: !!z.repairing,
        atomCount: z.atoms.length, worldPosition: z.frame.position.toArray()
      })),
      limitation: "The molecular workspace animates predefined reference coordinates; it does not solve molecular dynamics or biological repair."
    }
  };
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "arrcc-experiment-" + experimentSeed + "-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setStatus(tr("recordExported").replace("{seed}",String(experimentSeed)).replace("{particles}",String(particles.length)).replace("{bodies}",String(cosmicObjects.length)));
}

// -----------------------------------------------------------------------------
// UI / EXPERIMENT CONTROL
// -----------------------------------------------------------------------------
function updateStateText(){
 document.getElementById("runState").textContent=running?tr("running"):tr("paused");
 document.getElementById("pauseButton").textContent=running?tr("pause"):tr("resume");
 document.getElementById("expandButton").textContent=expansionEnabled?tr("expOn"):tr("expOff");
}
function startSimulation(){
 document.getElementById("overlay").classList.add("hidden");
 document.getElementById("pauseButton").disabled=false;
 running=true;updateStateText();setStatus(tr("running"));
}
function togglePause(){
 // The pause control is inactive while the start/reset overlay is displayed.
 if(!document.getElementById("overlay").classList.contains("hidden"))return;
 running=!running;physicsAccumulator=0;updateStateText();setStatus(running?tr("running"):tr("paused"));
}
function toggleExpansion(){
 expansionEnabled=!expansionEnabled;updateStateText();setStatus(expansionEnabled?tr("expansionOn"):tr("expansionOff"));
}
function resetExperiment(){
 spacetimeFutureExtent=1;
 particles.slice().forEach(removeParticle);
 blackHoles.slice().forEach(removeBlackHole);
 cosmicObjects.slice().forEach(disposeCelestialBody);
 cosmicObjects=[];
 for(const effect of celestialImpactEffects){
  cosmicGroup.remove(effect.group);
  effect.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
 }
 celestialImpactEffects=[];
 celestialCollisionClock=0;
 updateCosmicMode();
 clearMediators();
 clearGravitationalWaves();
 simTime=0;cosmicSimTime=0;scaleFactor=1;hubbleFlowC=0;document.getElementById("hubbleFlowValue").textContent="0.00 c";selectedParticle=null;selectedBlackHole=null;selectedCosmicObject=null;running=false;
 document.getElementById("pauseButton").disabled=true;
 if(spacetime4DMode){spacetime4DMode=false;if(spacetime4DGroup)spacetime4DGroup.visible=false;if(arenaGroup)arenaGroup.visible=!cosmicModeActive;if(particleGroup)particleGroup.visible=true;if(mediatorGroup)mediatorGroup.visible=true;if(cosmicGroup)cosmicGroup.visible=cosmicModeActive;document.getElementById("fourDButton").textContent=fourDButtonText();document.getElementById("hudMode").textContent=tr("hudMode");}
 showSelectionEditor();
 document.getElementById("overlay").classList.remove("hidden");
 document.getElementById("simTime").textContent="0.000 s";
 document.getElementById("scaleFactor").textContent="1.000×";
 document.getElementById("hudScale").textContent="1.000×";
 document.getElementById("arenaSize").textContent=BASE_ARENA.toFixed(2)+" m";
 seedExperiment(experimentSeed);physicsAccumulator=0;
 initializeDefaultSolarSystem();updateParticleCount();updateSelectedReadout();updateStateText();updateTimeArrowsButton();refreshObjectList();setStatus(tr("resetDone"));
}


// -----------------------------------------------------------------------------
// ARRCC MOLECULAR WORKSPACE — multi-zone, world-anchored demonstration model
// This is a geometric demonstration, NOT a molecular-dynamics solver.
// -----------------------------------------------------------------------------
let arrccMolecularGroup = null;
let arrccZones = [];
let arrccZoneSerial = 0;

const ARRCC_DEMO_FRAGMENT = {
  label: "Fragment moléculaire pédagogique",
  // Illustrative atom coordinates in local nanometre-like display units.
  atoms: [
    {el:"C", p:[-0.18,0.00,0.00], color:0x777b83, r:0.075},
    {el:"N", p:[-0.06,0.12,0.02], color:0x477fdf, r:0.068},
    {el:"C", p:[0.08,0.06,0.04], color:0x777b83, r:0.075},
    {el:"O", p:[0.20,0.15,0.04], color:0xe34e59, r:0.064},
    {el:"C", p:[0.10,-0.10,-0.04], color:0x777b83, r:0.075},
    {el:"O", p:[0.22,-0.18,-0.04], color:0xe34e59, r:0.064},
    {el:"H", p:[-0.25,0.08,0.04], color:0xd9dce2, r:0.035},
    {el:"H", p:[-0.08,0.22,0.08], color:0xd9dce2, r:0.035},
    {el:"H", p:[0.02,-0.17,-0.10], color:0xd9dce2, r:0.035}
  ],
  bonds: [[0,1],[0,6],[1,2],[1,7],[2,3],[2,4],[4,5],[4,8]]
};

function ensureVultaMolecularGroup(){
  if(!arrccMolecularGroup){arrccMolecularGroup=new THREE.Group();arrccMolecularGroup.name="ARRCC molecular reconstruction zones";scene.add(arrccMolecularGroup);}
  return arrccMolecularGroup;
}
function makeVultaBond(parent,a,b){
  const delta=new THREE.Vector3().subVectors(b,a),length=delta.length();
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,1,8),new THREE.MeshStandardMaterial({color:0xb8b8c2,roughness:.48,metalness:.12}));
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  mesh.scale.y=length;
  parent.add(mesh);
  return mesh;
}
function createVultaZone(worldPosition,label,labelKey=null){
  ensureVultaMolecularGroup();
  const id="VZ-"+(++arrccZoneSerial).toString().padStart(3,"0");
  const frame=new THREE.Group();frame.name=id+" world-anchored local frame";frame.position.copy(worldPosition);
  // Local coordinates remain attached to this frame; camera orbit/zoom never rewrites them.
  const axes=new THREE.AxesHelper(.34);axes.material.depthTest=false;axes.renderOrder=5;frame.add(axes);
  const zoneData={id,label:label||tr("molecularZone"),labelKey:labelKey||null,frame,atoms:[],bonds:[],reference:[],damaged:false,repairProgress:1,repairing:false};
  const atomRoot=new THREE.Group();frame.add(atomRoot);
  ARRCC_DEMO_FRAGMENT.atoms.forEach((a,index)=>{
    const ref=new THREE.Vector3(...a.p);
    zoneData.reference.push(ref.clone());
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(a.r,20,14),new THREE.MeshStandardMaterial({color:a.color,roughness:.34,metalness:.08,emissive:a.color,emissiveIntensity:.035}));
    mesh.position.copy(ref);mesh.userData.arrccAtomIndex=index;mesh.userData.element=a.el;atomRoot.add(mesh);
    zoneData.atoms.push(mesh);
  });
  for(const [a,b] of ARRCC_DEMO_FRAGMENT.bonds)zoneData.bonds.push(makeVultaBond(atomRoot,zoneData.atoms[a].position,zoneData.atoms[b].position));
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.43,.006,6,64),new THREE.MeshBasicMaterial({color:0x8c7bb1,transparent:true,opacity:.65}));
  ring.rotation.x=Math.PI/2;frame.add(ring);
  const marker=new THREE.Mesh(new THREE.SphereGeometry(.025,12,8),new THREE.MeshBasicMaterial({color:0xc9b7ef}));
  marker.position.set(0,.47,0);frame.add(marker);
  arrccMolecularGroup.add(frame);zoneData.atomRoot=atomRoot;zoneData.ring=ring;
  arrccZones.push(zoneData);
  // Demonstration damage: displace one atom from its reference coordinate.
  damageVultaZone(zoneData,3);
  updateVultaZoneUI();
  return zoneData;
}
function damageVultaZone(zone,index=3){
  if(!zone||!zone.atoms[index])return;
  const atom=zone.atoms[index];
  atom.position.add(new THREE.Vector3(.17,-.13,.11));
  atom.material.color.setHex(0xffa34f);atom.material.emissive.setHex(0x8b3b13);
  zone.damaged=true;zone.repairProgress=0;zone.repairing=false;
  updateVultaBonds(zone);
}
function updateVultaBonds(zone){
  zone.bonds.forEach((bond,i)=>{
    const [a,b]=ARRCC_DEMO_FRAGMENT.bonds[i],pa=zone.atoms[a].position,pb=zone.atoms[b].position;
    const d=new THREE.Vector3().subVectors(pb,pa),len=d.length();
    bond.position.copy(pa).add(pb).multiplyScalar(.5);
    bond.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    bond.scale.y=len;
  });
}
function startMolecularZonePlacement(){
  beginPlacement("molecularZone","fragment");
  setStatus(tr("placeZoneStatus"));
}
function addDemoMolecularZones(){
  if(arrccZones.length)clearMolecularZones();
  createVultaZone(new THREE.Vector3(-.62,.05,0),tr("zoneA"),"zoneA");
  createVultaZone(new THREE.Vector3(.62,-.05,0),tr("zoneB"),"zoneB");
  cameraFocusTarget.set(0,0,0);cameraDistance=3.1;
  document.getElementById("arrccMolecularStatus").textContent=tr("zonesDamaged");
  setStatus(tr("demoZonesCreated"));
}
function runMolecularReconstruction(){
  if(!arrccZones.length){setStatus(tr("noZonesToRestore"));return;}
  let count=0;
  for(const zone of arrccZones){
    if(!zone.damaged)continue;
    zone.startPositions=zone.atoms.map(a=>a.position.clone());
    zone.repairProgress=0;zone.repairing=true;count++;
  }
  document.getElementById("arrccMolecularStatus").textContent=count?tr("restorationSimulated"):tr("noDamage");
  setStatus(tr("zoneRestorationStarted").replace("{count}",String(count)));
}
function animateVultaMolecularReconstruction(dt){
  let active=false;
  for(const zone of arrccZones){
    if(!zone.repairing)continue;
    active=true;zone.repairProgress=Math.min(1,zone.repairProgress+dt/2.2);
    const t=zone.repairProgress*zone.repairProgress*(3-2*zone.repairProgress);
    zone.atoms.forEach((atom,i)=>atom.position.lerpVectors(zone.startPositions[i],zone.reference[i],t));
    updateVultaBonds(zone);
    if(zone.repairProgress>=1){
      zone.repairing=false;zone.damaged=false;
      zone.atoms.forEach((atom,i)=>{const a=ARRCC_DEMO_FRAGMENT.atoms[i];atom.material.color.setHex(a.color);atom.material.emissive.setHex(a.color);});
    }
  }
  if(active)updateVultaZoneUI();
  if(arrccZones.length&&arrccZones.every(z=>!z.damaged&&!z.repairing)){
    const status=document.getElementById("arrccMolecularStatus");
    if(status)status.textContent=tr("referenceRestored");
  }
}
function clearMolecularZones(){
  if(arrccMolecularGroup){
    for(const zone of arrccZones){
      arrccMolecularGroup.remove(zone.frame);
      zone.frame.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
    }
  }
  arrccZones=[];updateVultaZoneUI();
  const status=document.getElementById("arrccMolecularStatus");if(status)status.textContent=tr("pending");
}
function updateVultaZoneUI(){
  const zoneCount=document.getElementById("arrccZoneCount"),atomCount=document.getElementById("arrccAtomCount"),list=document.getElementById("arrccZoneList");
  if(!zoneCount||!atomCount||!list)return;
  const molecularStatus=document.getElementById("arrccMolecularStatus");
  if(molecularStatus){
    const repairing=arrccZones.some(z=>z.repairing),damaged=arrccZones.some(z=>z.damaged);
    molecularStatus.textContent=!arrccZones.length?tr("pending"):repairing?tr("geometricRepairing"):damaged?tr("zonesDamaged"):tr("referenceRestored");
  }
  zoneCount.textContent=String(arrccZones.length);
  atomCount.textContent=String(arrccZones.reduce((n,z)=>n+z.atoms.length,0));
  list.replaceChildren();
  arrccZones.forEach((z)=>{
    const card=document.createElement("div");card.className="arrccZone";
    if(z.labelKey)z.label=tr(z.labelKey);
    const title=document.createElement("strong");title.textContent=z.label+" · "+z.id;
    const state=document.createElement("small");state.textContent=z.repairing?tr("geometricRepairing"):z.damaged?tr("perturbedStructure"):tr("referenceGeometry");
    const pos=document.createElement("small");pos.textContent=tr("worldCoordinates")+" : "+z.frame.position.toArray().map(v=>v.toFixed(3)).join(", ");
    card.append(title,state,pos);list.appendChild(card);
  });
}

// -----------------------------------------------------------------------------
// RENDER LOOP
// -----------------------------------------------------------------------------
function animate(timestamp){
 requestAnimationFrame(animate);
 const dt=lastFrame?Math.min((timestamp-lastFrame)/1000,.05):PHYSICS_STEP_SECONDS;lastFrame=timestamp;
 if(document.hidden)return;
 animateVultaMolecularReconstruction(dt);
 objectListClock+=dt;
 const listRefreshInterval=running?1.0:2.2;
 if(objectListClock>=listRefreshInterval){refreshObjectList();objectListClock=0;}
 cosmicLabelClock+=dt;
 if(cosmicLabelClock>=.45){updateCosmicEpochLabel();cosmicLabelClock=0;}
 if(running){
   physicsAccumulator=Math.min(physicsAccumulator+dt,PHYSICS_STEP_SECONDS*MAX_PHYSICS_STEPS_PER_FRAME);
   let steps=0;
   while(physicsAccumulator>=PHYSICS_STEP_SECONDS&&steps<MAX_PHYSICS_STEPS_PER_FRAME){
     updatePhysics(PHYSICS_STEP_SECONDS);
     updateGravitationalWaves(PHYSICS_STEP_SECONDS*TIME_SCALE*timeRate);
     updateCelestialDynamics(PHYSICS_STEP_SECONDS*timeRate);
     physicsAccumulator-=PHYSICS_STEP_SECONDS;steps++;
   }
 }else{physicsAccumulator=0;}
 const displayedSimulationTime=cosmicObjects.length?cosmicSimTime:simTime;
 document.getElementById("simTime").textContent=displayedSimulationTime.toExponential(3)+" s";
 if(aggregateMatterMode()){cosmicFieldClock+=dt;if(cosmicFieldClock>=.35){updateCosmicRadiationField();cosmicFieldClock=0;}}
 if(running&&spacetime4DMode)spacetimeFutureExtent=Math.min(4.5,spacetimeFutureExtent+dt*.16);
 updateCosmicEpochLabel();
 if(spacetime4DMode){spacetime4DClock+=dt;const fourDInterval=(dt>.020?.42:.30);if(spacetime4DClock>=fourDInterval){updateSpacetime4D();spacetime4DClock=0;}}
 if(blackHoles.length){gridRefreshClock+=dt;if(gridRefreshClock>=.20){updateSpacetimeGrid();gridRefreshClock=0;}}
 if(arenaGroup){
   arenaGroup.scale.setScalar(scaleFactor);
   updateCamera();
   renderer.render(scene,camera);
 }
}
let resumeAfterVisibility = false;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    resumeAfterVisibility = running;
    if (running) { running = false; physicsAccumulator = 0; updateStateText(); }
  } else {
    lastFrame = 0; physicsAccumulator = 0;
    if (resumeAfterVisibility) { running = true; updateStateText(); }
    resumeAfterVisibility = false;
  }
});

function showLabStartupError(error){
 console.error("ARRCC 3D laboratory startup failed:",error);
 const message=tr("labStartFailed");
 const overlay=document.getElementById("overlay");
 if(overlay)overlay.classList.remove("hidden");
 const title=document.getElementById("welcomeTitle");
 const description=document.getElementById("welcomeText");
 if(title)title.textContent=tr("welcome");
 if(description)description.textContent=message;
 const status=document.getElementById("status");
 if(status)status.textContent=message;
}
function startLab(){
 const runtime=window.ARRCCLabRuntime;
 if(!runtime){showLabStartupError(new Error("Shared laboratory runtime failed to load."));return;}
 runtime.start({
  experimentId:document.documentElement.dataset.experiment||"solar-system",
  initializeEngine:init3D,
  api:{
   experimentSeed,
   seedExperiment,
   setSeedInput(value){const input=document.getElementById("experimentSeed");if(input)input.value=String(value);},
   initializeSolarSystem:initializeDefaultSolarSystem,
   refreshObjectList,
   updateMolecularWorkspace:updateVultaZoneUI,
   prepareInterface(){
    running=false;updateStateText();updateParticleCount();updateSelectedReadout();
    document.getElementById("fourDButton").textContent=fourDButtonText();
    updateTimeArrowsButton();document.getElementById("pauseButton").disabled=true;
    updateCosmicEpochLabel();
    const hubbleLabel=document.getElementById("hubbleFlowLabel");
    if(hubbleLabel)hubbleLabel.textContent=tr("hubbleFlowLabel");
   }
  },
  startRenderLoop:()=>animate(0),
  onError:showLabStartupError
 }).catch(()=>{});
}
function loadThreeLibrary(){
 if(window.THREE)return Promise.resolve();
 const sources=[
  "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js",
  "https://unpkg.com/three@0.128.0/build/three.min.js"
 ];
 return sources.reduce((attempt,src)=>attempt.catch(()=>new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  let settled=false;
  const finish=(ok)=>{
   if(settled)return;settled=true;clearTimeout(timeout);
   if(ok&&window.THREE){resolve();return;}
   script.remove();reject(new Error("Three.js could not be loaded from "+src));
  };
  const timeout=setTimeout(()=>finish(false),12000);
  script.src=src;script.async=true;
  script.onload=()=>finish(!!window.THREE);
  script.onerror=()=>finish(false);
  document.head.appendChild(script);
 })),Promise.reject(new Error("No Three.js source available")));
}
loadThreeLibrary().then(startLab).catch(showLabStartupError);
