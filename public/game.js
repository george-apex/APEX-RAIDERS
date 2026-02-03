const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE_SIZE = 48;
const MAP_WIDTH = 124;
const MAP_HEIGHT = 124;

const RARITY_COLORS = {
  common: '#9A9A9A',
  uncommon: '#2ECC71',
  rare: '#3498DB',
  legendary: '#F1C40F'
};

const WEAPON_NAMES = {
  grey_pistol: 'Pistol',
  grey_ar: 'Assault Rifle',
  grey_shotgun: 'Shotgun',
  green_pistol: 'Pistol',
  green_ar: 'Assault Rifle',
  green_shotgun: 'Sawn-off',
  green_sniper: 'Bolt Sniper',
  blue_pistol: 'Pistol',
  blue_ar: 'Assault Rifle',
  blue_shotgun: 'Pump Shotgun',
  blue_sniper: 'Mag-fed Sniper',
  gold_revolver: 'Revolver',
  gold_machine_pistol: 'Machine Pistol',
  gold_slug_shotgun: 'Slug DB',
  gold_auto_shotgun: 'Auto Shotgun',
  gold_aug: 'AUG',
  gold_lmg: 'LMG',
  gold_railgun: 'Railgun',
  gold_dmr: 'DMR'
};

const WEAPON_RARITY = {
  grey_pistol: 'common',
  grey_ar: 'common',
  grey_shotgun: 'common',
  green_pistol: 'uncommon',
  green_ar: 'uncommon',
  green_shotgun: 'uncommon',
  green_sniper: 'uncommon',
  blue_pistol: 'rare',
  blue_ar: 'rare',
  blue_shotgun: 'rare',
  blue_sniper: 'rare',
  gold_revolver: 'legendary',
  gold_machine_pistol: 'legendary',
  gold_slug_shotgun: 'legendary',
  gold_auto_shotgun: 'legendary',
  gold_aug: 'legendary',
  gold_lmg: 'legendary',
  gold_railgun: 'legendary',
  gold_dmr: 'legendary'
};

let ws;
let playerId;
let baseId;
let players = {};
let bullets = [];
let loot = [];
let crates = [];
let rareCases = [];
let airdropState = null;
let map = null;

let cameraX = 0;
let cameraY = 0;
let mouseX = 0;
let mouseY = 0;

let input = {
  up: false,
  down: false,
  left: false,
  right: false,
  shoot: false,
  reload: false,
  swap: false,
  heal: false
};

let localPlayer = null;
let inventoryPanelOpen = false;
let nearbyCrate = null;
let respawnCountdown = 3;
let selectedItem = null;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function connect() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${protocol}//${window.location.host}`);

  ws.onopen = () => {
    console.log('Connected to server');
  };

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);

    if (data.type === 'join_accepted') {
      playerId = data.playerId;
      baseId = data.baseId;
      console.log('Joined as player', playerId, 'in base', baseId);
    } else if (data.type === 'world_snapshot') {
      players = {};
      data.players.forEach(p => {
        players[p.id] = p;
        if (p.id === playerId) {
          localPlayer = p;
        }
      });
      bullets = data.bullets;
      loot = data.loot;
      crates = data.crates || [];
      rareCases = data.rareCases || [];
      airdropState = data.airdropState;
      if (data.map) {
        map = data.map;
      }
    } else if (data.type === 'event') {
      if (data.eventType === 'hitmarker') {
        showHitmarker();
      }
    }
  };

  ws.onclose = () => {
    console.log('Disconnected from server');
    setTimeout(connect, 3000);
  };
}

connect();

function sendInput() {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;

  const worldMouseX = cameraX + mouseX;
  const worldMouseY = cameraY + mouseY;
  const aimTileX = worldMouseX / TILE_SIZE;
  const aimTileY = worldMouseY / TILE_SIZE;

  ws.send(JSON.stringify({
    type: 'input_state',
    up: input.up,
    down: input.down,
    left: input.left,
    right: input.right,
    aimX: aimTileX,
    aimY: aimTileY,
    shoot: input.shoot,
    reload: input.reload,
    swap: input.swap,
    heal: input.heal
  }));

  input.reload = false;
  input.swap = false;
  input.heal = false;
}

