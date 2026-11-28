// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
// The turkey runs left-to-right through the farmyard, then the kitchen, and escapes
// out the window at 800 metres. The farmer chases from behind: every stumble lets
// him close in, and if he reaches the turkey the run ends caught.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Pixels of run per metre of distance shown in the HUD. */
export const PX_PER_METRE = 25;

export const TURKEY = {
  width: 64,
  height: 62,
  runX: 280,
  gravity: 2600,
  jumpSpeed: 980,
  duckHeight: 38,
  dashSpeed: 900,
  dashTime: 0.45,
  dashCooldown: 3.0,
  invulnerable: 1.5,
};

export const RUN = {
  baseSpeed: 380,
  maxSpeed: 580,
  /** Speed grows with distance; 1.0 at the start, 1.0 + this at the escape. */
  speedRamp: 0.55,
  lives: 3,
  escapeMetres: 800,
  stageTwoMetres: 400,
};

export const FARMER = {
  width: 78,
  height: 108,
  /** Gap (px) behind the turkey at the start of a run. */
  startGap: 230,
  /** Gap grows back this fast (px/s) while the turkey runs clean. */
  recover: 26,
  /** Gap lost on a stumble. */
  stumbleCost: 95,
  /** Gap lost on a hit is the stumble cost plus this. */
  hitCost: 30,
  /** Gap below which the farmer lunges. */
  lungeGap: 46,
  lungeWindup: 0.5,
  /** Gap after a missed lunge or a successful hide. */
  safeGap: 150,
  searchTime: 1.3,
};

export const OBSTACLE = {
  /** Seconds between spawns at the start; shrinks with distance. */
  interval: 1.25,
  intervalScale: 0.9,
  minInterval: 0.85,
  /** Distance (px) ahead of the turkey where things appear. */
  spawnX: 1360,
};

/** A floor vent that erupts flame on a cycle: safe while dark, deadly while lit. */
export const JET = {
  width: 74,
  flameHeight: 118,
  onTime: 1.1,
  offTime: 0.9,
  warnTime: 0.35,
};

export const PICKUP = {
  cornPoints: 10,
  featherPoints: 50,
  nearMissPoints: 5,
  stageBonus: 100,
  escapeBonus: 500,
  cornInterval: 2.2,
  featherChance: 0.16,
  pumpkinChance: 0.22,
};

export const PALETTE = {
  skyTop: '#2b1d4e',
  skyMid: '#c65a3a',
  skyLow: '#f2a65a',
  sun: '#ffd98a',
  groundFarm: '#7a4a21',
  groundDirt: '#9c6b33',
  groundKitchen: '#b8452e',
  floorKitchen: '#e8dcc8',
  wallKitchen: '#f4e3c2',
  tileKitchen: '#c96f4a',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c65a3a', '#8a5230'],
  turkeyHead: '#dfe6f2',
  turkeyBeak: '#f2a93c',
  turkeyWattle: '#e5534b',
  farmerShirt: '#b8452e',
  farmerOveralls: '#3a5a8c',
  farmerHat: '#e8c95a',
  farmerSkin: '#e8b98a',
  farmerBeard: '#5a4632',
  hay: '#e8c95a',
  hayDark: '#c9a83c',
  pumpkin: '#e8821e',
  pumpkinDark: '#b85c10',
  corn: '#f2c94c',
  cornHusk: '#5a8c3a',
  feather: '#ffd94c',
  knifeBlade: '#dfe3ea',
  knifeHandle: '#5a3a22',
  oven: '#8c8f96',
  ovenDark: '#5a5d64',
  flame: ['#ffd94c', '#ff9a2e', '#ff5a1e'],
  panel: 'rgba(20, 12, 8, 0.72)',
  panelEdge: '#f2a65a',
  text: '#fff3e0',
  muted: '#d8b48a',
  danger: '#ff5a3c',
  good: '#8ae86b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best distance is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
