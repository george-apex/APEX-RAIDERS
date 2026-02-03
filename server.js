const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const PORT = 3000;
const MAP_WIDTH = 124;
const MAP_HEIGHT = 124;
const TILE_SIZE = 16;
const TICK_RATE = 30;
const SNAPSHOT_RATE = 20;

const TILE_TYPES = {
  GROUND: 0,
  RUIN_FLOOR: 1,
  BUSH: 2,
  FENCE: 3,
  TREE: 4,
  HALF_WALL: 5,
  FULL_WALL: 6,
  RIVER: 7,
  BRIDGE: 8,
  BASE_FLOOR: 9
};

const RARITY = {
  COMMON: 'common',
  UNCOMMON: 'uncommon',
  RARE: 'rare',
  LEGENDARY: 'legendary'
};

const RARITY_COLORS = {
  common: '#9A9A9A',
  uncommon: '#2ECC71',
  rare: '#3498DB',
  legendary: '#F1C40F'
};

const WEAPONS = {
  grey_pistol: {
    id: 'grey_pistol',
    name: 'Pistol',
    rarity: RARITY.COMMON,
    magSize: 8,
    reloadTime: 1.2,
    fireMode: 'semi',
    fireRate: 4.0,
    damage: 15,
    spread: 4.0,
    projectileSpeed: 55,
    maxRange: 55,
    cameraOffset: 'none'
  },
  grey_ar: {
    id: 'grey_ar',
    name: 'Assault Rifle',
    rarity: RARITY.COMMON,
    magSize: 14,
    reloadTime: 1.6,
    fireMode: 'auto',
    fireRate: 9.0,
    damage: 10,
    spread: 9.0,
    projectileSpeed: 70,
    maxRange: 60,
    cameraOffset: 'none'
  },
  grey_shotgun: {
    id: 'grey_shotgun',
    name: 'Shotgun',
    rarity: RARITY.COMMON,
    magSize: 5,
    reloadTime: 2.0,
    fireMode: 'semi',
    fireRate: 1.0,
    damage: 7,
    spread: 18.0,
    projectileSpeed: 50,
    maxRange: 14,
    pelletCount: 8,
    falloffStart: 6,
    falloffEnd: 14,
    cameraOffset: 'none'
  },
  green_pistol: {
    id: 'green_pistol',
    name: 'Pistol',
    rarity: RARITY.UNCOMMON,
    magSize: 10,
    reloadTime: 1.2,
    fireMode: 'semi',
    fireRate: 4.5,
    damage: 20,
    spread: 2.8,
    projectileSpeed: 60,
    maxRange: 60,
    cameraOffset: 'none'
  },
  green_ar: {
    id: 'green_ar',
    name: 'Assault Rifle',
    rarity: RARITY.UNCOMMON,
    magSize: 18,
    reloadTime: 1.6,
    fireMode: 'auto',
    fireRate: 8.5,
    damage: 12,
    spread: 7.0,
    projectileSpeed: 75,
    maxRange: 65,
    cameraOffset: 'none'
  },
  green_shotgun: {
    id: 'green_shotgun',
    name: 'Sawn-off Shotgun',
    rarity: RARITY.UNCOMMON,
    magSize: 2,
    reloadTime: 2.2,
    fireMode: 'semi',
    fireRate: 1.2,
    damage: 9,
    spread: 14.0,
    projectileSpeed: 50,
    maxRange: 12,
    pelletCount: 8,
    falloffStart: 5,
    falloffEnd: 12,
    cameraOffset: 'none'
  },
  green_sniper: {
    id: 'green_sniper',
    name: 'Bolt Sniper',
    rarity: RARITY.UNCOMMON,
    magSize: 1,
    reloadTime: 1.6,
    fireMode: 'semi',
    fireRate: 0.55,
    damage: 75,
    spread: 0.9,
    projectileSpeed: 120,
    maxRange: 90,
    cameraOffset: 'medium'
  },
  blue_pistol: {
    id: 'blue_pistol',
    name: 'Pistol',
    rarity: RARITY.RARE,
    magSize: 12,
    reloadTime: 1.2,
    fireMode: 'semi',
    fireRate: 5.0,
    damage: 25,
    spread: 1.4,
    projectileSpeed: 70,
    maxRange: 65,
    cameraOffset: 'none'
  },
  blue_ar: {
    id: 'blue_ar',
    name: 'Assault Rifle',
    rarity: RARITY.RARE,
    magSize: 20,
    reloadTime: 1.8,
    fireMode: 'auto',
    fireRate: 6.5,
    damage: 18,
    spread: 4.0,
    projectileSpeed: 85,
    maxRange: 75,
    cameraOffset: 'none'
  },
  blue_shotgun: {
    id: 'blue_shotgun',
    name: 'Pump Shotgun',
    rarity: RARITY.RARE,
    magSize: 7,
    reloadTime: 2.4,
    fireMode: 'semi',
    fireRate: 1.4,
    damage: 9,
    spread: 10.0,
    projectileSpeed: 50,
    maxRange: 16,
    pelletCount: 8,
    falloffStart: 7,
    falloffEnd: 16,
    cameraOffset: 'none'
  },
  blue_sniper: {
    id: 'blue_sniper',
    name: 'Mag-fed Sniper',
    rarity: RARITY.RARE,
    magSize: 5,
    reloadTime: 1.9,
    fireMode: 'semi',
    fireRate: 2.5,
    damage: 65,
    spread: 0.5,
    projectileSpeed: 140,
    maxRange: 100,
    cameraOffset: 'medium_plus'
  },
  gold_revolver: {
    id: 'gold_revolver',
    name: 'Revolver',
    rarity: RARITY.LEGENDARY,
    magSize: 6,
    reloadTime: 1.6,
    fireMode: 'semi',
    fireRate: 2.5,
    damage: 45,
    spread: 0.6,
    projectileSpeed: 90,
    maxRange: 75,
    cameraOffset: 'none'
  },
  gold_machine_pistol: {
    id: 'gold_machine_pistol',
    name: 'Machine Pistol',
    rarity: RARITY.LEGENDARY,
    magSize: 20,
    reloadTime: 1.7,
    fireMode: 'auto',
    fireRate: 12.0,
    damage: 8,
    spread: 8.0,
    projectileSpeed: 70,
    maxRange: 45,
    cameraOffset: 'none'
  },
  gold_slug_shotgun: {
    id: 'gold_slug_shotgun',
    name: 'Slug Double Barrel',
    rarity: RARITY.LEGENDARY,
    magSize: 2,
    reloadTime: 2.4,
    fireMode: 'semi',
    fireRate: 1.0,
    damage: 40,
    spread: 1.0,
    projectileSpeed: 60,
    maxRange: 24,
    cameraOffset: 'none'
  },
  gold_auto_shotgun: {
    id: 'gold_auto_shotgun',
    name: 'Full Auto Shotgun',
    rarity: RARITY.LEGENDARY,
    magSize: 8,
    reloadTime: 2.6,
    fireMode: 'auto',
    fireRate: 4.0,
    damage: 5,
    spread: 16.0,
    projectileSpeed: 50,
    maxRange: 12,
    pelletCount: 8,
    falloffStart: 4,
    falloffEnd: 12,
    cameraOffset: 'none'
  },
  gold_aug: {
    id: 'gold_aug',
    name: 'AUG',
    rarity: RARITY.LEGENDARY,
    magSize: 18,
    reloadTime: 1.8,
    fireMode: 'auto',
    fireRate: 6.8,
    damage: 20,
    spread: 3.2,
    projectileSpeed: 90,
    maxRange: 85,
    cameraOffset: 'small_medium'
  },
  gold_lmg: {
    id: 'gold_lmg',
    name: 'LMG',
    rarity: RARITY.LEGENDARY,
    magSize: 60,
    reloadTime: 3.4,
    fireMode: 'auto',
    fireRate: 8.0,
    damage: 12,
    spread: 9.0,
    projectileSpeed: 80,
    maxRange: 70,
    cameraOffset: 'none'
  },
  gold_railgun: {
    id: 'gold_railgun',
    name: 'Railgun',
    rarity: RARITY.LEGENDARY,
    magSize: 3,
    reloadTime: 2.6,
    fireMode: 'semi',
    fireRate: 0.6,
    damage: 90,
    spread: 0,
    projectileSpeed: 999,
    maxRange: 100,
    cameraOffset: 'large',
    chargeTime: 1.0,
    hitscan: true
  },
  gold_dmr: {
    id: 'gold_dmr',
    name: 'DMR',
    rarity: RARITY.LEGENDARY,
    magSize: 10,
    reloadTime: 1.9,
    fireMode: 'semi',
    fireRate: 3.3,
    damage: 50,
    spread: 0.7,
    projectileSpeed: 120,
    maxRange: 95,
    cameraOffset: 'medium'
  }
};