document.addEventListener('keydown', (e) => {
  switch(e.key.toLowerCase()) {
    case 'w':
    case 'arrowup':
      input.up = true;
      break;
    case 's':
    case 'arrowdown':
      input.down = true;
      break;
    case 'a':
    case 'arrowleft':
      input.left = true;
      break;
    case 'd':
    case 'arrowright':
      input.right = true;
      break;
    case 'r':
      input.reload = true;
      break;
    case 'e':
      toggleInventoryPanel();
      break;
    case 'q':
      input.swap = true;
      break;
    case 'h':
      input.heal = true;
      break;
  }
});

document.addEventListener('keyup', (e) => {
  switch(e.key.toLowerCase()) {
    case 'w':
    case 'arrowup':
      input.up = false;
      break;
    case 's':
    case 'arrowdown':
      input.down = false;
      break;
    case 'a':
    case 'arrowleft':
      input.left = false;
      break;
    case 'd':
    case 'arrowright':
      input.right = false;
      break;
  }
});

canvas.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    input.shoot = true;
  }
});

canvas.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    input.shoot = false;
  }
});

document.addEventListener('contextmenu', (e) => e.preventDefault());

function toggleInventoryPanel() {
  if (localPlayer && !localPlayer.dead) {
    inventoryPanelOpen = !inventoryPanelOpen;
    document.getElementById('inventory-panel').style.display = inventoryPanelOpen ? 'block' : 'none';
    if (inventoryPanelOpen) {
      updateInventoryPanel();
    }
  }
}

function updateInventoryPanel() {
  if (!localPlayer) return;

  const equippedSlot = document.getElementById('slot-equipped');
  const secondarySlot = document.getElementById('slot-secondary');
  const inventorySlots = document.getElementById('inventory-slots');
  const stashSlots = document.getElementById('stash-slots');

  equippedSlot.textContent = localPlayer.equippedWeapon ? WEAPON_NAMES[localPlayer.equippedWeapon] : '-';
  equippedSlot.className = `slot ${localPlayer.equippedWeapon ? WEAPON_RARITY[localPlayer.equippedWeapon] : ''}`;
  if (selectedItem && selectedItem.location === 'equipped') {
    equippedSlot.style.outline = '3px solid #f1c40f';
  } else {
    equippedSlot.style.outline = '';
  }
  equippedSlot.onclick = () => handleSlotClick('equipped', null);

  secondarySlot.textContent = localPlayer.secondaryWeapon ? WEAPON_NAMES[localPlayer.secondaryWeapon] : '-';
  secondarySlot.className = `slot ${localPlayer.secondaryWeapon ? WEAPON_RARITY[localPlayer.secondaryWeapon] : ''}`;
  if (selectedItem && selectedItem.location === 'secondary') {
    secondarySlot.style.outline = '3px solid #f1c40f';
  } else {
    secondarySlot.style.outline = '';
  }
  secondarySlot.onclick = () => handleSlotClick('secondary', null);

  inventorySlots.innerHTML = '';
  const inventory = localPlayer.inventory || [];
  for (let i = 0; i < 5; i++) {
    const slot = document.createElement('div');
    slot.className = 'slot';
    if (inventory[i]) {
      slot.textContent = WEAPON_NAMES[inventory[i]];
      slot.className = `slot ${WEAPON_RARITY[inventory[i]]}`;
    }
    if (selectedItem && selectedItem.location === 'inventory' && selectedItem.slot === i) {
      slot.style.outline = '3px solid #f1c40f';
    } else {
      slot.style.outline = '';
    }
    slot.onclick = () => handleSlotClick('inventory', i);
    inventorySlots.appendChild(slot);
  }

  stashSlots.innerHTML = '';
  const crate = isNearCrate();
  if (crate) {
    const crateItems = crate.items || [];
    for (let i = 0; i < crateItems.length; i++) {
      const slot = document.createElement('div');
      slot.className = 'slot';
      const item = crateItems[i];
      if (item.type === 'weapon') {
        slot.textContent = WEAPON_NAMES[item.weaponId];
        slot.className = `slot ${WEAPON_RARITY[item.weaponId]}`;
      } else {
        slot.textContent = 'Bandage';
        slot.className = 'slot common';
      }
      if (selectedItem && selectedItem.location === 'crate' && selectedItem.slot === i) {
        slot.style.outline = '3px solid #f1c40f';
      } else {
        slot.style.outline = '';
      }
      slot.onclick = () => handleSlotClick('crate', i);
      stashSlots.appendChild(slot);
    }
  } else if (isInBase()) {
    const stash = localPlayer.stash || [];
    for (let i = 0; i < 10; i++) {
      const slot = document.createElement('div');
      slot.className = 'slot';
      if (stash[i]) {
        slot.textContent = WEAPON_NAMES[stash[i].id];
        slot.className = `slot ${WEAPON_RARITY[stash[i].id]}`;
      }
      if (selectedItem && selectedItem.location === 'stash' && selectedItem.slot === i) {
        slot.style.outline = '3px solid #f1c40f';
      } else {
        slot.style.outline = '';
      }
      slot.onclick = () => handleSlotClick('stash', i);
      stashSlots.appendChild(slot);
    }
  } else {
    stashSlots.innerHTML = '<div style="color: #666; font-size: 10px; text-align: center;">Enter base to access</div>';
  }
}

