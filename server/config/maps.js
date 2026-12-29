'use strict';

const MAP_RADIUS = 180;

function makeStruct(id, kind, x, z, width, depth, tiers, tierHeight, hpPerTier, colors, opts) {
  opts = opts || {};
  const maxHp = tiers * hpPerTier;
  return {
    id,
    kind,
    x,
    z,
    width,
    depth,
    radius: Math.max(width, depth) * 0.52,
    tiers,
    maxTiers: tiers,
    tierHeight,
    maxHp,
    hp: maxHp,
    hpPerTier,
    colors,
    isCover: opts.isCover !== undefined ? opts.isCover : true,
    expDrop: opts.expDrop || 28,
    buffChance: opts.buffChance !== undefined ? opts.buffChance : 0.45,
    glow: Boolean(opts.glow),
    destroyed: false
  };
}

function buildKaijuCity() {
  const structures = [];
  let sid = 1;
  // Multi-story skyscrapers flanking broad avenues around the central park
  const buildingCoords = [
    [-68, -68, 16, 16, 4], [-36, -72, 14, 14, 5], [38, -72, 14, 14, 5], [70, -64, 16, 16, 4],
    [-82, -26, 16, 16, 4], [-44, -30, 14, 14, 3], [44, -28, 14, 14, 3], [82, -22, 16, 16, 4],
    [-82, 24, 16, 16, 4], [-42, 26, 13, 13, 3], [42, 28, 13, 13, 3], [84, 24, 15, 15, 4],
    [-116, -54, 15, 15, 4], [116, -50, 15, 15, 4], [-118, 10, 15, 15, 3], [118, 12, 15, 15, 3],
    [-56, -112, 16, 16, 5], [56, -112, 16, 16, 5]
  ];
  const palettes = [
    [0x667887, 0x455563, 0x99e0ff],
    [0x7d7670, 0x524c47, 0xffe49e],
    [0x556b7a, 0x364754, 0x7ceeff]
  ];
  buildingCoords.forEach(([x, z, w, d, t], i) => {
    structures.push(makeStruct(
      'city_b_' + sid++,
      'skyscraper',
      x, z, w, d, t, 8, 42,
      palettes[i % palettes.length],
      { isCover: true, expDrop: 24 + t * 6, buffChance: 0.55, glow: true }
    ));
  });

  // Harbor cranes / small warehouses near south bay
  [[-66, 86], [0, 96], [68, 86]].forEach(([x, z]) => {
    structures.push(makeStruct(
      'city_wh_' + sid++,
      'warehouse',
      x, z, 15, 12, 2, 7, 36,
      [0x9e5a42, 0x6b3a29, 0xffc86b],
      { isCover: true, expDrop: 26, buffChance: 0.5 }
    ));
  });

  return {
    id: 'kaiju_city',
    name: 'Thành phố Ven Biển',
    radius: MAP_RADIUS,
    theme: {
      ground: 0x5a686e,
      rim: 0x3c4a52,
      water: 0x1d7ea6,
      park: 0x4d8753,
      daySky: 0x7db3cf,
      nightSky: 0x0b1624,
      ambient: 'city'
    },
    // Southern harbor bay gives Spinosaurus & Kraken +20% speed
    waterZones: [
      { shape: 'rect', x: 0, z: 112, w: 300, d: 90, y: 0.1 }
    ],
    bridges: [
      { x: -50, z: 112, w: 18, d: 92, color: 0x7c807c },
      { x: 50, z: 112, w: 18, d: 92, color: 0x7c807c }
    ],
    iceZones: [],
    parkZone: { x: 0, z: -2, r: 28 },
    hazards: { kind: 'none' },
    superMines: [
      { id: 'mine_center', x: 0, z: -2, r: 8, exp: 48, hp: 120 },
      { id: 'mine_west', x: -102, z: -24, r: 7, exp: 38, hp: 90 },
      { id: 'mine_east', x: 102, z: -24, r: 7, exp: 38, hp: 90 }
    ],
    structures,
    spawns: [
      { x: -24, z: 46 }, { x: 24, z: 46 },
      { x: -24, z: -50 }, { x: 24, z: -50 }
    ],
    bossSpawn: { x: 0, z: -88 }
  };
}