const BASES = [
  { id: 0, x: 60, y: 6, width: 4, height: 4, doorX: 61, doorY: 10 },
  { id: 1, x: 60, y: 114, width: 4, height: 4, doorX: 61, doorY: 113 },
  { id: 2, x: 6, y: 54, width: 4, height: 4, doorX: 10, doorY: 58 },
  { id: 3, x: 114, y: 54, width: 4, height: 4, doorX: 113, doorY: 58 }
];

let map = [];
let players = {};
let bullets = [];
let loot = [];
let crates = [];
let rareCases = [];
let airdropState = null;
let nextPlayerId = 0;
let nextLootId = 0;
let nextBulletId = 0;

function generateMap() {
  map = [];
  for (let y = 0; y < MAP_HEIGHT; y++) {
    map[y] = [];
    for (let x = 0; x < MAP_WIDTH; x++) {
      map[y][x] = TILE_TYPES.GROUND;
    }
  }

  for (let x = 14; x <= 109; x++) {
    map[60][x] = TILE_TYPES.RIVER;
    map[61][x] = TILE_TYPES.RIVER;
  }

  for (let y = 14; y <= 109; y++) {
    map[y][62] = TILE_TYPES.RIVER;
    map[y][63] = TILE_TYPES.RIVER;
  }

  const hBridges = [
    { x: 30, y: 60 }, { x: 31, y: 60 }, { x: 32, y: 60 }, { x: 33, y: 60 },
    { x: 30, y: 61 }, { x: 31, y: 61 }, { x: 32, y: 61 }, { x: 33, y: 61 },
    { x: 60, y: 60 }, { x: 61, y: 60 }, { x: 62, y: 60 }, { x: 63, y: 60 }, { x: 64, y: 60 }, { x: 65, y: 60 },
    { x: 60, y: 61 }, { x: 61, y: 61 }, { x: 62, y: 61 }, { x: 63, y: 61 }, { x: 64, y: 61 }, { x: 65, y: 61 },
    { x: 90, y: 60 }, { x: 91, y: 60 }, { x: 92, y: 60 }, { x: 93, y: 60 },
    { x: 90, y: 61 }, { x: 91, y: 61 }, { x: 92, y: 61 }, { x: 93, y: 61 }
  ];

  const vBridges = [
    { x: 62, y: 30 }, { x: 62, y: 31 }, { x: 62, y: 32 }, { x: 62, y: 33 },
    { x: 63, y: 30 }, { x: 63, y: 31 }, { x: 63, y: 32 }, { x: 63, y: 33 },
    { x: 62, y: 60 }, { x: 62, y: 61 }, { x: 62, y: 62 }, { x: 62, y: 63 }, { x: 62, y: 64 }, { x: 62, y: 65 },
    { x: 63, y: 60 }, { x: 63, y: 61 }, { x: 63, y: 62 }, { x: 63, y: 63 }, { x: 63, y: 64 }, { x: 63, y: 65 },
    { x: 62, y: 90 }, { x: 62, y: 91 }, { x: 62, y: 92 }, { x: 62, y: 93 },
    { x: 63, y: 90 }, { x: 63, y: 91 }, { x: 63, y: 92 }, { x: 63, y: 93 }
  ];

  [...hBridges, ...vBridges].forEach(pos => {
    if (pos.y >= 0 && pos.y < MAP_HEIGHT && pos.x >= 0 && pos.x < MAP_WIDTH) {
      map[pos.y][pos.x] = TILE_TYPES.BRIDGE;
    }
  });

  for (let x = 60; x <= 65; x++) {
    for (let y = 60; y <= 65; y++) {
      if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
        map[y][x] = TILE_TYPES.GROUND;
      }
    }
  }

  const treeClusters = [
    { x: 18, y: 18, w: 9, h: 9, density: 0.4 },
    { x: 34, y: 10, w: 11, h: 9, density: 0.35 },
    { x: 10, y: 34, w: 7, h: 11, density: 0.35 }
  ];

  treeClusters.forEach(cluster => {
    for (let y = cluster.y; y < cluster.y + cluster.h; y++) {
      for (let x = cluster.x; x < cluster.x + cluster.w; x++) {
        if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
          const seed = (x * 374761393 + y * 668265263) % 100;
          if (seed < cluster.density * 100) {
            map[y][x] = TILE_TYPES.TREE;
          }
        }
      }
    }
  });

  const bushPatches = [
    { x: 20, y: 28, w: 5, h: 5 },
    { x: 40, y: 22, w: 7, h: 5 },
    { x: 12, y: 48, w: 5, h: 5 }
  ];

  bushPatches.forEach(patch => {
    for (let y = patch.y; y < patch.y + patch.h; y++) {
      for (let x = patch.x; x < patch.x + patch.w; x++) {
        if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
          map[y][x] = TILE_TYPES.BUSH;
        }
      }
    }
  });

  const huntingLodge = { x: 28, y: 34, w: 9, h: 9 };
  for (let y = huntingLodge.y; y < huntingLodge.y + huntingLodge.h; y++) {
    for (let x = huntingLodge.x; x < huntingLodge.x + huntingLodge.w; x++) {
      if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
        map[y][x] = TILE_TYPES.RUIN_FLOOR;
      }
    }
  }

  for (let x = huntingLodge.x; x < huntingLodge.x + huntingLodge.w; x++) {
    if (huntingLodge.y > 0) map[huntingLodge.y - 1][x] = TILE_TYPES.FULL_WALL;
    if (huntingLodge.y + huntingLodge.h < MAP_HEIGHT) map[huntingLodge.y + huntingLodge.h][x] = TILE_TYPES.FULL_WALL;
  }
  for (let y = huntingLodge.y; y < huntingLodge.y + huntingLodge.h; y++) {
    if (huntingLodge.x > 0) map[y][huntingLodge.x - 1] = TILE_TYPES.FULL_WALL;
    if (huntingLodge.x + huntingLodge.w < MAP_WIDTH) map[y][huntingLodge.x + huntingLodge.w] = TILE_TYPES.FULL_WALL;
  }
  map[huntingLodge.y][32] = TILE_TYPES.GROUND;
  map[huntingLodge.y][33] = TILE_TYPES.GROUND;
  map[huntingLodge.y][34] = TILE_TYPES.GROUND;
  map[39][huntingLodge.x + huntingLodge.w] = TILE_TYPES.GROUND;

  for (let x = 30; x <= 34; x++) map[38][x] = TILE_TYPES.HALF_WALL;
  for (let y = 36; y <= 40; y++) map[y][33] = TILE_TYPES.HALF_WALL;

  const fenceLines = [
    { x1: 78, x2: 104, y: 22 },
    { x1: 84, x2: 110, y: 34 },
    { y1: 10, y2: 26, x: 92 }
  ];

  fenceLines.forEach(line => {
    if (line.y !== undefined) {
      for (let x = line.x1; x <= line.x2; x++) {
        if (x >= 0 && x < MAP_WIDTH && line.y >= 0 && line.y < MAP_HEIGHT) {
          map[line.y][x] = TILE_TYPES.FENCE;
        }
      }
    } else {
      for (let y = line.y1; y <= line.y2; y++) {
        if (y >= 0 && y < MAP_HEIGHT && line.x >= 0 && line.x < MAP_WIDTH) {
          map[y][line.x] = TILE_TYPES.FENCE;
        }
      }
    }
  });

  const containerYard = { x: 76, y: 12, w: 37, h: 29 };
  for (let y = containerYard.y; y < containerYard.y + containerYard.h; y++) {
    for (let x = containerYard.x; x < containerYard.x + containerYard.w; x++) {
      if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
        map[y][x] = TILE_TYPES.RUIN_FLOOR;
      }
    }
  }

  const containers = [
    { x: 80, y: 16, w: 5, h: 3 },
    { x: 88, y: 16, w: 5, h: 3 },
    { x: 96, y: 16, w: 5, h: 3 },
    { x: 84, y: 24, w: 5, h: 3 },
    { x: 92, y: 24, w: 5, h: 3 },
    { x: 100, y: 24, w: 5, h: 3 }
  ];

  containers.forEach(c => {
    for (let y = c.y; y < c.y + c.h; y++) {
      for (let x = c.x; x < c.x + c.w; x++) {
        if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
          map[y][x] = TILE_TYPES.FULL_WALL;
        }
      }
    }
  });

  map[containerYard.y][containerYard.x + 18] = TILE_TYPES.GROUND;
  for (let x = containerYard.x + 17; x <= containerYard.x + 19; x++) map[containerYard.y + containerYard.h][x] = TILE_TYPES.HALF_WALL;

  for (let x = 78; x <= 82; x++) map[30][x] = TILE_TYPES.HALF_WALL;
  for (let x = 106; x <= 110; x++) map[30][x] = TILE_TYPES.HALF_WALL;

  const bushCorridors = [
    { x: 18, y: 70, w: 5, h: 29 },
    { x: 28, y: 84, w: 5, h: 27 },
    { x: 40, y: 72, w: 5, h: 25 }
  ];

  bushCorridors.forEach(corridor => {
    for (let y = corridor.y; y < corridor.y + corridor.h; y++) {
      for (let x = corridor.x; x < corridor.x + corridor.w; x++) {
        if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
          map[y][x] = TILE_TYPES.BUSH;
        }
      }
    }
  });

  const shack1 = { x: 12, y: 86, w: 7, h: 7 };
  for (let y = shack1.y; y < shack1.y + shack1.h; y++) {
    for (let x = shack1.x; x < shack1.x + shack1.w; x++) {
      if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
        map[y][x] = TILE_TYPES.RUIN_FLOOR;
      }
    }
  }
  for (let x = shack1.x; x < shack1.x + shack1.w; x++) {
    if (shack1.y > 0) map[shack1.y - 1][x] = TILE_TYPES.FULL_WALL;
    if (shack1.y + shack1.h < MAP_HEIGHT) map[shack1.y + shack1.h][x] = TILE_TYPES.FULL_WALL;
  }
  for (let y = shack1.y; y < shack1.y + shack1.h; y++) {
    if (shack1.x > 0) map[y][shack1.x - 1] = TILE_TYPES.FULL_WALL;
    if (shack1.x + shack1.w < MAP_WIDTH) map[y][shack1.x + shack1.w] = TILE_TYPES.FULL_WALL;
  }
  map[shack1.y][shack1.x + 3] = TILE_TYPES.GROUND;
  for (let x = shack1.x + 2; x <= shack1.x + 4; x++) map[shack1.y + shack1.h][x] = TILE_TYPES.HALF_WALL;

  const shack2 = { x: 46, y: 100, w: 9, h: 9 };
  for (let y = shack2.y; y < shack2.y + shack2.h; y++) {
    for (let x = shack2.x; x < shack2.x + shack2.w; x++) {
      if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
        map[y][x] = TILE_TYPES.RUIN_FLOOR;
      }
    }
  }
  for (let x = shack2.x; x < shack2.x + shack2.w; x++) {
    if (shack2.y > 0) map[shack2.y - 1][x] = TILE_TYPES.FULL_WALL;
    if (shack2.y + shack2.h < MAP_HEIGHT) map[shack2.y + shack2.h][x] = TILE_TYPES.FULL_WALL;
  }
  for (let y = shack2.y; y < shack2.y + shack2.h; y++) {
    if (shack2.x > 0) map[y][shack2.x - 1] = TILE_TYPES.FULL_WALL;
    if (shack2.x + shack2.w < MAP_WIDTH) map[y][shack2.x + shack2.w] = TILE_TYPES.FULL_WALL;
  }
  map[shack2.y][shack2.x + 4] = TILE_TYPES.GROUND;
  for (let x = shack2.x + 3; x <= shack2.x + 5; x++) map[shack2.y + shack2.h][x] = TILE_TYPES.HALF_WALL;

  const swTrees = [
    { x: 8, y: 72, w: 3, h: 5 },
    { x: 54, y: 88, w: 3, h: 5 }
  ];

  swTrees.forEach(cluster => {
    for (let y = cluster.y; y < cluster.y + cluster.h; y++) {
      for (let x = cluster.x; x < cluster.x + cluster.w; x++) {
        if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
          const seed = (x * 374761393 + y * 668265263) % 100;
          if (seed < 60) {
            map[y][x] = TILE_TYPES.TREE;
          }
        }
      }
    }
  });

  const foundry = { x: 78, y: 78, w: 35, h: 35 };
  for (let y = foundry.y; y < foundry.y + foundry.h; y++) {
    for (let x = foundry.x; x < foundry.x + foundry.w; x++) {
      if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
        map[y][x] = TILE_TYPES.RUIN_FLOOR;
      }
    }
  }

  for (let x = foundry.x; x < foundry.x + foundry.w; x++) {
    if (foundry.y > 0) map[foundry.y - 1][x] = TILE_TYPES.FULL_WALL;
    if (foundry.y + foundry.h < MAP_HEIGHT) map[foundry.y + foundry.h][x] = TILE_TYPES.FULL_WALL;
  }
  for (let y = foundry.y; y < foundry.y + foundry.h; y++) {
    if (foundry.x > 0) map[y][foundry.x - 1] = TILE_TYPES.FULL_WALL;
    if (foundry.x + foundry.w < MAP_WIDTH) map[y][foundry.x + foundry.w] = TILE_TYPES.FULL_WALL;
  }
  map[78][95] = TILE_TYPES.GROUND;
  map[95][78] = TILE_TYPES.GROUND;
  map[112][95] = TILE_TYPES.GROUND;
  map[95][112] = TILE_TYPES.GROUND;

  const foundryRooms = [
    { x: 82, y: 82, w: 11, h: 11 },
    { x: 98, y: 82, w: 11, h: 11 },
    { x: 82, y: 98, w: 11, h: 11 },
    { x: 98, y: 98, w: 11, h: 11 }
  ];

  foundryRooms.forEach(room => {
    for (let x = room.x; x < room.x + room.w; x++) {
      if (room.y > 0) map[room.y - 1][x] = TILE_TYPES.FULL_WALL;
      if (room.y + room.h < MAP_HEIGHT) map[room.y + room.h][x] = TILE_TYPES.FULL_WALL;
    }
    for (let y = room.y; y < room.y + room.h; y++) {
      if (room.x > 0) map[y][room.x - 1] = TILE_TYPES.FULL_WALL;
      if (room.x + room.w < MAP_WIDTH) map[y][room.x + room.w] = TILE_TYPES.FULL_WALL;
    }
  });

  map[82][87] = TILE_TYPES.GROUND;
  map[82][103] = TILE_TYPES.GROUND;
  map[98][87] = TILE_TYPES.GROUND;
  map[98][103] = TILE_TYPES.GROUND;

  for (let x = 84; x <= 106; x++) map[95][x] = TILE_TYPES.HALF_WALL;
  for (let y = 84; y <= 106; y++) map[y][95] = TILE_TYPES.HALF_WALL;

  const plaza = { x: 54, y: 54, w: 17, h: 17 };
  for (let y = plaza.y; y < plaza.y + plaza.h; y++) {
    for (let x = plaza.x; x < plaza.x + plaza.w; x++) {
      if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
        map[y][x] = TILE_TYPES.RUIN_FLOOR;
      }
    }
  }

  for (let x = plaza.x; x < plaza.x + plaza.w; x++) {
    if (plaza.y > 0) map[plaza.y - 1][x] = TILE_TYPES.FULL_WALL;
    if (plaza.y + plaza.h < MAP_HEIGHT) map[plaza.y + plaza.h][x] = TILE_TYPES.FULL_WALL;
  }
  for (let y = plaza.y; y < plaza.y + plaza.h; y++) {
    if (plaza.x > 0) map[y][plaza.x - 1] = TILE_TYPES.FULL_WALL;
    if (plaza.x + plaza.w < MAP_WIDTH) map[y][plaza.x + plaza.w] = TILE_TYPES.FULL_WALL;
  }
  map[54][62] = TILE_TYPES.GROUND;
  map[70][62] = TILE_TYPES.GROUND;
  map[62][54] = TILE_TYPES.GROUND;
  map[62][70] = TILE_TYPES.GROUND;

  for (let x = 58; x <= 66; x++) map[62][x] = TILE_TYPES.HALF_WALL;
  for (let y = 58; y <= 66; y++) map[y][62] = TILE_TYPES.HALF_WALL;

  const bridgeCover = [
    { x: 26, y: 58, w: 3, h: 1 },
    { x: 35, y: 58, w: 3, h: 1 },
    { x: 26, y: 63, w: 3, h: 1 },
    { x: 35, y: 63, w: 3, h: 1 },
    { x: 86, y: 58, w: 3, h: 1 },
    { x: 95, y: 58, w: 3, h: 1 },
    { x: 86, y: 63, w: 3, h: 1 },
    { x: 95, y: 63, w: 3, h: 1 },
    { x: 60, y: 26, w: 1, h: 3 },
    { x: 60, y: 35, w: 1, h: 3 },
    { x: 65, y: 26, w: 1, h: 3 },
    { x: 65, y: 35, w: 1, h: 3 },
    { x: 60, y: 86, w: 1, h: 3 },
    { x: 60, y: 95, w: 1, h: 3 },
    { x: 65, y: 86, w: 1, h: 3 },
    { x: 65, y: 95, w: 1, h: 3 }
  ];

  bridgeCover.forEach(c => {
    for (let y = c.y; y < c.y + c.h; y++) {
      for (let x = c.x; x < c.x + c.w; x++) {
        if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) {
          map[y][x] = TILE_TYPES.HALF_WALL;
        }
      }
    }
  });

  BASES.forEach(base => {
    for (let y = base.y; y < base.y + base.height; y++) {
      for (let x = base.x; x < base.x + base.width; x++) {
        if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH) {
          map[y][x] = TILE_TYPES.BASE_FLOOR;
        }
      }
    }
  });
}