function handleSlotClick(location, slot) {
  if (!selectedItem) {
    if (location === 'crate') {
      const crate = isNearCrate();
      if (crate && crate.items[slot]) {
        selectedItem = { location, slot, crateId: crate.id, item: crate.items[slot] };
      }
    } else if (location === 'stash') {
      const stash = localPlayer.stash || [];
      if (stash[slot]) {
        selectedItem = { location, slot, item: stash[slot] };
      }
    } else if (location === 'inventory') {
      const inventory = localPlayer.inventory || [];
      if (inventory[slot]) {
        selectedItem = { location, slot, item: { type: 'weapon', weaponId: inventory[slot] } };
      }
    } else if (location === 'equipped' && localPlayer.equippedWeapon) {
      selectedItem = { location, slot: null, item: { type: 'weapon', weaponId: localPlayer.equippedWeapon } };
    } else if (location === 'secondary' && localPlayer.secondaryWeapon) {
      selectedItem = { location, slot: null, item: { type: 'weapon', weaponId: localPlayer.secondaryWeapon } };
    }
    updateInventoryPanel();
    return;
  }

  if (selectedItem.location === location && selectedItem.slot === slot) {
    selectedItem = null;
    updateInventoryPanel();
    return;
  }

  if (selectedItem.item.type === 'bandage') {
    if (location === 'inventory' && !localPlayer.inventory[slot]) {
      const action = { type: 'move', from: selectedItem.location, fromSlot: selectedItem.slot, fromCrateId: selectedItem.crateId, to: 'inventory', toSlot: slot };
      console.log('Sending bandage move:', action);
      ws.send(JSON.stringify({
        type: 'inventory_action',
        action: action
      }));
    }
    selectedItem = null;
    updateInventoryPanel();
    return;
  }

  if (location === 'crate') {
    const crate = isNearCrate();
    if (crate && !crate.items[slot]) {
      const action = { type: 'move', from: selectedItem.location, fromSlot: selectedItem.slot, fromCrateId: selectedItem.crateId, to: 'crate', toSlot: slot };
      console.log('Sending move to crate:', action);
      ws.send(JSON.stringify({ type: 'inventory_action', action }));
    } else if (crate && crate.items[slot]) {
      const action = { type: 'swap', from: selectedItem.location, fromSlot: selectedItem.slot, fromCrateId: selectedItem.crateId, to: 'crate', toSlot: slot };
      console.log('Sending swap with crate:', action);
      ws.send(JSON.stringify({ type: 'inventory_action', action }));
    }
  } else if (location === 'stash') {
    const stash = localPlayer.stash || [];
    if (!stash[slot]) {
      const action = { type: 'move', from: selectedItem.location, fromSlot: selectedItem.slot, fromCrateId: selectedItem.crateId, to: 'stash', toSlot: slot };
      console.log('Sending move to stash:', action);
      ws.send(JSON.stringify({ type: 'inventory_action', action }));
    } else {
      const action = { type: 'swap', from: selectedItem.location, fromSlot: selectedItem.slot, fromCrateId: selectedItem.crateId, to: 'stash', toSlot: slot };
      console.log('Sending swap with stash:', action);
      ws.send(JSON.stringify({ type: 'inventory_action', action }));
    }
  } else if (location === 'inventory') {
    const inventory = localPlayer.inventory || [];
    if (!inventory[slot]) {
      const action = { type: 'move', from: selectedItem.location, fromSlot: selectedItem.slot, fromCrateId: selectedItem.crateId, to: 'inventory', toSlot: slot };
      console.log('Sending move to inventory:', action);
      ws.send(JSON.stringify({ type: 'inventory_action', action }));
    } else {
      const action = { type: 'swap', from: selectedItem.location, fromSlot: selectedItem.slot, fromCrateId: selectedItem.crateId, to: 'inventory', toSlot: slot };
      console.log('Sending swap with inventory:', action);
      ws.send(JSON.stringify({ type: 'inventory_action', action }));
    }
  } else if (location === 'equipped') {
    const action = { type: 'equip', from: selectedItem.location, fromSlot: selectedItem.slot, fromCrateId: selectedItem.crateId };
    console.log('Sending equip:', action);
    ws.send(JSON.stringify({ type: 'inventory_action', action }));
  } else if (location === 'secondary') {
    const action = { type: 'equip_secondary', from: selectedItem.location, fromSlot: selectedItem.slot, fromCrateId: selectedItem.crateId };
    console.log('Sending equip_secondary:', action);
    ws.send(JSON.stringify({ type: 'inventory_action', action }));
  }

  selectedItem = null;
  updateInventoryPanel();
}