function buildVolcanicArchipelago() {
  const structures = [];
  let sid = 1;
  // Tall volcanic rock arches serve as beam cover around the 4 islands
  const arches = [
    [-68, -68, 18, 10, 3], [68, -68, 18, 10, 3],
    [-68, 68, 18, 10, 3], [68, 68, 18, 10, 3],
    [-92, -30, 14, 12, 2], [92, -30, 14, 12, 2],
    [-92, 30, 14, 12, 2], [92, 30, 14, 12, 2],
    [-34, -90, 14, 12, 2], [34, -90, 14, 12, 2],
    [-34, 90, 14, 12, 2], [34, 90, 14, 12, 2]
  ];
  arches.forEach(([x, z, w, d, t]) => {
    structures.push(makeStruct(
      'volc_arch_' + sid++,
      'arch',
      x, z, w, d, t, 8, 52,
      [0x4f3e3b, 0x2e211f, 0xff6a1f],
      { isCover: true, expDrop: 30, buffChance: 0.5, glow: true }
    ));
  });

  // Obsidian magma spires yielding rich EXP
  [[-46, -46], [46, -46], [-46, 46], [46, 46], [-118, -82], [118, -82], [-118, 82], [118, 82]].forEach(([x, z]) => {
    structures.push(makeStruct(
      'volc_spire_' + sid++,
      'spire',
      x, z, 11, 11, 3, 7, 38,
      [0x332424, 0x1c1212, 0xff9a2a],
      { isCover: true, expDrop: 36, buffChance: 0.65, glow: true }
    ));
  });

  return {
    id: 'volcanic_archipelago',
    name: 'Quần đảo Núi Lửa',
    radius: MAP_RADIUS,
    theme: {
      ground: 0x3b2c2a,
      rim: 0x211716,
      water: 0x1d4d66,
      lava: 0xff4f1a,
      daySky: 0x8f5b4a,
      nightSky: 0x1a0b0d,
      ambient: 'volcano'
    },
    islands: [
      { x: 0, z: 0, r: 34, color: 0x45302c },
      { x: -78, z: -72, r: 58, color: 0x52403a },
      { x: 78, z: -72, r: 58, color: 0x52403a },
      { x: -78, z: 72, r: 58, color: 0x52403a },
      { x: 78, z: 72, r: 58, color: 0x52403a }
    ],
    // Outer water channels around the 4 islands
    waterZones: [
      { shape: 'outer_cross', armWidth: 32, innerExcludeR: 30 }
    ],
    bridges: [
      { x: 0, z: -72, w: 68, d: 15, color: 0x5c4c47 },
      { x: 0, z: 72, w: 68, d: 15, color: 0x5c4c47 },
      { x: -78, z: 0, w: 15, d: 68, color: 0x5c4c47 },
      { x: 78, z: 0, w: 15, d: 68, color: 0x5c4c47 },
      { x: -38, z: -36, w: 14, d: 44, rotY: 0.78, color: 0x614b44 },
      { x: 38, z: -36, w: 14, d: 44, rotY: -0.78, color: 0x614b44 },
      { x: -38, z: 36, w: 14, d: 44, rotY: -0.78, color: 0x614b44 },
      { x: 38, z: 36, w: 14, d: 44, rotY: 0.78, color: 0x614b44 }
    ],
    iceZones: [],
    hazards: { kind: 'lava_rain', interval: 11, count: 4, radius: 14, dmg: 34, windup: 1.4, craterR: 16 },
    superMines: [
      { id: 'mine_crater_n', x: 0, z: -72, r: 8, exp: 48, hp: 110 },
      { id: 'mine_crater_s', x: 0, z: 72, r: 8, exp: 48, hp: 110 },
      { id: 'mine_center', x: 0, z: 0, r: 8, exp: 56, hp: 130 }
    ],
    structures,
    spawns: [
      { x: -66, z: 60 }, { x: 66, z: 60 },
      { x: -66, z: -60 }, { x: 66, z: -60 }
    ],
    bossSpawn: { x: 0, z: -64 }
  };
}