function spawnCrates() {
  const cratePositions = [
    { x: 30, y: 36 },
    { x: 44, y: 24 },
    { x: 16, y: 50 },
    { x: 22, y: 20 },
    { x: 82, y: 18 },
    { x: 90, y: 26 },
    { x: 104, y: 18 },
    { x: 108, y: 34 },
    { x: 92, y: 12 },
    { x: 14, y: 90 },
    { x: 50, y: 104 },
    { x: 20, y: 78 },
    { x: 44, y: 92 },
    { x: 30, y: 108 },
    { x: 95, y: 82 },
    { x: 82, y: 95 },
    { x: 108, y: 108 },
    { x: 95, y: 112 },
    { x: 78, y: 95 },
    { x: 62, y: 62 }
  ];

  cratePositions.forEach(pos => {
    const isUncommon = Math.random() < 0.3;
    const weapon = getRandomWeapon(isUncommon ? 'uncommon' : 'common');
    const bandages = Math.random() < 0.2 ? 1 : (Math.random() < 0.05 ? 2 : 0);

    const items = [{ type: 'weapon', weaponId: weapon.id }];
    for (let i = 0; i < bandages; i++) {
      items.push({ type: 'bandage' });
    }

    crates.push({
      id: nextLootId++,
      x: pos.x,
      y: pos.y,
      type: 'crate',
      respawnTime: 900000,
      lastLoot: 0,
      items: items
    });
  });

  const rareCasePositions = [
    { x: 62, y: 58 },
    { x: 95, y: 95 },
    { x: 108, y: 24 },
    { x: 30, y: 40 },
    { x: 20, y: 100 },
    { x: 90, y: 84 }
  ];

  rareCasePositions.forEach(pos => {
    const isRare = Math.random() < 0.8;
    const weapon = getRandomWeapon(isRare ? 'rare' : 'uncommon');

    rareCases.push({
      id: nextLootId++,
      x: pos.x,
      y: pos.y,
      type: 'rare_case',
      respawnTime: 1200000,
      lastLoot: 0,
      items: [{ type: 'weapon', weaponId: weapon.id }]
    });
  });
}