function isInBase() {
  if (!localPlayer) return false;
  const bases = [
    { x: 8, y: 8, w: 4, h: 4 },
    { x: 112, y: 8, w: 4, h: 4 },
    { x: 8, y: 112, w: 4, h: 4 },
    { x: 112, y: 112, w: 4, h: 4 }
  ];
  const base = bases[localPlayer.baseId];
  return localPlayer.x >= base.x && localPlayer.x < base.x + base.w &&
         localPlayer.y >= base.y && localPlayer.y < base.y + base.h;
}

function isNearCrate() {
  if (!localPlayer) return null;
  for (const crate of crates) {
    const dist = Math.sqrt((localPlayer.x - crate.x) ** 2 + (localPlayer.y - crate.y) ** 2);
    if (dist < 2) {
      return crate;
    }
  }
  for (const rareCase of rareCases) {
    const dist = Math.sqrt((localPlayer.x - rareCase.x) ** 2 + (localPlayer.y - rareCase.y) ** 2);
    if (dist < 2) {
      return rareCase;
    }
  }
  return null;
}

function equipFromInventory(slot) {
  ws.send(JSON.stringify({
    type: 'inventory_action',
    action: { type: 'equip', from: 'inventory', slot }
  }));
  updateInventoryPanel();
}

function equipFromSlot(from) {
  ws.send(JSON.stringify({
    type: 'inventory_action',
    action: { type: 'equip', from }
  }));
  updateInventoryPanel();
}

function takeFromStash(slot) {
  ws.send(JSON.stringify({
    type: 'inventory_action',
    action: { type: 'stash', from: 'stash', slot }
  }));
  updateInventoryPanel();
}

function takeFromCrate(crateId, itemIndex) {
  ws.send(JSON.stringify({
    type: 'inventory_action',
    action: { type: 'pickup', lootId: crateId, itemIndex }
  }));
  updateInventoryPanel();
}

function showHitmarker() {
  const hitmarker = document.getElementById('hitmarker');
  hitmarker.style.display = 'block';
  setTimeout(() => {
    hitmarker.style.display = 'none';
  }, 100);
}

function updateHUD() {
  if (!localPlayer) return;

  const hpFill = document.getElementById('hp-fill');
  hpFill.style.width = `${localPlayer.hp}%`;

  const weaponInfo = document.getElementById('weapon-info');
  const weaponName = localPlayer.equippedWeapon ? WEAPON_NAMES[localPlayer.equippedWeapon] : '-';
  const magSize = localPlayer.equippedWeapon ? getMagSize(localPlayer.equippedWeapon) : '-';
  weaponInfo.textContent = `Weapon: ${weaponName} | Ammo: ${localPlayer.ammo}/${magSize}`;

  const bandageInfo = document.getElementById('bandage-info');
  bandageInfo.textContent = `Bandages: ${localPlayer.bandages} [H]`;

  const deathScreen = document.getElementById('death-screen');
  const respawnBtn = document.getElementById('respawn-btn');

  if (localPlayer.dead) {
    deathScreen.style.display = 'flex';
    const timeSinceDeath = Date.now() - localPlayer.deathTime;
    const remaining = Math.max(0, 3 - Math.floor(timeSinceDeath / 1000));
    respawnBtn.textContent = `RESPAWN (${remaining})`;
    respawnBtn.disabled = remaining > 0;
  } else {
    deathScreen.style.display = 'none';
  }

  const airdropIndicator = document.getElementById('airdrop-indicator');
  if (airdropState && airdropState.active && !airdropState.landed) {
    airdropIndicator.style.display = 'block';
  } else {
    airdropIndicator.style.display = 'none';
  }
}

