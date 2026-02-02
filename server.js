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
  { id: 0, x: 8, y: 8, width: 4, height: 4, doorX: 9, doorY: 12 },
  { id: 1, x: 112, y: 8, width: 4, height: 4, doorX: 113, doorY: 12 },
  { id: 2, x: 8, y: 112, width: 4, height: 4, doorX: 9, doorY: 111 },
  { id: 3, x: 112, y: 112, width: 4, height: 4, doorX: 113, doorY: 111 }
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

  for (let y = 0; y < MAP_HEIGHT; y++) {
    map[y][62] = TILE_TYPES.RIVER;
  }

  for (let x = 0; x < MAP_WIDTH; x++) {
    map[62][x] = TILE_TYPES.RIVER;
  }

  map[62][62] = TILE_TYPES.RIVER;

  const bridgePositions = [
    { x: 62, y: 30 }, { x: 62, y: 31 },
    { x: 62, y: 93 }, { x: 62, y: 94 },
    { x: 30, y: 62 }, { x: 31, y: 62 },
    { x: 93, y: 62 }, { x: 94, y: 62 }
  ];

  bridgePositions.forEach(pos => {
    map[pos.y][pos.x] = TILE_TYPES.BRIDGE;
  });

  const ruinPositions = [
    { x: 20, y: 20, w: 6, h: 6 },
    { x: 98, y: 20, w: 6, h: 6 },
    { x: 20, y: 98, w: 6, h: 6 },
    { x: 98, y: 98, w: 6, h: 6 },
    { x: 50, y: 50, w: 8, h: 8 },
    { x: 66, y: 50, w: 8, h: 8 },
    { x: 50, y: 66, w: 8, h: 8 },
    { x: 66, y: 66, w: 8, h: 8 }
  ];

  ruinPositions.forEach(ruin => {
    for (let y = ruin.y; y < ruin.y + ruin.h; y++) {
      for (let x = ruin.x; x < ruin.x + ruin.w; x++) {
        if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH) {
          map[y][x] = TILE_TYPES.RUIN_FLOOR;
        }
      }
    }
  });

  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (map[y][x] === TILE_TYPES.GROUND) {
        const seed = (x * 374761393 + y * 668265263) % 1000;
        if (seed < 80) {
          map[y][x] = TILE_TYPES.BUSH;
        } else if (seed >= 80 && seed < 130) {
          map[y][x] = TILE_TYPES.TREE;
        } else if (seed >= 130 && seed < 170) {
          map[y][x] = TILE_TYPES.FENCE;
        }
      }
    }
  }

  ruinPositions.forEach(ruin => {
    for (let x = ruin.x; x < ruin.x + ruin.w; x++) {
      if (ruin.y > 0) {
        const seed = (x * 374761393 + (ruin.y - 1) * 668265263) % 100;
        if (seed < 70) {
          map[ruin.y - 1][x] = TILE_TYPES.FULL_WALL;
        } else if (seed < 85) {
          map[ruin.y - 1][x] = TILE_TYPES.HALF_WALL;
        }
      }
      if (ruin.y + ruin.h < MAP_HEIGHT) {
        const seed = (x * 374761393 + (ruin.y + ruin.h) * 668265263) % 100;
        if (seed < 70) {
          map[ruin.y + ruin.h][x] = TILE_TYPES.FULL_WALL;
        } else if (seed < 85) {
          map[ruin.y + ruin.h][x] = TILE_TYPES.HALF_WALL;
        }
      }
    }
    for (let y = ruin.y; y < ruin.y + ruin.h; y++) {
      if (ruin.x > 0) {
        const seed = ((ruin.x - 1) * 374761393 + y * 668265263) % 100;
        if (seed < 70) {
          map[y][ruin.x - 1] = TILE_TYPES.FULL_WALL;
        } else if (seed < 85) {
          map[y][ruin.x - 1] = TILE_TYPES.HALF_WALL;
        }
      }
      if (ruin.x + ruin.w < MAP_WIDTH) {
        const seed = ((ruin.x + ruin.w) * 374761393 + y * 668265263) % 100;
        if (seed < 70) {
          map[y][ruin.x + ruin.w] = TILE_TYPES.FULL_WALL;
        } else if (seed < 85) {
          map[y][ruin.x + ruin.w] = TILE_TYPES.HALF_WALL;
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
  const ruinPositions = [
    { x: 20, y: 20, w: 6, h: 6 },
    { x: 98, y: 20, w: 6, h: 6 },
    { x: 20, y: 98, w: 6, h: 6 },
    { x: 98, y: 98, w: 6, h: 6 },
    { x: 50, y: 50, w: 8, h: 8 },
    { x: 66, y: 50, w: 8, h: 8 },
    { x: 50, y: 66, w: 8, h: 8 },
    { x: 66, y: 66, w: 8, h: 8 }
  ];

  ruinPositions.forEach(ruin => {
    const crateX = ruin.x + Math.floor(ruin.w / 2);
    const crateY = ruin.y + Math.floor(ruin.h / 2);
    crates.push({
      id: nextLootId++,
      x: crateX,
      y: crateY,
      type: 'crate',
      respawnTime: 900000,
      lastLoot: 0
    });
  });

  const rareCasePositions = [
    { x: 58, y: 58 },
    { x: 66, y: 66 }
  ];

  rareCasePositions.forEach(pos => {
    rareCases.push({
      id: nextLootId++,
      x: pos.x,
      y: pos.y,
      type: 'rare_case',
      respawnTime: 1200000,
      lastLoot: 0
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
  const player = players[playerId];
  if (!player) return false;
  const base = BASES[player.baseId];
  if (!base) return false;
  return x >= base.x && x < base.x + base.width && y >= base.y && y < base.y + base.height;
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
    airdropState.targetX = 30 + Math.floor(Math.random() * 64);
    airdropState.targetY = 30 + Math.floor(Math.random() * 64);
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
    if (now - crate.lastLoot >= crate.respawnTime) {
      const isUncommon = Math.random() < 0.3;
      const weapon = getRandomWeapon(isUncommon ? 'uncommon' : 'common');
      const bandages = Math.random() < 0.2 ? 1 : (Math.random() < 0.05 ? 2 : 0);

      const items = [{ type: 'weapon', weaponId: weapon.id }];
      for (let i = 0; i < bandages; i++) {
        items.push({ type: 'bandage' });
      }

      loot.push(createLoot(crate.x, crate.y, items));
      crate.lastLoot = now;
    }
  });

  rareCases.forEach(rareCase => {
    if (now - rareCase.lastLoot >= rareCase.respawnTime) {
      const isRare = Math.random() < 0.8;
      const weapon = getRandomWeapon(isRare ? 'rare' : 'uncommon');
      loot.push(createLoot(rareCase.x, rareCase.y, [
        { type: 'weapon', weaponId: weapon.id }
      ]));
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
          if (data.inventory_action) {
            handleInventoryAction(playerId, data.inventory_action);
          }
          if (data.respawn && player.dead && Date.now() - player.deathTime >= 3000) {
            respawnPlayer(playerId);
          }
        }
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
  if (!player) return;

  if (action.type === 'pickup') {
    const lootItem = loot.find(l => l.id === action.lootId);
    if (!lootItem) return;

    const item = lootItem.items[action.itemIndex];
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

    lootItem.items.splice(action.itemIndex, 1);
    if (lootItem.items.length === 0) {
      loot = loot.filter(l => l.id !== lootItem.id);
    }
  } else if (action.type === 'equip') {
    if (action.from === 'inventory' && action.slot !== undefined) {
      const weaponId = player.inventory[action.slot];
      if (weaponId) {
        const temp = player.equippedWeapon;
        player.equippedWeapon = weaponId;
        player.inventory[action.slot] = temp;
        player.ammo = WEAPONS[weaponId].magSize;
      }
    } else if (action.from === 'secondary') {
      const temp = player.equippedWeapon;
      player.equippedWeapon = player.secondaryWeapon;
      player.secondaryWeapon = temp;
      player.ammo = player.equippedWeapon ? WEAPONS[player.equippedWeapon].magSize : 0;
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
      airdropState: airdropState,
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