function buildAncientOasis() {
  const structures = [];
  let sid = 1;
  // Grand stepped pyramid (4 destructible tiers collapsing layer by layer)
  structures.push(makeStruct(
    'oasis_pyr_main',
    'pyramid',
    0, -82, 42, 42, 4, 8.5, 78,
    [0xcfa65c, 0x99743a, 0xffdc6b],
    { isCover: true, expDrop: 85, buffChance: 1.0, glow: true }
  ));

  // Two side mini-pyramids
  [[-96, -24], [96, -24]].forEach(([x, z]) => {
    structures.push(makeStruct(
      'oasis_pyr_' + sid++,
      'pyramid',
      x, z, 24, 24, 3, 7, 50,
      [0xc79d54, 0x8d6832, 0xffe484],
      { isCover: true, expDrop: 46, buffChance: 0.7 }
    ));
  });

  // Colonnade of ancient stone pillars for beam/ranged cover
  const pillars = [
    [-46, -42], [-22, -46], [22, -46], [46, -42],
    [-48, 0], [48, 0],
    [-46, 42], [-22, 46], [22, 46], [46, 42],
    [-86, 56], [86, 56], [-116, -78], [116, -78]
  ];
  pillars.forEach(([x, z]) => {
    structures.push(makeStruct(
      'oasis_pil_' + sid++,
      'pillar',
      x, z, 9, 9, 3, 8, 34,
      [0xd8c18b, 0xa38956, 0x5be5d5],
      { isCover: true, expDrop: 24, buffChance: 0.4, glow: true }
    ));
  });

  return {
    id: 'ancient_oasis',
    name: 'Sa mạc Đền Cổ',
    radius: MAP_RADIUS,
    theme: {
      ground: 0xd4b274,
      rim: 0xa8844c,
      water: 0x26a8b8,
      daySky: 0xdec48f,
      nightSky: 0x191828,
      ambient: 'desert'
    },
    waterZones: [
      { shape: 'circle', x: 0, z: 0, r: 28, y: 0.1 }
    ],
    bridges: [],
    iceZones: [],
    hazards: { kind: 'sandstorm', interval: 28, duration: 8 },
    superMines: [
      { id: 'mine_oasis', x: 0, z: 0, r: 8, exp: 52, hp: 120 },
      { id: 'mine_west', x: -72, z: 96, r: 7, exp: 38, hp: 90 },
      { id: 'mine_east', x: 72, z: 96, r: 7, exp: 38, hp: 90 }
    ],
    structures,
    spawns: [
      { x: -34, z: 68 }, { x: 34, z: 68 },
      { x: -70, z: 22 }, { x: 70, z: 22 }
    ],
    bossSpawn: { x: 0, z: -48 }
  };
}