function getMagSize(weaponId) {
  const magSizes = {
    grey_pistol: 8, grey_ar: 14, grey_shotgun: 5,
    green_pistol: 10, green_ar: 18, green_shotgun: 2, green_sniper: 1,
    blue_pistol: 12, blue_ar: 20, blue_shotgun: 7, blue_sniper: 5,
    gold_revolver: 6, gold_machine_pistol: 20, gold_slug_shotgun: 2,
    gold_auto_shotgun: 8, gold_aug: 18, gold_lmg: 60, gold_railgun: 3, gold_dmr: 10
  };
  return magSizes[weaponId] || '-';
}

document.addEventListener('DOMContentLoaded', () => {
  const respawnBtn = document.getElementById('respawn-btn');
  if (respawnBtn) {
    respawnBtn.addEventListener('click', () => {
      if (localPlayer && localPlayer.dead) {
        ws.send(JSON.stringify({ type: 'input_state', respawn: true }));
      }
    });
  }
});

function updateCamera() {
  if (!localPlayer) return;

  const targetX = localPlayer.x * TILE_SIZE - canvas.width / 2 + TILE_SIZE / 2;
  const targetY = localPlayer.y * TILE_SIZE - canvas.height / 2 + TILE_SIZE / 2;

  cameraX = targetX;
  cameraY = targetY;

  cameraX = Math.max(0, Math.min(MAP_WIDTH * TILE_SIZE - canvas.width, cameraX));
  cameraY = Math.max(0, Math.min(MAP_HEIGHT * TILE_SIZE - canvas.height, cameraY));
}

function getCameraOffset(weaponId) {
  const offsets = {
    green_sniper: canvas.width * 0.35,
    blue_sniper: canvas.width * 0.4,
    gold_aug: canvas.width * 0.2,
    gold_railgun: canvas.width * 0.45,
    gold_dmr: canvas.width * 0.35
  };
  return offsets[weaponId] || 0;
}

function render() {
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const startX = Math.floor(cameraX / TILE_SIZE);
  const startY = Math.floor(cameraY / TILE_SIZE);
  const endX = Math.min(MAP_WIDTH, startX + Math.ceil(canvas.width / TILE_SIZE) + 2);
  const endY = Math.min(MAP_HEIGHT, startY + Math.ceil(canvas.height / TILE_SIZE) + 2);

  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      const screenX = x * TILE_SIZE - cameraX;
      const screenY = y * TILE_SIZE - cameraY;
      renderTile(x, y, screenX, screenY);
    }
  }

  renderLoot();
  renderBullets();
  renderPlayers();
  renderAirdrop();
}

