// Emberfall Vale — every tunable number lives here, so balancing is one file.
export const VIEW = { width: 960, height: 600 };
export const WORLD = { width: 1600, height: 1200 };
export const STEP = 1 / 60;
export const BEST_KEY = 'emberfall-vale-best-days';

export const PLAYER = {
  speed: 175,
  radius: 14,
  maxHp: 100,
  maxHunger: 100,
  attackRange: 72,
  attackDamage: 25,
  attackCooldown: 0.35,
  gatherRange: 78,
  gatherCooldown: 0.55,
};

// One full day cycle in seconds; the fraction where night begins and ends.
export const DAY_LENGTH = 80;
export const NIGHT_START = 0.55;
export const NIGHT_END = 0.95;

export const HUNGER_DRAIN_PER_SECOND = 100 / 300;
export const STARVE_DAMAGE_PER_SECOND = 2.5;
export const FED_REGEN_PER_SECOND = 1.6;
export const FIRE_HEAL_PER_SECOND = 2.5;

export const WOLF = {
  speedDay: 55,
  speedNight: 105,
  radius: 15,
  hp: 30,
  damage: 8,
  attackCooldown: 0.9,
  senseRange: 420,
};

export const COSTS = {
  campfire: { wood: 3, stone: 2 },
  fence: { wood: 3 },
};

export const FOOD = {
  berry: { hunger: 18, hp: 3 },
  cooked: { hunger: 46, hp: 10 },
  raw: { hunger: 10, hp: -3 },
};

export const TREE = { hits: 3, woodPerHit: 2, regrowSeconds: 70 };
export const ROCK = { hits: 3, stonePerHit: 2, regrowSeconds: 90 };
export const BUSH = { hits: 1, berriesPerHit: 3, regrowSeconds: 50 };