function getRandomWeapon(rarity) {
  const weaponsByRarity = {
    common: ['grey_pistol', 'grey_ar', 'grey_shotgun'],
    uncommon: ['green_pistol', 'green_ar', 'green_shotgun', 'green_sniper'],
    rare: ['blue_pistol', 'blue_ar', 'blue_shotgun', 'blue_sniper'],
    legendary: ['gold_revolver', 'gold_machine_pistol', 'gold_slug_shotgun', 'gold_auto_shotgun', 'gold_aug', 'gold_lmg', 'gold_railgun', 'gold_dmr']
  };
  const list = weaponsByRarity[rarity];
  return WEAPONS[list[Math.floor(Math.random() * list.length)]];
}

function createLoot(x, y, items) {
  return {
    id: nextLootId++,
    x: x,
    y: y,
    items: items,
    type: 'ground'
  };
}

function isBlocked(x, y) {
  if (x < 0 || x >= MAP_WIDTH || y < 0 || y >= MAP_HEIGHT) return true;
  const tile = map[Math.floor(y)][Math.floor(x)];
  return tile === TILE_TYPES.FULL_WALL || tile === TILE_TYPES.TREE || tile === TILE_TYPES.RIVER;
}

function isBaseDoor(x, y) {
  return BASES.some(base => base.doorX === Math.floor(x) && base.doorY === Math.floor(y));
}

