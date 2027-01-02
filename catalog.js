import { blueprint, doctrines } from './architecture.js'
export const factions = [
  [
    'Bastion',
    'Armored siege',
    '#ffb930',
    'Fortress minds built to outlast a planetary collapse.',
    '+22% ground armor · +15% structure health',
    'Anvil Forge Rampart Vanguard Citadel',
    'Mason Flint Outrider Nomad Fusilier Longshot Rivet Buckler Pike Badger Scorpion Maul Centurion Bulwark Jackal Strider Paladin Warden Goliath Hammer Atlas Kestrel Falcon Harrier Rook Condor Osprey Valkyrie Lance Mortar Ballista Sentinel Trebuchet Colossus Worldbreaker',
  ],
  [
    'Vesper',
    'Rapid assault',
    '#ff5345',
    'Hunter intelligences that predict and flank enemy formations.',
    '+20% movement · +18% missile damage',
    'Ash Ember Revenant Obsidian Eclipse',
    'Stitch Shade Razor Whisper Talon Needle Mender Fang Viper Sabre Stalker Reaper Cleaver Ravager Specter Banshee Marauder Phantom Fury Slayer Nemesis Wisp Shrike Raven Harpy Gargoyle Wraith Nightfall Spike Bane Impaler Watcher Hellfire Tyrant Starbane',
  ],
  [
    'Aether',
    'Precision fire',
    '#56dfff',
    'Orbital minds linked by a lattice of quantum sensors.',
    '+15% weapon range · +25% repair rate',
    'Ion Photon Zenith Aurora Helix',
    'Weaver Pulse Prism Ray Quasar Comet Halo Arc Nova Crescent Orbit Solstice Corona Aegis Glint Vector Archon Paragon Seraph Beacon Oracle Spark Lumen Cometfall Glider Aurora Zenith Ascendant Flux Zenithal Polaris Astrolabe Pulsar Titan Sunlance',
  ],
  [
    'Mire',
    'Swarm industry',
    '#b6e753',
    'A self-replicating network that consumes the ruins of lost worlds.',
    '−15% unit costs · 20% faster production',
    'Spore Brood Chitin Venom Hive',
    'Drone Mite Tick Wasp Hornet Thorn Leech Beetle Mantid Locust Adder Scarab Rhino Shellback Spider Stinger Shredder Widow Hydra Reaver Leviathan Gnat Dart Cicada Moth Bat Swallow Monarch Seed Blight Fangroot Watcherling Plague Devourer Broodqueen',
  ],
].map(([name, style, color, lore, bonus, prefix, names], id) => ({
  id,
  name,
  style,
  color,
  lore,
  bonus,
  prefix: prefix.split(' '),
  names: names.split(' '),
}))