function buildFrostyRuins() {
  const structures = [];
  let sid = 1;
  // Fragile glowing crystal ruin towers yielding high EXP + buffs
  const towers = [
    [-64, -64], [64, -64], [-64, 64], [64, 64],
    [0, -96], [0, 96], [-108, 0], [108, 0]
  ];
  towers.forEach(([x, z]) => {
    structures.push(makeStruct(
      'frost_tw_' + sid++,
      'crystal_tower',
      x, z, 11, 11, 3, 9, 32,
      [0x76cfff, 0x3b7ca8, 0xd8f7ff],
      { isCover: true, expDrop: 42, buffChance: 0.85, glow: true }
    ));
  });

  // Ancient voxel frost pine trees
  const trees = [
    [-38, -28], [38, -28], [-38, 28], [38, 28],
    [-92, -46], [92, -46], [-92, 46], [92, 46],
    [-46, -108], [46, -108], [-46, 108], [46, 108],
    [-124, -76], [124, -76], [-124, 76], [124, 76]
  ];
  trees.forEach(([x, z]) => {
    structures.push(makeStruct(
      'frost_tr_' + sid++,
      'pine',
      x, z, 9, 9, 3, 7, 24,
      [0x2c6e62, 0x5c4230, 0xe8f7ff],
      { isCover: false, expDrop: 20, buffChance: 0.35 }
    ));
  });

  return {
    id: 'frosty_ruins',
    name: 'Rừng Băng & Tháp Pha Lê',
    radius: MAP_RADIUS,
    theme: {
      ground: 0xd0e2eb,
      rim: 0x8ea9ba,
      water: 0x2c789c,
      ice: 0x8fe6ff,
      daySky: 0x99cce6,
      nightSky: 0x0c1b2e,
      ambient: 'frost'
    },
    waterZones: [],
    bridges: [],
    // Gleaming ice sheets giving slide momentum boost!
    iceZones: [
      { shape: 'circle', x: 0, z: 0, r: 34 },
      { shape: 'circle', x: -72, z: 0, r: 22 },
      { shape: 'circle', x: 72, z: 0, r: 22 },
      { shape: 'circle', x: 0, z: -64, r: 20 },
      { shape: 'circle', x: 0, z: 64, r: 20 }
    ],
    hazards: { kind: 'none' },
    superMines: [
      { id: 'mine_center', x: 0, z: 0, r: 8, exp: 50, hp: 110 },
      { id: 'mine_nw', x: -86, z: -86, r: 7, exp: 42, hp: 85 },
      { id: 'mine_ne', x: 86, z: -86, r: 7, exp: 42, hp: 85 }
    ],
    structures,
    spawns: [
      { x: -28, z: 54 }, { x: 28, z: 54 },
      { x: -28, z: -54 }, { x: 28, z: -54 }
    ],
    bossSpawn: { x: 0, z: -76 }
  };
}

const MAP_BUILDERS = {
  kaiju_city: buildKaijuCity,
  volcanic_archipelago: buildVolcanicArchipelago,
  ancient_oasis: buildAncientOasis,
  frosty_ruins: buildFrostyRuins
};

function createMapState(mapId) {
  const fn = MAP_BUILDERS[mapId] || buildKaijuCity;
  return fn();
}

function isInWater(mapState, x, z) {
  if (!mapState || !mapState.waterZones) return false;
  for (const w of mapState.waterZones) {
    if (w.shape === 'rect') {
      if (Math.abs(x - w.x) <= w.w * 0.5 && Math.abs(z - w.z) <= w.d * 0.5) {
        // Bridges keep units dry
        if (isOnBridge(mapState, x, z)) return false;
        return true;
      }
    } else if (w.shape === 'circle') {
      if (Math.hypot(x - w.x, z - w.z) <= w.r) return true;
    } else if (w.shape === 'outer_cross') {
      const d = Math.hypot(x, z);
      if (d > (w.innerExcludeR || 30)) {
        // Check if on an island or bridge
        const onIsland = (mapState.islands || []).some((isl) => Math.hypot(x - isl.x, z - isl.z) <= isl.r);
        if (!onIsland && !isOnBridge(mapState, x, z)) return true;
      }
    }
  }
  return false;
}

function isOnBridge(mapState, x, z) {
  for (const b of (mapState.bridges || [])) {
    let dx = x - b.x;
    let dz = z - b.z;
    if (b.rotY) {
      const c = Math.cos(-b.rotY), s = Math.sin(-b.rotY);
      const rx = dx * c - dz * s;
      const rz = dx * s + dz * c;
      dx = rx; dz = rz;
    }
    if (Math.abs(dx) <= b.w * 0.52 && Math.abs(dz) <= b.d * 0.52) return true;
  }
  return false;
}

function isOnIce(mapState, x, z) {
  for (const iz of (mapState.iceZones || [])) {
    if (Math.hypot(x - iz.x, z - iz.z) <= iz.r) return true;
  }
  return false;
}

module.exports = { MAP_RADIUS, createMapState, isInWater, isOnIce, isOnBridge };