function isInBase(playerId, x, y) {
  const bases = [
    { x: 8, y: 8, w: 4, h: 4 },
    { x: 112, y: 8, w: 4, h: 4 },
    { x: 8, y: 112, w: 4, h: 4 },
    { x: 112, y: 112, w: 4, h: 4 }
  ];
  const base = bases[players[playerId].baseId];
  return x >= base.x && x < base.x + base.w &&
         y >= base.y && y < base.y + base.h;
}

function isNearCrateServer(playerId) {
  const player = players[playerId];
  if (!player) return null;

  for (const crate of crates) {
    if (distance(player.x, player.y, crate.x, crate.y) < 2) {
      return crate;
    }
  }
  for (const rareCase of rareCases) {
    if (distance(player.x, player.y, rareCase.x, rareCase.y) < 2) {
      return rareCase;
    }
  }
  return null;
}

function canEnterBase(playerId, x, y) {
  const player = players[playerId];
  if (!player) return false;
  const base = BASES[player.baseId];
  if (!base) return false;
  return x >= base.x && x < base.x + base.width && y >= base.y && y < base.y + base.height;
}

function blocksBullets(x, y) {
  if (x < 0 || x >= MAP_WIDTH || y < 0 || y >= MAP_HEIGHT) return true;
  const tileY = Math.floor(y);
  const tileX = Math.floor(x);
  if (!map[tileY] || map[tileY][tileX] === undefined) return true;
  const tile = map[tileY][tileX];
  return tile === TILE_TYPES.FULL_WALL || tile === TILE_TYPES.TREE;
}

function isInBush(x, y) {
  if (x < 0 || x >= MAP_WIDTH || y < 0 || y >= MAP_HEIGHT) return false;
  return map[Math.floor(y)][Math.floor(x)] === TILE_TYPES.BUSH;
}

function distance(x1, y1, x2, y2) {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

function updatePlayer(playerId, input, dt) {
  const player = players[playerId];
  if (!player || player.dead) return;

  let moveSpeed = 5.5;
  if (player.reloading || player.bandaging) {
    moveSpeed *= 0.5;
  }

  let dx = 0;
  let dy = 0;

  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;

  if (dx !== 0 || dy !== 0) {
    const len = Math.sqrt(dx * dx + dy * dy);
    dx /= len;
    dy /= len;

    const newX = player.x + dx * moveSpeed * dt;
    const newY = player.y + dy * moveSpeed * dt;

    if (!isBlocked(newX, player.y)) {
      if (isBaseDoor(newX, player.y)) {
        if (canEnterBase(playerId, newX, player.y)) {
          player.x = newX;
        }
      } else if (!isBaseDoor(newX, player.y)) {
        player.x = newX;
      }
    }

    if (!isBlocked(player.x, newY)) {
      if (isBaseDoor(player.x, newY)) {
        if (canEnterBase(playerId, player.x, newY)) {
          player.y = newY;
        }
      } else if (!isBaseDoor(player.x, newY)) {
        player.y = newY;
      }
    }
  }

  player.aimX = input.aimX;
  player.aimY = input.aimY;

  if (isInBase(playerId, player.x, player.y)) {
    player.hp = Math.min(100, player.hp + 5 * dt);
  }

  if (player.reloading) {
    player.reloadTimer -= dt;
    if (player.reloadTimer <= 0) {
      player.reloading = false;
      const weapon = WEAPONS[player.equippedWeapon];
      if (weapon) {
        player.ammo = weapon.magSize;
      }
    }
  }

  if (player.bandaging) {
    player.bandageTimer -= dt;
    if (player.bandageTimer <= 0) {
      player.bandaging = false;
      player.hp = Math.min(100, player.hp + 25);
      player.bandages--;
    }
  }

  if (player.shooting && !player.reloading && !player.bandaging) {
    const weapon = WEAPONS[player.equippedWeapon];
    if (weapon && player.ammo > 0) {
      if (weapon.fireMode === 'auto' || !player.lastShot || Date.now() - player.lastShot > 1000 / weapon.fireRate) {
        if (weapon.chargeTime && !player.charging) {
          player.charging = true;
          player.chargeStart = Date.now();
        } else if (!weapon.chargeTime || (Date.now() - player.chargeStart >= weapon.chargeTime * 1000)) {
          fireWeapon(playerId, weapon);
          player.lastShot = Date.now();
          player.charging = false;
        }
      }
    }
  } else {
    player.charging = false;
  }
}

function fireWeapon(playerId, weapon) {
  const player = players[playerId];
  if (!player || player.dead) return;

  if (player.ammo <= 0) return;

  player.ammo--;

  const angle = Math.atan2(player.aimY - player.y, player.aimX - player.x);

  if (weapon.hitscan) {
    const hit = raycast(player.x, player.y, angle, weapon.maxRange);
    if (hit) {
      applyDamage(hit.playerId, weapon.damage, playerId);
    }
  } else {
    const pelletCount = weapon.pelletCount || 1;
    for (let i = 0; i < pelletCount; i++) {
      const spread = (Math.random() - 0.5) * weapon.spread * (Math.PI / 180);
      const finalAngle = angle + spread;

      bullets.push({
        id: nextBulletId++,
        x: player.x,
        y: player.y,
        vx: Math.cos(finalAngle) * weapon.projectileSpeed,
        vy: Math.sin(finalAngle) * weapon.projectileSpeed,
        damage: weapon.damage,
        ownerId: playerId,
        maxRange: weapon.maxRange,
        traveled: 0,
        falloffStart: weapon.falloffStart,
        falloffEnd: weapon.falloffEnd
      });
    }
  }
}

function raycast(startX, startY, angle, maxRange) {
  const step = 0.5;
  let x = startX;
  let y = startY;
  const dx = Math.cos(angle) * step;
  const dy = Math.sin(angle) * step;
  let traveled = 0;

  while (traveled < maxRange) {
    x += dx;
    y += dy;
    traveled += step;

    if (blocksBullets(x, y)) {
      return null;
    }

    for (const playerId in players) {
      const player = players[playerId];
      if (!player.dead && distance(x, y, player.x, player.y) < 0.5) {
        return { playerId: parseInt(playerId) };
      }
    }
  }

  return null;
}

function updateBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.traveled += Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy) * dt;

    if (bullet.traveled >= bullet.maxRange || blocksBullets(bullet.x, bullet.y)) {
      bullets.splice(i, 1);
      continue;
    }

    for (const playerId in players) {
      const player = players[playerId];
      if (!player.dead && distance(bullet.x, bullet.y, player.x, player.y) < 0.5) {
        let damage = bullet.damage;

        if (bullet.falloffStart && bullet.falloffEnd) {
          const falloffProgress = Math.max(0, Math.min(1, (bullet.traveled - bullet.falloffStart) / (bullet.falloffEnd - bullet.falloffStart)));
          damage = damage * (1 - falloffProgress * 0.75);
        }

        applyDamage(parseInt(playerId), damage, bullet.ownerId);
        bullets.splice(i, 1);
        break;
      }
    }
  }
}