function renderTile(x, y, screenX, screenY) {
  const tile = getTileType(x, y);

  switch(tile) {
    case 0:
      ctx.fillStyle = '#4a7b45';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#3a6b35';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE - 4);
      break;
    case 1:
      ctx.fillStyle = '#6a6a6a';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#5a5a5a';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE - 6);
      ctx.fillStyle = '#4a4a4a';
      ctx.fillRect(screenX + 2, screenY + 2, TILE_SIZE - 4, TILE_SIZE - 10);
      break;
    case 2:
      ctx.fillStyle = '#4a7b45';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#3a6b35';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE - 4);
      ctx.fillStyle = '#1a331c';
      for (let i = 0; i < 6; i++) {
        const ox = (Math.sin(i * 1.3) * 8) + TILE_SIZE / 2;
        const oy = (Math.cos(i * 1.3) * 6) + TILE_SIZE / 2 - 2;
        ctx.beginPath();
        ctx.arc(ox, oy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2a4a2c';
      ctx.beginPath();
      ctx.arc(screenX + TILE_SIZE / 2, screenY + TILE_SIZE / 2 - 2, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a5a3c';
      ctx.beginPath();
      ctx.arc(screenX + TILE_SIZE / 2, screenY + TILE_SIZE / 2 - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 3:
      ctx.fillStyle = '#4a7b45';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      const hasLeft = getTileType(x - 1, y) === 3;
      const hasRight = getTileType(x + 1, y) === 3;
      const hasTop = getTileType(x, y - 1) === 3;
      const hasBottom = getTileType(x, y + 1) === 3;
      
      ctx.fillStyle = '#6B4423';
      if (hasLeft) ctx.fillRect(screenX, screenY + 4, 8, TILE_SIZE - 8);
      if (hasRight) ctx.fillRect(screenX + TILE_SIZE - 8, screenY + 4, 8, TILE_SIZE - 8);
      if (hasTop) ctx.fillRect(screenX + 4, screenY, TILE_SIZE - 8, 8);
      if (hasBottom) ctx.fillRect(screenX + 4, screenY + TILE_SIZE - 8, TILE_SIZE - 8, 8);
      
      if (!hasLeft && !hasRight && !hasTop && !hasBottom) {
        ctx.fillRect(screenX + 6, screenY + 6, 6, TILE_SIZE - 12);
        ctx.fillRect(screenX + 18, screenY + 6, 6, TILE_SIZE - 12);
      }
      
      ctx.fillStyle = '#8B5533';
      if (hasLeft) ctx.fillRect(screenX + 2, screenY + 6, 4, TILE_SIZE - 12);
      if (hasRight) ctx.fillRect(screenX + TILE_SIZE - 6, screenY + 6, 4, TILE_SIZE - 12);
      if (hasTop) ctx.fillRect(screenX + 6, screenY + 2, TILE_SIZE - 12, 4);
      if (hasBottom) ctx.fillRect(screenX + 6, screenY + TILE_SIZE - 6, TILE_SIZE - 12, 4);
      break;
    case 4:
      ctx.fillStyle = '#4a7b45';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#3a6b35';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE - 4);
      
      ctx.fillStyle = '#4D3027';
      ctx.fillRect(screenX + 20, screenY + 24, 6, 16);
      ctx.fillStyle = '#5D4037';
      ctx.fillRect(screenX + 22, screenY + 26, 4, 14);
      
      ctx.fillStyle = '#1E6D32';
      ctx.beginPath();
      ctx.arc(screenX + 23, screenY + 14, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2E7D32';
      ctx.beginPath();
      ctx.arc(screenX + 18, screenY + 10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(screenX + 28, screenY + 10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(screenX + 23, screenY + 6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#388E3C';
      ctx.beginPath();
      ctx.arc(screenX + 23, screenY + 12, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 5:
      ctx.fillStyle = '#4a7b45';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#3a6b35';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE - 4);
      
      const hasLeft5 = getTileType(x - 1, y) === 5;
      const hasRight5 = getTileType(x + 1, y) === 5;
      
      ctx.fillStyle = '#7a7a7a';
      ctx.fillRect(screenX, screenY + TILE_SIZE / 2, TILE_SIZE, TILE_SIZE / 2);
      ctx.fillStyle = '#6a6a6a';
      ctx.fillRect(screenX, screenY + TILE_SIZE / 2, TILE_SIZE, 4);
      
      if (hasLeft5) {
        ctx.fillRect(screenX, screenY + TILE_SIZE / 2 + 4, 8, TILE_SIZE / 2 - 4);
      } else {
        ctx.fillRect(screenX + 4, screenY + TILE_SIZE / 2 + 4, 6, TILE_SIZE / 2 - 4);
      }
      if (hasRight5) {
        ctx.fillRect(screenX + TILE_SIZE - 8, screenY + TILE_SIZE / 2 + 4, 8, TILE_SIZE / 2 - 4);
      } else {
        ctx.fillRect(screenX + TILE_SIZE - 10, screenY + TILE_SIZE / 2 + 4, 6, TILE_SIZE / 2 - 4);
      }
      break;
    case 6:
      ctx.fillStyle = '#4a7b45';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#3a6b35';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE - 4);
      
      const hasLeft6 = getTileType(x - 1, y) === 6;
      const hasRight6 = getTileType(x + 1, y) === 6;
      const hasTop6 = getTileType(x, y - 1) === 6;
      const hasBottom6 = getTileType(x, y + 1) === 6;
      
      ctx.fillStyle = '#555';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#666';
      ctx.fillRect(screenX + 2, screenY + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.fillStyle = '#777';
      ctx.fillRect(screenX + 4, screenY + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      
      if (!hasLeft6) {
        ctx.fillStyle = '#444';
        ctx.fillRect(screenX + 4, screenY + 6, 4, TILE_SIZE - 12);
      }
      if (!hasRight6) {
        ctx.fillStyle = '#444';
        ctx.fillRect(screenX + TILE_SIZE - 8, screenY + 6, 4, TILE_SIZE - 12);
      }
      if (!hasTop6) {
        ctx.fillStyle = '#444';
        ctx.fillRect(screenX + 6, screenY + 4, TILE_SIZE - 12, 4);
      }
      if (!hasBottom6) {
        ctx.fillStyle = '#444';
        ctx.fillRect(screenX + 6, screenY + TILE_SIZE - 8, TILE_SIZE - 12, 4);
      }
      break;
    case 7:
      ctx.fillStyle = '#1E88E5';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#1565C0';
      ctx.fillRect(screenX, screenY + TILE_SIZE - 6, TILE_SIZE, 6);
      ctx.fillStyle = '#42A5F5';
      ctx.beginPath();
      ctx.ellipse(screenX + 10, screenY + 20, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(screenX + 28, screenY + 12, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64B5F6';
      ctx.beginPath();
      ctx.arc(screenX + 14, screenY + 14, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(screenX + 24, screenY + 24, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(screenX + 20, screenY + 8, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 8:
      ctx.fillStyle = '#8D6E63';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#795548';
      ctx.fillRect(screenX, screenY + TILE_SIZE - 4, TILE_SIZE, 4);
      ctx.fillStyle = '#A1887F';
      ctx.fillRect(screenX + 2, screenY + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.fillStyle = '#BCAAA4';
      ctx.fillRect(screenX + 4, screenY + 4, 8, TILE_SIZE - 8);
      ctx.fillRect(screenX + 16, screenY + 4, 8, TILE_SIZE - 8);
      ctx.fillRect(screenX + 28, screenY + 4, 4, TILE_SIZE - 8);
      ctx.fillStyle = '#8D6E63';
      ctx.fillRect(screenX + 4, screenY + 18, 8, 3);
      ctx.fillRect(screenX + 16, screenY + 24, 8, 3);
      ctx.fillRect(screenX + 28, screenY + 12, 4, 3);
      break;
    case 9:
      ctx.fillStyle = '#5D4037';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#4E342E';
      ctx.fillRect(screenX, screenY + TILE_SIZE - 4, TILE_SIZE, 4);
      ctx.fillStyle = '#6D4C41';
      ctx.fillRect(screenX + 2, screenY + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.fillStyle = '#8D6E63';
      ctx.fillRect(screenX + 4, screenY + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      ctx.fillStyle = '#A1887F';
      ctx.fillRect(screenX + 8, screenY + 8, 6, 6);
      ctx.fillRect(screenX + 24, screenY + 8, 6, 6);
      ctx.fillRect(screenX + 8, screenY + 24, 6, 6);
      ctx.fillRect(screenX + 24, screenY + 24, 6, 6);
      ctx.fillRect(screenX + 16, screenY + 16, 6, 6);
      break;
    default:
      ctx.fillStyle = '#4a7b45';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#3a6b35';
      ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE - 4);
  }
}

function getTileType(x, y) {
  if (!map || !map[y] || map[y][x] === undefined) {
    return 0;
  }
  return map[y][x];
}

function renderPlayers() {
  for (const id in players) {
    const player = players[id];
    if (player.dead) continue;

    const screenX = player.x * TILE_SIZE - cameraX;
    const screenY = player.y * TILE_SIZE - cameraY;

    if (screenX < -TILE_SIZE || screenX > canvas.width + TILE_SIZE ||
        screenY < -TILE_SIZE || screenY > canvas.height + TILE_SIZE) {
      continue;
    }

    if (id != playerId && isInBush(player.x, player.y) && !isInBush(localPlayer.x, localPlayer.y)) {
      const dist = Math.sqrt((player.x - localPlayer.x) ** 2 + (player.y - localPlayer.y) ** 2);
      if (dist > 1) continue;
    }

    const playerColor = id === playerId ? '#00d4ff' : '#ff4444';
    const playerSize = TILE_SIZE - 2;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(screenX + TILE_SIZE / 2, screenY + TILE_SIZE - 1, playerSize / 2, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = playerColor;
    ctx.beginPath();
    ctx.arc(screenX + TILE_SIZE / 2, screenY + TILE_SIZE / 2, playerSize / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (player.charging) {
      ctx.strokeStyle = '#f1c40f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(screenX + TILE_SIZE / 2, screenY + TILE_SIZE / 2, playerSize / 2 + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function isInBush(x, y) {
  const tile = getTileType(Math.floor(x), Math.floor(y));
  return tile === 2;
}

function renderBullets() {
  for (const bullet of bullets) {
    const screenX = bullet.x * TILE_SIZE - cameraX;
    const screenY = bullet.y * TILE_SIZE - cameraY;

    if (screenX < -10 || screenX > canvas.width + 10 ||
        screenY < -10 || screenY > canvas.height + 10) {
      continue;
    }

    ctx.fillStyle = '#ffff00';
    ctx.shadowColor = '#ffff00';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(screenX, screenY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function renderLoot() {
  for (const l of loot) {
    const screenX = l.x * TILE_SIZE - cameraX;
    const screenY = l.y * TILE_SIZE - cameraY;

    if (screenX < -TILE_SIZE || screenX > canvas.width + TILE_SIZE ||
        screenY < -TILE_SIZE || screenY > canvas.height + TILE_SIZE) {
      continue;
    }

    const weaponItem = l.items.find(item => item.type === 'weapon');
    if (weaponItem) {
      const rarity = WEAPON_RARITY[weaponItem.weaponId];
      ctx.fillStyle = RARITY_COLORS[rarity];
      ctx.shadowColor = RARITY_COLORS[rarity];
      ctx.shadowBlur = 8;
      ctx.fillRect(screenX + 1, screenY + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(screenX + 1, screenY + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 5;
      ctx.fillRect(screenX + 3, screenY + 3, TILE_SIZE - 6, TILE_SIZE - 6);
      ctx.shadowBlur = 0;
    }
  }

  for (const crate of crates) {
    const screenX = crate.x * TILE_SIZE - cameraX;
    const screenY = crate.y * TILE_SIZE - cameraY;

    if (screenX < -TILE_SIZE || screenX > canvas.width + TILE_SIZE ||
        screenY < -TILE_SIZE || screenY > canvas.height + TILE_SIZE) {
      continue;
    }

    ctx.fillStyle = '#8B4513';
    ctx.fillRect(screenX + 2, screenY + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.strokeStyle = '#5D3A1A';
    ctx.lineWidth = 2;
    ctx.strokeRect(screenX + 2, screenY + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = '#A0522D';
    ctx.fillRect(screenX + 8, screenY + 8, TILE_SIZE - 16, TILE_SIZE - 16);
  }

  for (const rareCase of rareCases) {
    const screenX = rareCase.x * TILE_SIZE - cameraX;
    const screenY = rareCase.y * TILE_SIZE - cameraY;

    if (screenX < -TILE_SIZE || screenX > canvas.width + TILE_SIZE ||
        screenY < -TILE_SIZE || screenY > canvas.height + TILE_SIZE) {
      continue;
    }

    ctx.fillStyle = '#3498DB';
    ctx.shadowColor = '#3498DB';
    ctx.shadowBlur = 10;
    ctx.fillRect(screenX + 1, screenY + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(screenX + 1, screenY + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.shadowBlur = 0;
  }
}

function renderAirdrop() {
  if (!airdropState || !airdropState.active) return;

  const screenX = airdropState.targetX * TILE_SIZE - cameraX;
  const screenY = airdropState.targetY * TILE_SIZE - cameraY;

  if (screenX < -TILE_SIZE || screenX > canvas.width + TILE_SIZE ||
      screenY < -TILE_SIZE || screenY > canvas.height + TILE_SIZE) {
    return;
  }

  if (airdropState.landed) {
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
  } else {
    ctx.fillStyle = '#f39c12';
    ctx.beginPath();
    ctx.arc(screenX + TILE_SIZE / 2, screenY + TILE_SIZE / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function gameLoop() {
  sendInput();
  updateCamera();
  render();
  updateHUD();
  requestAnimationFrame(gameLoop);
}

gameLoop();
