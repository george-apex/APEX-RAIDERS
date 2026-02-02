# APEX RAIDERS

Top-down extraction-lite PvP shooter for LAN play.

## Features

- **2-4 Player LAN Multiplayer**: Join via local network
- **4 Bases**: Safe zones with healing (5 HP/sec) and weapon stashes
- **20+ Weapons**: Across 4 rarity tiers (Common, Uncommon, Rare, Legendary)
- **Loot System**: Crates, rare cases, and airdrops
- **Bush Stealth**: Hide in bushes to avoid detection
- **Full Combat**: Projectiles, hitscan (railgun), damage falloff, reload mechanics

## Controls

- **WASD**: Move
- **Mouse**: Aim
- **Left Click**: Shoot
- **R**: Reload
- **F**: Interact / Loot
- **E**: Inventory
- **Q**: Swap weapons
- **H**: Heal with bandage

## How to Run

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

3. Open browser:
- Host: `http://localhost:3000`
- Other players: `http://YOUR_IP:3000`

## Game Rules

- Each player has a personal base (only you can enter)
- Bases heal 5 HP/sec and block all bullets
- Death drops all carried weapons and bandages
- Respawn after 3 seconds back in your base
- Stash holds 10 weapons (safe storage)
- Personal inventory holds 5 weapons + 5 bandages
- Bushes hide you unless enemy is also in bush or within 1 tile

## Weapon Tiers

- **Common (Grey)**: Pistol, Assault Rifle, Shotgun
- **Uncommon (Green)**: Pistol, Assault Rifle, Sawn-off Shotgun, Bolt Sniper
- **Rare (Blue)**: Pistol, Assault Rifle, Pump Shotgun, Mag-fed Sniper
- **Legendary (Gold)**: Revolver, Machine Pistol, Slug DB, Auto Shotgun, AUG, LMG, Railgun, DMR

## Loot Spawns

- **Weapon Crates**: 15 min respawn (70% Common, 30% Uncommon)
- **Rare Cases**: 20 min respawn (80% Rare, 20% Uncommon)
- **Airdrops**: Every 3-5 min (Legendary weapon only)