function applyDamage(playerId, damage, sourceId) {
  const player = players[playerId];
  if (!player || player.dead) return;

  player.hp -= damage;

  if (player.bandaging) {
    player.bandaging = false;
  }

  if (player.hp <= 0) {
    killPlayer(playerId);
  }

  if (players[sourceId]) {
    players[sourceId].lastHit = Date.now();
  }
}

function killPlayer(playerId) {
  const player = players[playerId];
  if (!player) return;

  player.dead = true;
  player.deathTime = Date.now();

  const droppedItems = [];

  if (player.equippedWeapon) {
    droppedItems.push({ type: 'weapon', weaponId: player.equippedWeapon });
  }
  if (player.secondaryWeapon) {
    droppedItems.push({ type: 'weapon', weaponId: player.secondaryWeapon });
  }
  player.inventory.forEach(weaponId => {
    droppedItems.push({ type: 'weapon', weaponId: weaponId });
  });

  for (let i = 0; i < player.bandages; i++) {
    droppedItems.push({ type: 'bandage' });
  }

  if (droppedItems.length > 0) {
    loot.push(createLoot(player.x, player.y, droppedItems));
  }

  player.equippedWeapon = null;
  player.secondaryWeapon = null;
  player.inventory = [];
  player.bandages = 0;
}

function respawnPlayer(playerId) {
  const player = players[playerId];
  if (!player) return;

  const base = BASES[player.baseId];
  player.x = base.x + 2;
  player.y = base.y + 2;
  player.hp = 100;
  player.dead = false;
  player.ammo = 0;
  player.reloading = false;
  player.bandaging = false;

  if (player.stash.length > 0) {
    const weapon = player.stash.shift();
    player.equippedWeapon = weapon.id;
    player.ammo = weapon.magSize;
  } else {
    player.equippedWeapon = 'grey_pistol';
    player.ammo = WEAPONS.grey_pistol.magSize;
  }
}

function updateAirdrop(dt) {
  const now = Date.now();

  if (!airdropState) {
    const nextDrop = 180000 + Math.random() * 120000;
    airdropState = {
      nextDropTime: now + nextDrop,
      warningTime: 0,
      landingTime: 0,
      targetX: 0,
      targetY: 0,
      active: false
    };
  }

  if (!airdropState.active && now >= airdropState.nextDropTime) {
    const tier1 = [{ x: 62, y: 62 }, { x: 60, y: 66 }, { x: 66, y: 60 }];
    const tier2 = [{ x: 95, y: 95 }, { x: 90, y: 22 }, { x: 30, y: 38 }, { x: 14, y: 90 }];
    const tier3 = [{ x: 31, y: 59 }, { x: 31, y: 63 }, { x: 91, y: 59 }, { x: 91, y: 63 }, { x: 62, y: 31 }];

    const rand = Math.random() * 100;
    let target;
    if (rand < 45) {
      target = tier1[Math.floor(Math.random() * tier1.length)];
    } else if (rand < 80) {
      target = tier2[Math.floor(Math.random() * tier2.length)];
    } else {
      target = tier3[Math.floor(Math.random() * tier3.length)];
    }

    airdropState.targetX = target.x;
    airdropState.targetY = target.y;
    airdropState.warningTime = now;
    airdropState.landingTime = now + 60000;
    airdropState.active = true;
  }

  if (airdropState.active && now >= airdropState.landingTime && !airdropState.landed) {
    airdropState.landed = true;
    const legendaryWeapon = getRandomWeapon('legendary');
    loot.push(createLoot(airdropState.targetX, airdropState.targetY, [
      { type: 'weapon', weaponId: legendaryWeapon.id }
    ]));
  }

  if (airdropState.landed && now >= airdropState.landingTime + 300000) {
    airdropState = null;
  }
}

function updateCrates(dt) {
  const now = Date.now();

  crates.forEach(crate => {
    if (crate.items.length === 0 && now - crate.lastLoot >= crate.respawnTime) {
      const isUncommon = Math.random() < 0.3;
      const weapon = getRandomWeapon(isUncommon ? 'uncommon' : 'common');
      const bandages = Math.random() < 0.2 ? 1 : (Math.random() < 0.05 ? 2 : 0);

      const items = [{ type: 'weapon', weaponId: weapon.id }];
      for (let i = 0; i < bandages; i++) {
        items.push({ type: 'bandage' });
      }

      crate.items = items;
      crate.lastLoot = now;
    }
  });

  rareCases.forEach(rareCase => {
    if (rareCase.items.length === 0 && now - rareCase.lastLoot >= rareCase.respawnTime) {
      const isRare = Math.random() < 0.8;
      const weapon = getRandomWeapon(isRare ? 'rare' : 'uncommon');
      rareCase.items = [{ type: 'weapon', weaponId: weapon.id }];
      rareCase.lastLoot = now;
    }
  });
}

function cleanupOldLoot() {
  const now = Date.now();

  while (loot.length > 50) {
    loot.shift();
  }

  loot = loot.filter(l => {
    if (l.type === 'corpse' && now - l.deathTime > 30000) {
      return false;
    }
    return true;
  });
}