// The Nexus keeps its original id for checkpoints and network frames.
export const BIODOME=21
export const oxygen={start:120,capacity:240,perDome:160,output:8}
export const groups = ['Factories', 'Resources', 'Defense', 'Support']
export const lines = ['Light', 'Armor', 'Mechs', 'Flight', 'Siege']
const structurePlans = [
  ['Assembly bay', 260, 1000, 'Light vehicles, scouts and field engineers'],
  ['Tank forge', 390, 1300, 'Tracked armor and missile carriers'],
  ['Walker foundry', 480, 1500, 'Combat mechs and assault walkers'],
  [
    'Flight deck',
    450,
    1200,
    'Trains aircraft and repairs one within 11 m at 12 HP/s',
  ],
  ['Siege works', 620, 1600, 'Artillery and signature war machines'],
  ['Metal drill', 140, 560, '+7 metal/s · +16 on an ore vein'],
  ['Solar array', 120, 420, '+19 energy/s'],
  ['Fusion stack', 410, 850, '+64 energy/s'],
  ['Refinery', 360, 760, 'Converts 20 energy/s into 16 metal/s'],
  ['Supply vault', 210, 950, '+2,000 metal and +4,000 energy capacity'],
  ['Pulse turret', 185, 760, 'Fast close defense', 18, 16, 0.48, 'pulse'],
  ['Rail tower', 365, 840, 'Long-range direct fire', 30, 93, 2.2, 'rail'],
  [
    'Flak battery',
    200,
    710,
    'Air targets only · explosive rounds',
    30,
    55,
    0.65,
    'flak',
  ],
  ['Missile guard', 320, 830, 'Intercepts hostile missiles within 25 m', 25],
  ['Rocket silo', 510, 920, 'Guided area bombardment', 39, 95, 3, 'missile'],
  ['Radar spire', 240, 580, 'Reveals enemies within 54 m'],
  ['Repair hub', 275, 780, 'Repairs nearby allies · 24 HP/s'],
  ['Shield relay', 400, 720, 'Allies within 15 m take 30% less damage'],
  ['Accelerator', 440, 880, 'Nearby factories work 35% faster'],
  ['Barrier wall', 55, 1500, 'Armored barricade · blocks ground movement'],
  ['Biodome', 240, 880, '+'+oxygen.output+' O₂/s · +'+oxygen.perDome+' O₂ storage for unit production'],
]
// Role, metal, health, speed, reach, damage, reload seconds, weapon
const frames = [
  ['Engineer', 85, 115, 5, 0, 0, 0, 'build'],
  ['Recon buggy', 54, 72, 10, 12, 6, 0.45, 'pulse'],
  ['Raider', 80, 100, 8, 13, 9, 0.44, 'pulse'],
  ['Skirmisher', 100, 135, 7, 17, 23, 1.2, 'shell'],
  ['Rocket bike', 125, 95, 8, 21, 34, 1.65, 'missile'],
  ['Marksman', 160, 90, 6, 27, 45, 2, 'rail'],
  ['Repair rover', 145, 155, 6, 0, 0, 0, 'repair'],
  ['Light tank', 120, 220, 6, 15, 25, 1, 'shell'],
  ['Tank hunter', 160, 185, 5, 21, 61, 2, 'rail'],
  ['Flak tank', 145, 215, 6, 25, 38, 0.66, 'flak'],
  ['Missile carrier', 195, 205, 5, 25, 46, 1.7, 'missile'],
  ['Battle tank', 235, 390, 4.6, 18, 55, 1.5, 'shell'],
  ['Heavy tank', 310, 560, 3.6, 20, 90, 2, 'shell'],
  ['Shield tank', 350, 600, 3.5, 13, 24, 0.9, 'shield'],
  ['Scout walker', 105, 140, 8, 13, 9, 0.36, 'pulse'],
  ['Lancer', 145, 196, 6.4, 18, 28, 1, 'rail'],
  ['Assault mech', 195, 295, 5, 16, 18, 0.48, 'pulse'],
  ['Flak walker', 185, 280, 5.5, 26, 54, 0.8, 'flak'],
  ['Siege mech', 330, 460, 4, 24, 82, 2, 'missile'],
  ['Brawler', 270, 525, 5.3, 10, 42, 0.7, 'plasma'],
  ['Titan mech', 480, 830, 3.5, 21, 95, 1.7, 'plasma'],
  ['Sensor drone', 90, 55, 12, 0, 0, 0, 'scan'],
  ['Interceptor', 130, 105, 12, 22, 28, 0.5, 'flak'],
  ['Gunship', 165, 158, 8, 15, 14, 0.5, 'pulse'],
  ['Strike jet', 220, 150, 10, 23, 53, 1.7, 'missile'],
  ['Bomber', 300, 230, 7, 9, 126, 2.5, 'bomb'],
  ['Repair drone', 195, 130, 9, 0, 0, 0, 'repair'],
  ['Air fortress', 510, 490, 4, 20, 88, 1.65, 'missile'],
  ['Rocket cart', 175, 130, 5, 29, 48, 2.2, 'missile'],
  ['Howitzer', 225, 175, 4, 34, 83, 3, 'mortar'],
  ['Rail crawler', 290, 225, 3.6, 36, 96, 2.8, 'rail'],
  ['Countermeasure rig', 240, 230, 5, 22, 0, 0, 'intercept'],
  ['Heavy artillery', 425, 275, 3, 45, 137, 3.8, 'mortar'],
  ['Dreadnought', 590, 770, 3.2, 28, 118, 2.1, 'shell'],
  ['Apex walker', 850, 1100, 3, 30, 150, 2.5, 'plasma'],
]
const apex = [
  ['Fortress walker', 'shell', 1450, 3, 30, 185, 2.7],
  ['Hunter walker', 'missile', 920, 5.8, 32, 112, 1.65],
  ['Prism walker', 'rail', 980, 3, 42, 217, 2.9],
  ['Swarm walker', 'plasma', 1200, 4, 23, 61, 0.77],
]
const price = (m, b, f) => ({
  m: Math.round(m * (!b && f === 3 ? 0.85 : 1)),
  e: Math.round(m * (b ? 1.25 : 1.6) * (!b && f === 3 ? 0.85 : 1)),
  time: +(2 + m / (b ? 48 : 49)).toFixed(1),
})
function structureCost(m, f) {
  const cost = price(m, true, f)
  if (f === 1) cost.time = +(cost.time * 0.85).toFixed(2)
  if (f === 3) {
    cost.m = Math.round(cost.m * 0.88)
    cost.e = Math.round(cost.e * 0.88)
  }
  return cost
}
export const books = factions.map(({ id: f, names }) => {
  const units = frames.map(
    ([role, m, hp, speed, range, dmg, reload, gun], i) => {
      if (i === 34) [role, gun, hp, speed, range, dmg, reload] = apex[f]
      const line = Math.floor(i / 7),
        air = line === 3
      return {
        i,
        f,
        name: names[i],
        role,
        o: Math.ceil(m / 14),
        line,
        air,
        gun,
        hp: Math.round(hp * (f === 0 ? (air ? 1.12 : 1.22) : 1)),
        trait: [air ? 'Reinforced flight deck · +12% HP' : 'Layered hull · +22% HP',
          gun==='missile' ? 'Vector drive · +20% speed, +18% missile damage' : 'Vector drive · +20% speed',
          'Spectral optics · +6 m sight'+(range?' and +15% reach':''),
          'Hive assembly · -15% cost, +20% training speed'][f],
        speed: speed * (f === 1 ? 1.2 : 1),
        range: range * (f === 2 ? 1.15 : 1),
        dmg: Math.round(dmg * (f === 1 && gun === 'missile' ? 1.18 : 1)),
        reload,
        r: i === 34 ? 2.1 : 0.73 + Math.sqrt(m) / 25,
        vision: (gun === 'scan' ? 48 : i === 1 ? 33 : Math.max(21, range + 3)) + (f === 2 ? 6 : 0),
        ...price(m, false, f),
      }
    },
  )
  const buildings = structurePlans.map(
    ([role, m, hp, info, range = 0, dmg = 0, reload = 0, gun = ''], slot) => {
      const i=slot===20?BIODOME:slot
      return {
      i,
      group:i===BIODOME?1:Math.floor(i/5),
      f,
      b: true,
      name: blueprint(f, i).name,
      trait: doctrines[f].trait,
      design: doctrines[f].label,
      role,
      info:
        i === 3 ? "Repairs nearby aircraft · "+(f===2?15:12)+" HP/s within 11 m" : i === 15
          ? 'Reveals enemies within ' + (f === 2 ? 62 : 54) + ' m'
          : i === 16
            ? 'Repairs nearby allies · ' + (f === 2 ? 30 : 24) + ' HP/s'
            : i === 7
              ? '64 energy/s plus local vent output'
              : i === 8
                ? 'Converts energy to metal when storage allows'
                : info,
      hp: Math.round(hp * (f === 0 ? 1.15 : 1)),
      speed: 0,
      r: i === BIODOME ? 5.4 : i < 5 ? 3.6 : i === 19 ? 1.45 : i === 7 ? 2.8 : 2.1,
      range: range * (f === 2 && dmg ? 1.15 : 1),
      dmg: Math.round(dmg * (f === 1 && gun === 'missile' ? 1.18 : 1)),
      reload,
      gun: i === 13 ? 'intercept' : gun,
      vision: (i === 15 ? 54 : Math.max(19, range + 2)) + (f === 2 ? 8 : 0),
      ...structureCost(m, f),
      }
    },
  )
  const core = {
    i: 20,
    f,
    b: true,
    name: blueprint(f, 20).name + ' Nexus',
    trait: [
      'Reinforced core · +15% HP',
      'Rapid pulse · 15% faster cycling',
      'Optical core · +8 m sight',
      'Regenerates 3 HP/s after 10 s at peace',
    ][f],
    role: 'Command core',
    hp: f === 0 ? 4140 : 3600,
    r: 4.4,
    speed: 0,
    range: 19,
    dmg: 31,
    reload: f === 1 ? 0.8 / 1.15 : 0.8,
    gun: 'pulse',
    vision: f === 2 ? 40 : 32,
    info: 'Protect this core. Builds structures within 32 m.',
  }
  const structures=[...buildings.slice(0,20), core, buildings[20]]
  return { units, buildings, structures, core }
})
