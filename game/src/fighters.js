// Emberfall Duel — fighter definitions and move tables.
// Every move lists its startup, active and recovery frames at 60 fps, its reach in
// pixels, its damage, and how long the defender is stunned. The two fighters are
// built to be read against each other: Pyra is quick and short-ranged, Brine is
// slower with a long spear poke and a wave projectile.

export const ARENA = {
  width: 960,
  height: 540,
  floorY: 452,
  leftWall: 40,
  rightWall: 920,
  gravity: 0.62,
  jumpVelocity: -13.4,
};

export const MOVES = {
  jab: {
    name: 'Ember Jab',
    startup: 4, active: 3, recovery: 7,
    reach: 54, height: 26, damage: 5,
    hitstun: 11, blockstun: 7, pushback: 3.2, hitstop: 3,
    meterGain: 4, chip: 0,
  },
  heavy: {
    name: 'Falling Hammer',
    startup: 11, active: 4, recovery: 17,
    reach: 62, height: 34, damage: 12,
    hitstun: 19, blockstun: 12, pushback: 6.5, hitstop: 6,
    meterGain: 8, chip: 1,
  },
  special: {
    name: 'Rising Cinder',
    startup: 8, active: 6, recovery: 20,
    reach: 58, height: 64, damage: 14,
    hitstun: 24, blockstun: 14, pushback: 8.0, hitstop: 7,
    meterGain: 0, meterCost: 35, chip: 2, rises: true,
  },
  poke: {
    name: 'Spear Poke',
    startup: 6, active: 3, recovery: 11,
    reach: 92, height: 20, damage: 6,
    hitstun: 12, blockstun: 8, pushback: 4.0, hitstop: 3,
    meterGain: 4, chip: 0,
  },
  sweep: {
    name: 'Tide Sweep',
    startup: 13, active: 4, recovery: 19,
    reach: 84, height: 18, damage: 11,
    hitstun: 20, blockstun: 12, pushback: 6.0, hitstop: 6,
    meterGain: 8, chip: 1, low: true,
  },
  wave: {
    name: 'Brine Wave',
    startup: 12, active: 2, recovery: 22,
    reach: 0, height: 0, damage: 9,
    hitstun: 16, blockstun: 10, pushback: 5.0, hitstop: 5,
    meterGain: 0, meterCost: 35, chip: 2, projectile: true,
  },
};

export const FIGHTERS = [
  {
    id: 'pyra',
    name: 'PYRA',
    title: 'the Ember Brawler',
    maxHealth: 100,
    walkSpeed: 3.4,
    bodyWidth: 34,
    bodyHeight: 92,
    lightMove: 'jab',
    heavyMove: 'heavy',
    specialMove: 'special',
    colors: {
      skin: '#f2b183', hair: '#ff5a2a', cloth: '#d43d1e', clothDark: '#8f2410',
      trim: '#ffd23e', glove: '#ffb02e', boot: '#5a2a16', aura: '#ff7a2a',
    },
    silhouette: 'brawler',
  },
  {
    id: 'brine',
    name: 'BRINE',
    title: 'the Tide Lancer',
    maxHealth: 100,
    walkSpeed: 2.9,
    bodyWidth: 30,
    bodyHeight: 98,
    lightMove: 'poke',
    heavyMove: 'sweep',
    specialMove: 'wave',
    colors: {
      skin: '#c98d5f', hair: '#1d6f8f', cloth: '#156a86', clothDark: '#0b3d52',
      trim: '#7fe3ff', glove: '#2ea8c9', boot: '#12303f', aura: '#2ec9e8',
    },
    silhouette: 'lancer',
  },
];

export function createFighter(definition, startX, facing) {
  return {
    def: definition,
    x: startX,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    facing,
    health: definition.maxHealth,
    shownHealth: definition.maxHealth,
    meter: 20,
    state: 'idle',
    stateFrame: 0,
    move: null,
    moveFrame: 0,
    moveHasHit: false,
    blocking: false,
    crouching: false,
    grounded: true,
    roundsWon: 0,
    walkPhase: 0,
    flashFrames: 0,
  };
}

export function moveTotalFrames(move) {
  return move.startup + move.active + move.recovery;
}

export function movePhase(move, frame) {
  if (frame < move.startup) return 'startup';
  if (frame < move.startup + move.active) return 'active';
  return 'recovery';
}