const server = http.createServer((req, res) => {
  let filePath = req.url;
  if (filePath === '/') {
    filePath = '/index.html';
  }

  filePath = path.join(__dirname, 'public', filePath);

  const extname = String(path.extname(filePath)).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css'
  };

  const contentType = mimeTypes[extname] || 'application/octet-stream';

  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        res.writeHead(404);
        res.end('File not found');
      } else {
        res.writeHead(500);
        res.end('Server error: ' + error.code);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
  const playerId = nextPlayerId++;
  const baseId = playerId % 4;
  const base = BASES[baseId];

  players[playerId] = {
    id: playerId,
    x: base.x + 2,
    y: base.y + 2,
    hp: 100,
    dead: false,
    baseId: baseId,
    equippedWeapon: 'grey_pistol',
    secondaryWeapon: null,
    ammo: WEAPONS.grey_pistol.magSize,
    reloading: false,
    reloadTimer: 0,
    bandaging: false,
    bandageTimer: 0,
    bandages: 0,
    inventory: [],
    stash: [],
    aimX: base.x + 2,
    aimY: base.y + 2,
    shooting: false,
    lastShot: 0,
    charging: false,
    chargeStart: 0,
    deathTime: 0,
    lastHit: 0,
    input: { up: false, down: false, left: false, right: false }
  };

  ws.send(JSON.stringify({
    type: 'join_accepted',
    playerId: playerId,
    baseId: baseId
  }));

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      if (data.type === 'input_state') {
        const player = players[playerId];
        if (player) {
          player.input = {
            up: data.up,
            down: data.down,
            left: data.left,
            right: data.right,
            aimX: data.aimX,
            aimY: data.aimY
          };
          player.shooting = data.shoot;
          if (data.reload && !player.reloading && !player.bandaging) {
            const weapon = WEAPONS[player.equippedWeapon];
            if (weapon && player.ammo < weapon.magSize) {
              player.reloading = true;
              player.reloadTimer = weapon.reloadTime;
            }
          }
          if (data.heal && !player.bandaging && !player.reloading && player.bandages > 0 && player.hp < 100) {
            player.bandaging = true;
            player.bandageTimer = 2.0;
          }
          if (data.swap) {
            const temp = player.equippedWeapon;
            player.equippedWeapon = player.secondaryWeapon;
            player.secondaryWeapon = temp;
            const weapon = WEAPONS[player.equippedWeapon];
            player.ammo = weapon ? weapon.magSize : 0;
            player.reloading = false;
          }
          if (data.interact) {
            handleInteract(playerId);
          }
          if (data.respawn && player.dead && Date.now() - player.deathTime >= 3000) {
            respawnPlayer(playerId);
          }
        }
      } else if (data.type === 'inventory_action') {
        console.log('Received inventory_action:', data.action);
        handleInventoryAction(playerId, data.action);
      }
    } catch (e) {
      console.error('Error parsing message:', e);
    }
  });

  ws.on('close', () => {
    delete players[playerId];
  });
});

function handleInteract(playerId) {
  const player = players[playerId];
  if (!player || player.dead) return;

  for (let i = loot.length - 1; i >= 0; i--) {
    const l = loot[i];
    if (distance(player.x, player.y, l.x, l.y) < 2) {
      player.nearbyLoot = l.id;
      return;
    }
  }

  player.nearbyLoot = null;
}

function handleInventoryAction(playerId, action) {
  const player = players[playerId];
  if (!player) {
    console.log('Player not found:', playerId);
    return;
  }
  console.log('Processing action:', action.type, 'for player:', playerId);

  if (action.type === 'pickup') {
    let lootItem = loot.find(l => l.id === action.lootId);
    let crateItem = crates.find(c => c.id === action.lootId);
    let rareCaseItem = rareCases.find(r => r.id === action.lootId);

    let container = lootItem || crateItem || rareCaseItem;
    if (!container) return;

    const item = container.items[action.itemIndex];
    if (!item) return;

    if (item.type === 'weapon') {
      if (!player.equippedWeapon) {
        player.equippedWeapon = item.weaponId;
        player.ammo = WEAPONS[item.weaponId].magSize;
      } else if (!player.secondaryWeapon && player.inventory.length < 5) {
        player.secondaryWeapon = item.weaponId;
      } else if (player.inventory.length < 5) {
        player.inventory.push(item.weaponId);
      }
    } else if (item.type === 'bandage') {
      if (player.bandages < 5) {
        player.bandages++;
      }
    }

    container.items.splice(action.itemIndex, 1);
    if (lootItem && lootItem.items.length === 0) {
      loot = loot.filter(l => l.id !== lootItem.id);
    }
  } else if (action.type === 'equip') {
    let fromItem = null;
    let fromCrate = null;
    if (action.from === 'inventory' && action.fromSlot !== undefined) {
      fromItem = player.inventory[action.fromSlot];
    } else if (action.from === 'secondary') {
      fromItem = player.secondaryWeapon;
    } else if (action.from === 'crate') {
      if (action.fromCrateId) {
        fromCrate = crates.find(c => c.id === action.fromCrateId);
      } else {
        fromCrate = isNearCrateServer(playerId);
      }
      if (fromCrate && fromCrate.items[action.fromSlot]) {
        fromItem = fromCrate.items[action.fromSlot];
      }
    } else if (action.from === 'stash' && action.fromSlot !== undefined) {
      fromItem = player.stash[action.fromSlot];
    }

    if (!fromItem) return;

    const temp = player.equippedWeapon;
    player.equippedWeapon = fromItem.weaponId;
    player.ammo = WEAPONS[fromItem.weaponId].magSize;

    if (action.from === 'inventory' && action.fromSlot !== undefined) {
      player.inventory[action.fromSlot] = temp;
    } else if (action.from === 'secondary') {
      player.secondaryWeapon = temp;
    } else if (action.from === 'crate' && fromCrate) {
      fromCrate.items.splice(action.fromSlot, 1);
    } else if (action.from === 'stash' && action.fromSlot !== undefined) {
      player.stash.splice(action.fromSlot, 1);
    }
  } else if (action.type === 'stash') {
    if (isInBase(playerId, player.x, player.y)) {
      if (action.from === 'equipped' && player.equippedWeapon) {
        if (player.stash.length < 10) {
          player.stash.push(WEAPONS[player.equippedWeapon]);
          player.equippedWeapon = null;
          player.ammo = 0;
        }
      } else if (action.from === 'inventory' && action.slot !== undefined) {
        if (player.stash.length < 10) {
          player.stash.push(WEAPONS[player.inventory[action.slot]]);
          player.inventory.splice(action.slot, 1);
        }
      } else if (action.from === 'stash' && action.slot !== undefined) {
        if (player.inventory.length < 5) {
          player.inventory.push(player.stash[action.slot].id);
          player.stash.splice(action.slot, 1);
        }
      }
    }
  } else if (action.type === 'drop') {
    if (action.from === 'equipped' && player.equippedWeapon) {
      loot.push(createLoot(player.x, player.y, [{ type: 'weapon', weaponId: player.equippedWeapon }]));
      player.equippedWeapon = null;
      player.ammo = 0;
    } else if (action.from === 'inventory' && action.slot !== undefined) {
      loot.push(createLoot(player.x, player.y, [{ type: 'weapon', weaponId: player.inventory[action.slot] }]));
      player.inventory.splice(action.slot, 1);
    }
  } else if (action.type === 'move') {
    let fromItem = null;
    let fromCrate = null;
    if (action.from === 'inventory' && action.fromSlot !== undefined) {
      fromItem = player.inventory[action.fromSlot];
    } else if (action.from === 'equipped') {
      fromItem = player.equippedWeapon;
    } else if (action.from === 'secondary') {
      fromItem = player.secondaryWeapon;
    } else if (action.from === 'stash' && action.fromSlot !== undefined) {
      fromItem = player.stash[action.fromSlot];
    } else if (action.from === 'crate') {
      if (action.fromCrateId) {
        fromCrate = crates.find(c => c.id === action.fromCrateId);
      } else {
        fromCrate = isNearCrateServer(playerId);
      }
      if (fromCrate && fromCrate.items[action.fromSlot]) {
        fromItem = fromCrate.items[action.fromSlot];
      }
    }

    if (!fromItem) return;

    if (action.to === 'inventory' && action.toSlot !== undefined) {
      if (fromItem.type === 'bandage') {
        if (player.bandages < 5) player.bandages++;
      } else {
        player.inventory[action.toSlot] = fromItem.weaponId;
      }
    } else if (action.to === 'stash' && action.toSlot !== undefined) {
      if (isInBase(playerId, player.x, player.y)) {
        player.stash[action.toSlot] = WEAPONS[fromItem.weaponId];
      }
    } else if (action.to === 'crate') {
      const crate = isNearCrateServer(playerId);
      if (crate) {
        crate.items[action.toSlot] = fromItem;
      }
    }

    if (action.from === 'inventory' && action.fromSlot !== undefined) {
      player.inventory.splice(action.fromSlot, 1);
    } else if (action.from === 'equipped') {
      player.equippedWeapon = null;
      player.ammo = 0;
    } else if (action.from === 'secondary') {
      player.secondaryWeapon = null;
    } else if (action.from === 'stash' && action.fromSlot !== undefined) {
      player.stash.splice(action.fromSlot, 1);
    } else if (action.from === 'crate' && fromCrate) {
      fromCrate.items.splice(action.fromSlot, 1);
    }
  } else if (action.type === 'swap') {
    let fromItem = null;
    let fromCrate = null;
    if (action.from === 'inventory' && action.fromSlot !== undefined) {
      fromItem = player.inventory[action.fromSlot];
    } else if (action.from === 'equipped') {
      fromItem = player.equippedWeapon;
    } else if (action.from === 'secondary') {
      fromItem = player.secondaryWeapon;
    } else if (action.from === 'stash' && action.fromSlot !== undefined) {
      fromItem = player.stash[action.fromSlot];
    } else if (action.from === 'crate') {
      if (action.fromCrateId) {
        fromCrate = crates.find(c => c.id === action.fromCrateId);
      } else {
        fromCrate = isNearCrateServer(playerId);
      }
      if (fromCrate && fromCrate.items[action.fromSlot]) {
        fromItem = fromCrate.items[action.fromSlot];
      }
    }

    let toItem = null;
    let toCrate = null;
    if (action.to === 'inventory' && action.toSlot !== undefined) {
      toItem = player.inventory[action.toSlot];
    } else if (action.to === 'stash' && action.toSlot !== undefined) {
      toItem = player.stash[action.toSlot];
    } else if (action.to === 'crate') {
      toCrate = isNearCrateServer(playerId);
      if (toCrate && toCrate.items[action.toSlot]) {
        toItem = toCrate.items[action.toSlot];
      }
    }

    if (!fromItem || !toItem) return;

    if (action.to === 'inventory' && action.toSlot !== undefined) {
      player.inventory[action.toSlot] = fromItem.weaponId;
    } else if (action.to === 'stash' && action.toSlot !== undefined) {
      if (isInBase(playerId, player.x, player.y)) {
        player.stash[action.toSlot] = WEAPONS[fromItem.weaponId];
      }
    } else if (action.to === 'crate' && toCrate) {
      toCrate.items[action.toSlot] = fromItem;
    }

    if (action.from === 'inventory' && action.fromSlot !== undefined) {
      player.inventory[action.fromSlot] = toItem.weaponId;
    } else if (action.from === 'equipped') {
      player.equippedWeapon = toItem.weaponId;
      player.ammo = WEAPONS[toItem.weaponId].magSize;
    } else if (action.from === 'secondary') {
      player.secondaryWeapon = toItem.weaponId;
    } else if (action.from === 'stash' && action.fromSlot !== undefined) {
      player.stash[action.fromSlot] = WEAPONS[toItem.weaponId];
    } else if (action.from === 'crate' && fromCrate) {
      fromCrate.items[action.fromSlot] = toItem;
    }
  } else if (action.type === 'equip_secondary') {
    let fromItem = null;
    let fromCrate = null;
    if (action.from === 'inventory' && action.fromSlot !== undefined) {
      fromItem = player.inventory[action.fromSlot];
    } else if (action.from === 'equipped') {
      fromItem = player.equippedWeapon;
    } else if (action.from === 'crate') {
      if (action.fromCrateId) {
        fromCrate = crates.find(c => c.id === action.fromCrateId);
      } else {
        fromCrate = isNearCrateServer(playerId);
      }
      if (fromCrate && fromCrate.items[action.fromSlot]) {
        fromItem = fromCrate.items[action.fromSlot];
      }
    } else if (action.from === 'stash' && action.fromSlot !== undefined) {
      fromItem = player.stash[action.fromSlot];
    }

    if (!fromItem) return;

    const temp = player.secondaryWeapon;
    player.secondaryWeapon = fromItem.weaponId;

    if (action.from === 'inventory' && action.fromSlot !== undefined) {
      player.inventory[action.fromSlot] = temp;
    } else if (action.from === 'equipped') {
      player.equippedWeapon = temp;
      player.ammo = player.equippedWeapon ? WEAPONS[player.equippedWeapon].magSize : 0;
    } else if (action.from === 'crate' && fromCrate) {
      fromCrate.items.splice(action.fromSlot, 1);
    } else if (action.from === 'stash' && action.fromSlot !== undefined) {
      player.stash.splice(action.fromSlot, 1);
    }
  }
}

let lastTick = 0;
let lastSnapshot = 0;

function gameLoop(timestamp) {
  const dt = 1 / TICK_RATE;

  if (timestamp - lastTick >= 1000 / TICK_RATE) {
    for (const playerId in players) {
      const player = players[playerId];
      if (player.input) {
        updatePlayer(parseInt(playerId), player.input, dt);
      }
    }

    updateBullets(dt);
    updateAirdrop(dt);
    updateCrates(dt);
    cleanupOldLoot();

    lastTick = timestamp;
  }

  if (timestamp - lastSnapshot >= 1000 / SNAPSHOT_RATE) {
    const snapshot = {
      type: 'world_snapshot',
      players: Object.values(players).map(p => ({
        id: p.id,
        x: p.x,
        y: p.y,
        hp: p.hp,
        dead: p.dead,
        baseId: p.baseId,
        equippedWeapon: p.equippedWeapon,
        secondaryWeapon: p.secondaryWeapon,
        ammo: p.ammo,
        reloading: p.reloading,
        bandaging: p.bandaging,
        bandages: p.bandages,
        charging: p.charging,
        inventory: p.inventory,
        stash: p.stash
      })),
      bullets: bullets,
      loot: loot,
      crates: crates,
      rareCases: rareCases,
      airdropState: airdropState,
      map: map,
      time: timestamp
    };

    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(snapshot));
      }
    });

    for (const playerId in players) {
      const player = players[playerId];
      if (player.lastHit && Date.now() - player.lastHit < 100) {
        const client = [...wss.clients].find(c => {
          return c.readyState === WebSocket.OPEN;
        });
        if (client) {
          client.send(JSON.stringify({
            type: 'event',
            eventType: 'hitmarker'
          }));
        }
      }
    }

    lastSnapshot = timestamp;
  }

  setImmediate(() => gameLoop(Date.now()));
}

generateMap();
spawnCrates();

server.listen(PORT, () => {
  console.log(`APEX RAIDERS server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});

gameLoop(Date.now());
