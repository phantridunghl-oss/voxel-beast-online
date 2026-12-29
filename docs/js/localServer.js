/* Auto-generated standalone in-browser server bundle for GitHub Pages */
(function(global){
  var __factories = Object.create(null);
  var __cache = Object.create(null);
  function __resolve(fromId, reqId) {
    if (__factories[reqId]) return reqId;
    if (reqId.indexOf("./") === 0) {
      var base = fromId.lastIndexOf("/") >= 0 ? fromId.slice(0, fromId.lastIndexOf("/")) : ".";
      var joined = (base === "." ? "./" : base + "/") + reqId.slice(2);
      if (__factories[joined]) return joined;
    }
    return reqId;
  }
  function __makeRequire(fromId) {
    return function(reqId) {
      var key = __resolve(fromId, reqId);
      if (__cache[key]) return __cache[key].exports;
      var factory = __factories[key];
      if (!factory) throw new Error("Module not found: " + reqId + " (from " + fromId + ")");
      var mod = { exports: {} };
      __cache[key] = mod;
      factory(mod, mod.exports, __makeRequire(key));
      return mod.exports;
    };
  }
  __factories["./config/species"] = function(module, exports, require) {
'use strict';

// Level progression: cumulative EXP required to reach each level
const LEVEL_EXP = [0, 0, 40, 90, 155, 235, 330, 440, 580, 740];

// 4 visual & stat evolution stages
const STAGES = [
  {
    stage: 1,
    name: 'Con non',
    minLevel: 1,
    maxLevel: 2,
    scale: 0.55,
    headScale: 1.35,
    hpMult: 1.0,
    dmgMult: 1.0,
    rangeMult: 1.0,
    apexBonus: 1.0
  },
  {
    stage: 2,
    name: 'Thiếu niên',
    minLevel: 3,
    maxLevel: 4,
    scale: 0.85,
    headScale: 1.08,
    hpMult: 1.45,
    dmgMult: 1.30,
    rangeMult: 1.0,
    apexBonus: 1.0
  },
  {
    stage: 3,
    name: 'Trưởng thành',
    minLevel: 5,
    maxLevel: 6,
    scale: 1.15,
    headScale: 1.0,
    hpMult: 2.00,
    dmgMult: 1.65,
    rangeMult: 1.0,
    apexBonus: 1.0
  },
  {
    stage: 4,
    name: 'Cổ đại',
    minLevel: 7,
    maxLevel: 99,
    scale: 1.35,
    headScale: 1.0,
    hpMult: 2.45,
    dmgMult: 1.95,
    rangeMult: 1.20,
    apexBonus: 1.20
  }
];

function getLevelFromExp(exp) {
  let lv = 1;
  for (let i = 2; i < LEVEL_EXP.length; i++) {
    if (exp >= LEVEL_EXP[i]) lv = i;
    else break;
  }
  return lv;
}

function getStageFromLevel(level) {
  if (level >= 7) return 4;
  if (level >= 5) return 3;
  if (level >= 3) return 2;
  return 1;
}

function getStageInfo(stage) {
  return STAGES[Math.max(0, Math.min(STAGES.length - 1, (stage || 1) - 1))];
}

function getNextThreshold(level) {
  if (level >= 7) return LEVEL_EXP[7];
  return LEVEL_EXP[level + 1] || LEVEL_EXP[7];
}

function getLevelProgress(exp) {
  const lv = getLevelFromExp(exp);
  if (lv >= 7) return { level: lv, stage: 4, pct: 100, cur: exp, next: LEVEL_EXP[7] };
  const base = LEVEL_EXP[lv];
  const next = LEVEL_EXP[lv + 1];
  const pct = Math.max(0, Math.min(100, Math.round(((exp - base) / (next - base)) * 100)));
  return { level: lv, stage: getStageFromLevel(lv), pct, cur: exp - base, next: next - base };
}

const ROLES = {
  tank: { id: 'tank', name: 'Đỡ đòn', color: '#6fd38a', dmgTakenMult: 0.85, desc: 'Giảm 15% sát thương nhận vào' },
  bruiser: { id: 'bruiser', name: 'Đấu sĩ', color: '#ff7b47', dmgTakenMult: 1.0, desc: 'Sát thương cao, chiêu lớn có cảnh báo 0.6s' },
  assassin: { id: 'assassin', name: 'Sát thủ', color: '#c480ff', dmgTakenMult: 1.0, desc: 'Cơ động cực cao, dồn sát thương/độc' },
  support: { id: 'support', name: 'Hỗ trợ & Khống chế', color: '#58d4ff', dmgTakenMult: 1.0, desc: 'Mạnh giao tranh tổng, hồi máu & khống chế' }
};

// All 11 playable beasts directly inheriting models/ geometry
const SPECIES = [
  {
    id: 'triceratops',
    name: 'Triceratops',
    role: 'tank',
    hp: 195,
    spd: 13.5,
    color: '#9c6b3b',
    accent: '#ffc21f',
    fx: '#ffc21f',
    radius: 5.2,
    fly: false,
    aquatic: false,
    skills: [
      { id: 'horn_toss', name: 'Hất sừng', unlockStage: 1, cd: 1.2, dmg: 22, range: 13, radius: 7.5, windup: 0, knockback: 9, kind: 'melee_cone' },
      { id: 'charge_ram', name: 'Lao húc', unlockStage: 2, cd: 4.5, dmg: 38, range: 26, radius: 7.5, windup: 0.25, dashDist: 24, knockback: 18, kind: 'dash_aoe' },
      { id: 'armor_roar', name: 'Hú tạo giáp', unlockStage: 3, cd: 10.0, dmg: 26, range: 19, radius: 19, windup: 0.35, shieldPct: 0.30, shieldDur: 6.0, knockback: 10, kind: 'shield_pulse' }
    ]
  },
  {
    id: 'golem',
    name: 'Golem Đá',
    role: 'tank',
    hp: 200,
    spd: 13.0,
    color: '#7a8488',
    accent: '#48e5ff',
    fx: '#48e5ff',
    radius: 5.5,
    fly: false,
    aquatic: false,
    skills: [
      { id: 'quake_punch', name: 'Đấm rung chuyển', unlockStage: 1, cd: 1.4, dmg: 24, range: 13, radius: 9.0, windup: 0, knockback: 7, kind: 'melee_aoe' },
      { id: 'boulder_throw', name: 'Ném tảng đá', unlockStage: 2, cd: 4.8, dmg: 44, range: 40, radius: 11.0, windup: 0.55, kind: 'telegraph_meteor' },
      { id: 'rock_storm', name: 'Tách khối bão đá', unlockStage: 3, cd: 9.5, dmg: 22, range: 20, radius: 20.0, windup: 0.45, pulses: 3, shieldPct: 0.20, shieldDur: 4.5, kind: 'orbit_storm' }
    ]
  },
  {
    id: 'godzilla',
    name: 'Godzilla',
    role: 'bruiser',
    hp: 165,
    spd: 15.0,
    color: '#2f3945',
    accent: '#38d9ff',
    fx: '#38d9ff',
    radius: 5.5,
    fly: false,
    aquatic: false,
    skills: [
      { id: 'claw_slash', name: 'Cào móng', unlockStage: 1, cd: 1.1, dmg: 26, range: 14, radius: 8.5, windup: 0, knockback: 6, kind: 'melee_cone' },
      { id: 'atomic_beam', name: 'Tia nguyên tử', unlockStage: 2, cd: 5.5, dmg: 64, range: 58, width: 6.5, windup: 0.60, duration: 0.75, kind: 'telegraph_beam' },
      { id: 'nuclear_pulse', name: 'Xung hạt nhân', unlockStage: 3, cd: 11.0, dmg: 78, range: 28, radius: 28, windup: 0.65, knockback: 20, kind: 'telegraph_aoe' }
    ]
  },
  {
    id: 'trex',
    name: 'T-Rex',
    role: 'bruiser',
    hp: 155,
    spd: 16.5,
    color: '#4f8a3c',
    accent: '#d8c98a',
    fx: '#ffbe2e',
    radius: 5.2,
    fly: false,
    aquatic: false,
    skills: [
      { id: 'jaw_bite', name: 'Cắn xé', unlockStage: 1, cd: 1.0, dmg: 27, range: 14, radius: 7.5, windup: 0, knockback: 5, kind: 'melee_cone' },
      { id: 'tail_whip', name: 'Quật đuôi', unlockStage: 2, cd: 4.5, dmg: 42, range: 18, radius: 18, windup: 0.25, knockback: 18, kind: 'spin_aoe' },
      { id: 'seismic_stomp', name: 'Giậm địa chấn', unlockStage: 3, cd: 9.0, dmg: 72, range: 26, radius: 26, windup: 0.60, slowDur: 2.0, knockback: 14, kind: 'telegraph_aoe' }
    ]
  },
  {
    id: 'spinosaurus',
    name: 'Spinosaurus',
    role: 'bruiser',
    hp: 150,
    spd: 16.0,
    color: '#265e61',
    accent: '#f2a138',
    fx: '#38e8ff',
    radius: 5.3,
    fly: false,
    aquatic: true,
    skills: [
      { id: 'croc_snap', name: 'Đớp cá sấu', unlockStage: 1, cd: 1.05, dmg: 25, range: 15, radius: 7.5, windup: 0, knockback: 5, kind: 'melee_cone' },
      { id: 'twin_claw', name: 'Cào móng đôi', unlockStage: 2, cd: 4.0, dmg: 44, range: 17, radius: 11, windup: 0.2, dashDist: 10, knockback: 8, kind: 'dash_aoe' },
      { id: 'tsunami_wave', name: 'Sóng thần', unlockStage: 3, cd: 9.5, dmg: 68, range: 44, width: 14, windup: 0.60, knockback: 22, kind: 'telegraph_wave' }
    ]
  },
  {
    id: 'scorpion',
    name: 'Bọ cạp Độc',
    role: 'assassin',
    hp: 120,
    spd: 20.5,
    color: '#4c2c38',
    accent: '#8cff33',
    fx: '#8cff33',
    radius: 4.5,
    fly: false,
    aquatic: false,
    skills: [
      { id: 'pincer_snip', name: 'Kẹp càng', unlockStage: 1, cd: 0.9, dmg: 24, range: 12, radius: 7.0, windup: 0, knockback: 4, kind: 'melee_cone' },
      { id: 'venom_sting', name: 'Chích ngòi độc', unlockStage: 2, cd: 4.2, dmg: 30, range: 18, radius: 7.5, windup: 0.15, poisonDps: 11, poisonDur: 4.0, kind: 'poison_sting' },
      { id: 'sand_ambush', name: 'Đào cát phục kích', unlockStage: 3, cd: 8.5, dmg: 62, range: 32, radius: 14, windup: 0.45, dashDist: 28, poisonDps: 10, poisonDur: 3.0, kind: 'burrow_ambush' }
    ]
  },
  {
    id: 'wyvern',
    name: 'Wyvern Lửa',
    role: 'assassin',
    hp: 115,
    spd: 22.0,
    color: '#b8352a',
    accent: '#ff8a2a',
    fx: '#ff8a2a',
    radius: 4.8,
    fly: true,
    aquatic: false,
    skills: [
      { id: 'ember_peck', name: 'Mổ lửa', unlockStage: 1, cd: 0.9, dmg: 23, range: 14, radius: 7.5, windup: 0, kind: 'melee_cone' },
      { id: 'flame_sweep', name: 'Phun lửa quét', unlockStage: 2, cd: 4.2, dmg: 44, range: 30, radius: 14, windup: 0.25, kind: 'breath_cone' },
      { id: 'meteor_dive', name: 'Bổ nhào sao băng', unlockStage: 3, cd: 8.5, dmg: 66, range: 36, radius: 16, windup: 0.55, dashDist: 30, knockback: 12, kind: 'dive_meteor' }
    ]
  },
  {
    id: 'dragon',
    name: 'Thanh Long',
    role: 'support',
    hp: 135,
    spd: 19.0,
    color: '#2d9c7d',
    accent: '#78ffd6',
    fx: '#78ffd6',
    radius: 5.0,
    fly: true,
    aquatic: false,
    skills: [
      { id: 'wind_glide', name: 'Lượn gió', unlockStage: 1, cd: 1.0, dmg: 19, range: 15, radius: 8.0, windup: 0, knockback: 6, kind: 'melee_cone' },
      { id: 'gale_storm', name: 'Bão lưỡi gió', unlockStage: 2, cd: 4.8, dmg: 38, range: 32, radius: 16, windup: 0.35, slowDur: 2.2, knockback: 10, kind: 'telegraph_aoe' },
      { id: 'pearl_blessing', name: 'Long Châu hồi máu', unlockStage: 3, cd: 10.5, dmg: 28, range: 26, radius: 26, windup: 0.25, healPct: 0.28, knockback: 16, kind: 'pearl_heal' }
    ]
  },
  {
    id: 'kraken',
    name: 'Kraken',
    role: 'support',
    hp: 145,
    spd: 16.0,
    color: '#7d203c',
    accent: '#38d9c0',
    fx: '#38d9c0',
    radius: 5.5,
    fly: false,
    aquatic: true,
    skills: [
      { id: 'tentacle_slam', name: 'Đập xúc tu', unlockStage: 1, cd: 1.15, dmg: 21, range: 16, radius: 9.5, windup: 0, knockback: 7, kind: 'melee_aoe' },
      { id: 'ink_spray', name: 'Phun mực', unlockStage: 2, cd: 5.5, dmg: 32, range: 32, radius: 15, windup: 0.25, blindDur: 3.5, kind: 'ink_cone' },
      { id: 'maelstrom', name: 'Xoáy nước', unlockStage: 3, cd: 10.0, dmg: 46, range: 26, radius: 26, windup: 0.60, pullForce: 16, slowDur: 2.5, kind: 'vortex_pull' }
    ]
  },
  {
    id: 'phoenix',
    name: 'Phượng hoàng',
    role: 'support',
    hp: 130,
    spd: 18.5,
    color: '#cf2b1d',
    accent: '#ffe047',
    fx: '#ff961f',
    radius: 4.9,
    fly: true,
    aquatic: false,
    skills: [
      { id: 'solar_peck', name: 'Mổ lửa', unlockStage: 1, cd: 1.0, dmg: 20, range: 14, radius: 8.0, windup: 0, kind: 'melee_cone' },
      { id: 'feather_rain', name: 'Mưa lông lửa', unlockStage: 2, cd: 5.0, dmg: 42, range: 38, radius: 15, windup: 0.55, kind: 'telegraph_meteor' },
      { id: 'nirvana_rebirth', name: 'Niết bàn tái sinh', unlockStage: 3, cd: 18.0, dmg: 52, range: 24, radius: 24, windup: 0.40, healPct: 0.50, cleanse: true, kind: 'rebirth_nova' }
    ]
  },
  {
    id: 'hydra',
    name: 'Hydra 3 Đầu',
    role: 'support',
    hp: 145,
    spd: 15.8,
    color: '#2e4d45',
    accent: '#b5ff4d',
    fx: '#b5ff4d',
    radius: 5.6,
    fly: false,
    aquatic: false,
    skills: [
      { id: 'tri_bite', name: 'Tam đầu cắn', unlockStage: 1, cd: 1.15, dmg: 23, range: 15, radius: 9.0, windup: 0, kind: 'melee_cone' },
      { id: 'fan_breath', name: 'Phun quạt 3 hướng', unlockStage: 2, cd: 5.2, dmg: 34, range: 34, radius: 17, windup: 0.30, slowDur: 2.0, poisonDps: 6, poisonDur: 2.5, kind: 'fan_breath' },
      { id: 'tri_beam', name: 'Tam nguyên hội tụ', unlockStage: 3, cd: 10.5, dmg: 58, range: 50, width: 8.0, windup: 0.60, duration: 0.70, kind: 'telegraph_beam' }
    ]
  }
];

const SPECIES_MAP = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

const BOSSES = {
  burning_godzilla: {
    id: 'burning_godzilla',
    speciesId: 'godzilla',
    variant: 'burning',
    name: 'Burning Godzilla',
    hp: 2600,
    spd: 10.5,
    scale: 2.25,
    radius: 11.5,
    accent: '#ff521f',
    fx: '#ff6a1f'
  },
  ancient_kraken: {
    id: 'ancient_kraken',
    speciesId: 'kraken',
    variant: 'ancient',
    name: 'Kraken Cổ Đại',
    hp: 2450,
    spd: 11.2,
    scale: 2.25,
    radius: 12.0,
    accent: '#48ffe2',
    fx: '#38d9c0'
  }
};

const BUFFS = {
  heal: { id: 'heal', name: 'Ngọc Hồi máu', color: '#46f07e', healPct: 0.35, duration: 0 },
  fury: { id: 'fury', name: 'Ngọc Cuồng nộ', color: '#ff5238', dmgBonus: 0.30, duration: 10.0 },
  haste: { id: 'haste', name: 'Ngọc Tăng tốc', color: '#4cc9ff', spdBonus: 0.35, duration: 8.0 },
  shield: { id: 'shield', name: 'Khiên Năng lượng', color: '#ffdf4d', shieldHits: 1, shieldAmt: 110, duration: 14.0 }
};

const PINGS = {
  boss: { id: 'boss', label: 'Tập trung Boss!', color: '#ff4f40', icon: '!' },
  help: { id: 'help', label: 'Cứu tôi!', color: '#ffcf38', icon: '+' },
  mine: { id: 'mine', label: 'Ăn mỏ này!', color: '#4cd8ff', icon: '◆' },
  retreat: { id: 'retreat', label: 'Rút lui!', color: '#b87aff', icon: '◀' }
};

const GAME_MODES = [
  { id: 'coop', name: 'Co-op Đánh Boss', desc: '4 thành viên chia sẻ EXP, cứu nhau 3s, vượt 2 đợt quái rồi hạ Boss Raid!' },
  { id: 'pvp_ffa', name: 'PvP Hỗn chiến (FFA)', desc: '4 thú tự do tranh bá, hạ cấp cao x2 EXP, vòng bo thu sau 90s!' },
  { id: 'pvp_2v2', name: 'PvP Đồng đội (2v2)', desc: '2 đội tranh tài tiến hóa & hạ gục trước khi vòng bo khép kín!' }
];

const MAP_LIST = [
  { id: 'kaiju_city', name: 'Thành phố Ven Biển', desc: 'Cao ốc sập từng tầng, vịnh nước sâu & siêu mỏ công viên.', color: '#4c7a88' },
  { id: 'volcanic_archipelago', name: 'Quần đảo Núi Lửa', desc: '4 đảo nối cầu hẹp, mưa nham thạch & vòm đá chắn tia.', color: '#a8472e' },
  { id: 'ancient_oasis', name: 'Sa mạc Đền Cổ', desc: 'Kim tự tháp bậc thang, cột đá cổ, ốc đảo & bão cát nhẹ.', color: '#c49d56' },
  { id: 'frosty_ruins', name: 'Rừng Băng & Tháp Pha Lê', desc: 'Rừng thông tuyết, băng trơn trượt đà & tháp pha lê năng lượng.', color: '#6ba8c7' }
];

function getClientConfig() {
  return {
    LEVEL_EXP,
    STAGES,
    ROLES,
    SPECIES,
    BOSSES,
    BUFFS,
    PINGS,
    GAME_MODES,
    MAP_LIST
  };
}

module.exports = {
  LEVEL_EXP,
  STAGES,
  ROLES,
  SPECIES,
  SPECIES_MAP,
  BOSSES,
  BUFFS,
  PINGS,
  GAME_MODES,
  MAP_LIST,
  getLevelFromExp,
  getStageFromLevel,
  getStageInfo,
  getNextThreshold,
  getLevelProgress,
  getClientConfig
};

  };
  __factories["./config/maps"] = function(module, exports, require) {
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

  };
  __factories["./ai"] = function(module, exports, require) {
'use strict';

const { SPECIES_MAP } = require('./config/species');

function dist(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

function updateAiBot(bot, match, dt) {
  if (bot.downed) return { moveX: 0, moveZ: 0, castSkill: -1 };
  const sp = SPECIES_MAP[bot.speciesId];
  const isCoop = match.mode === 'coop';
  const mapR = match.map.radius;

  // Priority 1: Stay inside PvP shrinking zone
  const dCenter = Math.hypot(bot.x, bot.z);
  if (match.zoneActive && dCenter > match.zoneRadius - 14) {
    const nx = -bot.x / (dCenter || 1);
    const nz = -bot.z / (dCenter || 1);
    return { moveX: nx, moveZ: nz, castSkill: -1 };
  }

  // Priority 2 (Co-op): Revive nearby downed ally
  if (isCoop) {
    let downedAlly = null;
    let bestD = 999;
    for (const p of match.players) {
      if (p.id !== bot.id && p.team === bot.team && p.downed) {
        const d = dist(bot.x, bot.z, p.x, p.z);
        if (d < bestD && d < 75) { bestD = d; downedAlly = p; }
      }
    }
    if (downedAlly) {
      if (bestD < 10) return { moveX: 0, moveZ: 0, castSkill: -1 };
      return {
        moveX: (downedAlly.x - bot.x) / bestD,
        moveZ: (downedAlly.z - bot.z) / bestD,
        castSkill: -1
      };
    }
  }

  // Priority 3: Self-preservation (retreat if low HP & phoenix has nirvana ready)
  if (bot.hp < bot.maxHp * 0.45 && bot.stage >= 3 && bot.cds[2] <= 0 && (sp.id === 'phoenix' || sp.id === 'dragon' || sp.id === 'triceratops')) {
    return { moveX: 0, moveZ: 0, castSkill: 2 };
  }

  // Priority 4: Grab nearby buff orb or crystal
  let targetObj = null;
  let bestScore = Infinity;
  for (const b of match.buffs) {
    const d = dist(bot.x, bot.z, b.x, b.z);
    if (d < 46 && (b.type !== 'heal' || bot.hp < bot.maxHp * 0.85)) {
      if (d * 0.7 < bestScore) { bestScore = d * 0.7; targetObj = b; }
    }
  }
  if (!targetObj) {
    for (const c of match.crystals) {
      const d = dist(bot.x, bot.z, c.x, c.z);
      const weight = bot.stage < 4 ? 0.65 : 1.3;
      if (d < 55 && d * weight < bestScore) {
        bestScore = d * weight;
        targetObj = c;
      }
    }
  }

  // Priority 5: Combat target (Boss > Enemy > Rival > Destructible Structure)
  let combatTarget = null;
  let combatDist = Infinity;

  if (isCoop && match.boss) {
    combatTarget = { x: match.boss.x, z: match.boss.z, radius: match.boss.radius, kind: 'boss' };
    combatDist = dist(bot.x, bot.z, match.boss.x, match.boss.z);
  } else {
    // Check rivals in PvP (respect anti-snowball retreat if much weaker and low HP)
    if (!isCoop) {
      for (const p of match.players) {
        if (p.id === bot.id || p.team === bot.team || p.downed) continue;
        const d = dist(bot.x, bot.z, p.x, p.z);
        if (p.stage > bot.stage && bot.hp < bot.maxHp * 0.65 && d < 32 && !match.zoneActive) {
          // Kite away & farm!
          return {
            moveX: (bot.x - p.x) / (d || 1),
            moveZ: (bot.z - p.z) / (d || 1),
            castSkill: -1
          };
        }
        if (d < combatDist && (match.zoneActive || d < 62 || p.hp < p.maxHp * 0.6)) {
          combatDist = d;
          combatTarget = { x: p.x, z: p.z, radius: 5.5, kind: 'player' };
        }
      }
    }

    // Check wild monsters
    if (!combatTarget || combatDist > 40) {
      for (const e of match.enemies) {
        const d = dist(bot.x, bot.z, e.x, e.z);
        if (d < combatDist && d < 75) {
          combatDist = d;
          combatTarget = { x: e.x, z: e.z, radius: e.radius || 4.5, kind: 'enemy' };
        }
      }
    }

    // Check destructible structures or super mines when farming
    if (!combatTarget || (bot.stage < 3 && combatDist > 48)) {
      for (const m of match.mines) {
        if (m.destroyed) continue;
        const d = dist(bot.x, bot.z, m.x, m.z);
        if (d < combatDist && d < 65) {
          combatDist = d;
          combatTarget = { x: m.x, z: m.z, radius: m.r, kind: 'mine' };
        }
      }
      for (const s of match.structures) {
        if (s.destroyed) continue;
        const d = dist(bot.x, bot.z, s.x, s.z);
        if (d < combatDist && d < 58) {
          combatDist = d;
          combatTarget = { x: s.x, z: s.z, radius: s.radius, kind: 'struct' };
        }
      }
    }
  }

  // Prefer nearby crystal/buff if not urgently fighting Boss
  if (targetObj && (!combatTarget || (combatTarget.kind !== 'boss' && bestScore < 22))) {
    const td = dist(bot.x, bot.z, targetObj.x, targetObj.z);
    if (td > 2) {
      return { moveX: (targetObj.x - bot.x) / td, moveZ: (targetObj.z - bot.z) / td, castSkill: -1 };
    }
  }

  if (combatTarget) {
    const dx = combatTarget.x - bot.x;
    const dz = combatTarget.z - bot.z;
    const d = Math.hypot(dx, dz) || 1;
    const idealDist = combatTarget.radius + (bot.stage >= 2 ? 12 : 9);

    let castSkill = -1;
    for (let s = 2; s >= 0; s--) {
      const sk = sp.skills[s];
      if (!sk || bot.stage < sk.unlockStage || bot.cds[s] > 0) continue;
      if (d <= sk.range + combatTarget.radius) {
        castSkill = s;
        break;
      }
    }

    // Face target even when stopping to strike
    bot.rot = Math.atan2(dx, dz);

    if (d > idealDist) {
      return { moveX: dx / d, moveZ: dz / d, castSkill };
    }
    if (d < idealDist * 0.55 && combatTarget.kind === 'boss') {
      // Strafe gently around Boss
      return { moveX: -dz / d * 0.5, moveZ: dx / d * 0.5, castSkill };
    }
    return { moveX: 0, moveZ: 0, castSkill };
  }

  // Roam toward center if idle
  if (dCenter > mapR * 0.35) {
    return { moveX: -bot.x / dCenter, moveZ: -bot.z / dCenter, castSkill: -1 };
  }
  const wandAng = (match.time * 0.5 + bot.slotIndex * 1.7);
  return { moveX: Math.cos(wandAng) * 0.5, moveZ: Math.sin(wandAng) * 0.5, castSkill: -1 };
}

module.exports = { updateAiBot };

  };
  __factories["./roomManager"] = function(module, exports, require) {
'use strict';

const { SPECIES, SPECIES_MAP, GAME_MODES, MAP_LIST, BOSSES } = require('./config/species');

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULT_AI_NAMES = ['Lôi Ưng AI', 'Băng Long AI', 'Thiết Giáp AI', 'Hỏa Thú AI'];
const DEFAULT_AI_SPECIES = ['godzilla', 'dragon', 'triceratops', 'phoenix'];

function sanitizeName(raw, fallback) {
  const s = String(raw || '').trim().replace(/[<>&"'`]/g, '').slice(0, 16);
  return s || fallback;
}

class RoomManager {
  constructor(io, onMatchStart, onMatchAbort) {
    this.io = io;
    this.onMatchStart = onMatchStart;
    this.onMatchAbort = onMatchAbort;
    this.rooms = new Map();
    this.socketRoom = new Map();
  }

  generateCode() {
    let code = '';
    for (let attempt = 0; attempt < 50; attempt++) {
      code = '';
      for (let i = 0; i < 4; i++) {
        code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return 'X' + Math.floor(100 + Math.random() * 899);
  }

  makeAiSlot(idx, speciesId, team) {
    const sp = SPECIES_MAP[speciesId] ? speciesId : DEFAULT_AI_SPECIES[idx % DEFAULT_AI_SPECIES.length];
    return {
      index: idx,
      occupied: true,
      isAI: true,
      enabled: true,
      socketId: null,
      name: DEFAULT_AI_NAMES[idx % DEFAULT_AI_NAMES.length],
      speciesId: sp,
      team: team !== undefined ? team : (idx < 2 ? 0 : 1)
    };
  }

  makeEmptySlot(idx, team) {
    return {
      index: idx,
      occupied: false,
      isAI: false,
      enabled: false,
      socketId: null,
      name: 'Trống',
      speciesId: DEFAULT_AI_SPECIES[idx % DEFAULT_AI_SPECIES.length],
      team: team !== undefined ? team : (idx < 2 ? 0 : 1)
    };
  }

  assignTeams(room) {
    if (room.config.mode === 'coop') {
      room.slots.forEach((sl) => { sl.team = 0; });
    } else if (room.config.mode === 'pvp_2v2') {
      room.slots.forEach((sl, i) => { sl.team = i % 2; });
    } else {
      room.slots.forEach((sl, i) => { sl.team = i; });
    }
  }

  serializeRoom(room) {
    return {
      code: room.code,
      hostId: room.hostId,
      status: room.status,
      config: { ...room.config },
      slots: room.slots.map((s) => ({
        index: s.index,
        occupied: s.occupied,
        isAI: s.isAI,
        enabled: s.enabled,
        socketId: s.socketId,
        name: s.name,
        speciesId: s.speciesId,
        team: s.team
      }))
    };
  }

  broadcastRoom(room) {
    this.io.to(room.code).emit('room:state', this.serializeRoom(room));
  }

  createRoom(socket, payload) {
    this.leaveRoom(socket);
    const code = this.generateCode();
    const playerName = sanitizeName(payload && payload.name, 'Người chơi 1');
    const speciesId = payload && SPECIES_MAP[payload.speciesId] ? payload.speciesId : 'godzilla';

    const room = {
      code,
      hostId: socket.id,
      status: 'lobby',
      config: {
        mode: 'coop',
        mapId: 'kaiju_city',
        bossId: 'auto'
      },
      slots: [
        {
          index: 0,
          occupied: true,
          isAI: false,
          enabled: true,
          socketId: socket.id,
          name: playerName,
          speciesId,
          team: 0
        },
        this.makeAiSlot(1, 'dragon', 0),
        this.makeAiSlot(2, 'triceratops', 0),
        this.makeAiSlot(3, 'phoenix', 0)
      ],
      match: null,
      createdAt: Date.now()
    };

    this.assignTeams(room);
    this.rooms.set(code, room);
    this.socketRoom.set(socket.id, code);
    socket.join(code);
    socket.emit('room:joined', this.serializeRoom(room));
    this.broadcastRoom(room);
    return room;
  }

  joinRoom(socket, payload) {
    const rawCode = String((payload && payload.code) || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    const room = this.rooms.get(rawCode);
    if (!room) {
      socket.emit('room:error', { message: `Không tìm thấy phòng #${rawCode || '????'}.` });
      return null;
    }
    if (room.status === 'playing') {
      socket.emit('room:error', { message: `Phòng #${rawCode} đang trong trận.` });
      return null;
    }

    // Already in this room
    if (this.socketRoom.get(socket.id) === rawCode) {
      socket.emit('room:joined', this.serializeRoom(room));
      return room;
    }

    this.leaveRoom(socket);

    // Prefer empty slot, then AI slot
    let slotIdx = room.slots.findIndex((s) => !s.occupied || (!s.enabled && !s.socketId));
    if (slotIdx === -1) {
      slotIdx = room.slots.findIndex((s) => s.isAI);
    }
    if (slotIdx === -1) {
      socket.emit('room:error', { message: `Phòng #${rawCode} đã đủ 4 người chơi.` });
      return null;
    }

    const playerName = sanitizeName(payload && payload.name, `Người chơi ${slotIdx + 1}`);
    const speciesId = payload && SPECIES_MAP[payload.speciesId] ? payload.speciesId : SPECIES[slotIdx % SPECIES.length].id;

    room.slots[slotIdx] = {
      index: slotIdx,
      occupied: true,
      isAI: false,
      enabled: true,
      socketId: socket.id,
      name: playerName,
      speciesId,
      team: room.slots[slotIdx].team
    };

    this.assignTeams(room);
    this.socketRoom.set(socket.id, rawCode);
    socket.join(rawCode);
    socket.emit('room:joined', this.serializeRoom(room));
    this.broadcastRoom(room);
    return room;
  }

  leaveRoom(socket) {
    const code = this.socketRoom.get(socket.id);
    if (!code) return;
    this.socketRoom.delete(socket.id);
    socket.leave(code);

    const room = this.rooms.get(code);
    if (!room) return;

    const slotIdx = room.slots.findIndex((s) => s.socketId === socket.id);
    if (slotIdx !== -1) {
      if (room.status === 'playing' && room.match) {
        // Convert departed human into AI bot during active match so teammates can finish
        const old = room.slots[slotIdx];
        room.slots[slotIdx] = {
          index: slotIdx,
          occupied: true,
          isAI: true,
          enabled: true,
          socketId: null,
          name: `${old.name} (AI)`,
          speciesId: old.speciesId,
          team: old.team
        };
        if (room.match.onPlayerDisconnect) {
          room.match.onPlayerDisconnect(socket.id, slotIdx);
        }
      } else {
        room.slots[slotIdx] = this.makeAiSlot(slotIdx, room.slots[slotIdx].speciesId, room.slots[slotIdx].team);
      }
    }

    // Check remaining humans
    const remainingHuman = room.slots.find((s) => !s.isAI && s.socketId);
    if (!remainingHuman) {
      if (room.match && this.onMatchAbort) this.onMatchAbort(room);
      this.rooms.delete(code);
      return;
    }

    if (room.hostId === socket.id) {
      room.hostId = remainingHuman.socketId;
    }
    this.broadcastRoom(room);
  }

  updatePlayer(socket, payload) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.status === 'playing') return;
    const slot = room.slots.find((s) => s.socketId === socket.id);
    if (!slot) return;
    if (payload && payload.name !== undefined) {
      slot.name = sanitizeName(payload.name, slot.name);
    }
    if (payload && payload.speciesId && SPECIES_MAP[payload.speciesId]) {
      slot.speciesId = payload.speciesId;
    }
    this.broadcastRoom(room);
  }

  updateConfig(socket, payload) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.hostId !== socket.id || room.status === 'playing') return;
    if (payload && payload.mode && GAME_MODES.some((m) => m.id === payload.mode)) {
      room.config.mode = payload.mode;
      this.assignTeams(room);
    }
    if (payload && payload.mapId && MAP_LIST.some((m) => m.id === payload.mapId)) {
      room.config.mapId = payload.mapId;
    }
    if (payload && payload.bossId && (payload.bossId === 'auto' || BOSSES[payload.bossId])) {
      room.config.bossId = payload.bossId;
    }
    this.broadcastRoom(room);
  }

  updateSlot(socket, payload) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.hostId !== socket.id || room.status === 'playing') return;
    const idx = Number(payload && payload.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= 4) return;
    const slot = room.slots[idx];
    if (slot.socketId) return; // Can't overwrite a human slot

    if (payload.enabled !== undefined) {
      if (payload.enabled) {
        room.slots[idx] = this.makeAiSlot(idx, payload.speciesId || slot.speciesId, slot.team);
      } else {
        room.slots[idx] = this.makeEmptySlot(idx, slot.team);
      }
    } else if (payload.speciesId && SPECIES_MAP[payload.speciesId]) {
      slot.speciesId = payload.speciesId;
      if (!slot.enabled) {
        room.slots[idx] = this.makeAiSlot(idx, payload.speciesId, slot.team);
      }
    }
    this.assignTeams(room);
    this.broadcastRoom(room);
  }

  startMatch(socket) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.hostId !== socket.id) return;
    if (room.status === 'playing') return;

    const activeSlots = room.slots.filter((s) => s.occupied && s.enabled);
    if (activeSlots.length < 2 && room.config.mode !== 'coop') {
      socket.emit('room:error', { message: 'PvP cần ít nhất 2 người/AI đang bật!' });
      return;
    }

    room.status = 'playing';
    this.broadcastRoom(room);
    if (this.onMatchStart) this.onMatchStart(room);
  }

  returnLobby(socket) {
    const room = this.getRoomForSocket(socket);
    if (!room) return;
    // Allow host or anyone when match ended
    if (room.status === 'playing' && room.hostId !== socket.id) {
      socket.emit('room:error', { message: 'Chỉ chủ phòng mới có thể quay về sảnh giữa trận.' });
      return;
    }
    if (room.match && this.onMatchAbort) this.onMatchAbort(room);
    room.status = 'lobby';
    room.match = null;
    this.io.to(room.code).emit('match:lobby', this.serializeRoom(room));
    this.broadcastRoom(room);
  }

  getRoomForSocket(socket) {
    const code = this.socketRoom.get(socket.id);
    if (!code) return null;
    return this.rooms.get(code) || null;
  }

  getRoom(code) {
    return this.rooms.get(code) || null;
  }
}

module.exports = { RoomManager };

  };
  __factories["./gameLoop"] = function(module, exports, require) {
'use strict';

const {
  ROLES,
  SPECIES_MAP,
  BOSSES,
  BUFFS,
  PINGS,
  getLevelFromExp,
  getStageFromLevel,
  getStageInfo,
  getLevelProgress
} = require('./config/species');
const { createMapState, isInWater, isOnIce } = require('./config/maps');
const { updateAiBot } = require('./ai');

const TICK_HZ = 20;
const TICK_DT = 1 / TICK_HZ;
const DAY_CYCLE_SEC = 150;
const PVP_ZONE_START_SEC = 90;
const PVP_ZONE_SHRINK_SEC = 75;
const REVIVE_TIME_SEC = 3.0;
const REVIVE_RANGE = 15;

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function dist(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
function randRange(a, b) { return a + Math.random() * (b - a); }

class GameMatch {
  constructor(io, room) {
    this.io = io;
    this.room = room;
    this.mode = room.config.mode;
    this.mapId = room.config.mapId;
    this.map = createMapState(this.mapId);
    this.structures = this.map.structures.map((s) => ({ ...s }));
    this.mines = (this.map.superMines || []).map((m) => ({
      ...m,
      maxHp: m.hp,
      destroyed: false,
      respawnTimer: 0
    }));

    this.players = [];
    this.enemies = [];
    this.crystals = [];
    this.buffs = [];
    this.pings = [];
    this.telegraphs = [];
    this.pendingActions = [];
    this.boss = null;

    this.running = false;
    this.ended = false;
    this.timer = null;
    this.time = 0;
    this.dayTime = 0.12; // starts in bright morning
    this.snapshotTick = 0;

    this.wave = 1;
    this.waveGoal = 10;
    this.waveGot = 0;
    this.zoneActive = false;
    this.zoneRadius = this.map.radius;
    this.lavaTimer = 7.0;
    this.sandstormTimer = 18.0;
    this.sandstormActive = false;
    this.sandstormLeft = 0;
    this.idSeq = 1;

    this.initPlayers();
    this.spawnInitialWorld();
  }

  initPlayers() {
    const activeSlots = this.room.slots.filter((s) => s.occupied && s.enabled);
    activeSlots.forEach((sl, idx) => {
      const sp = SPECIES_MAP[sl.speciesId] || SPECIES_MAP.godzilla;
      const spawn = this.map.spawns[idx % this.map.spawns.length] || { x: 0, z: 0 };
      const stInfo = getStageInfo(1);
      const maxHp = Math.round(sp.hp * stInfo.hpMult);
      this.players.push({
        id: sl.socketId || `ai_${sl.index}`,
        socketId: sl.socketId,
        slotIndex: sl.index,
        name: sl.name,
        isAI: Boolean(sl.isAI),
        speciesId: sp.id,
        role: sp.role,
        team: sl.team,
        x: spawn.x,
        z: spawn.z,
        vx: 0,
        vz: 0,
        rot: Math.atan2(-spawn.x, -spawn.z),
        inputX: 0,
        inputZ: 0,
        exp: 0,
        level: 1,
        stage: 1,
        hp: maxHp,
        maxHp,
        shieldHp: 0,
        shieldTimer: 0,
        cds: [0, 0, 0],
        atkTimer: 0,
        charging: false,
        downed: false,
        eliminated: false,
        respawnTimer: 0,
        reviveProgress: 0,
        poisonTimer: 0,
        poisonDps: 0,
        poisonOwner: null,
        slowTimer: 0,
        inkBlindTimer: 0,
        furyTimer: 0,
        hasteTimer: 0,
        antiSnowball: false,
        pingCd: 0,
        inWater: false,
        onIce: false,
        stats: {
          damageDealt: 0,
          structuresBroken: 0,
          kills: 0,
          revives: 0,
          crystals: 0
        }
      });
    });
  }

  spawnInitialWorld() {
    for (let i = 0; i < 12; i++) {
      this.spawnCrystalRandom();
    }
    for (let i = 0; i < 7; i++) {
      this.spawnEnemy(false);
    }
    // Seed 2 starter buff orbs near center avenues
    this.spawnBuff(randRange(-30, 30), randRange(-24, 24), 'fury');
    this.spawnBuff(randRange(-30, 30), randRange(-24, 24), 'haste');
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.io.to(this.room.code).emit('match:started', {
      mode: this.mode,
      map: this.map,
      structures: this.structures.map((s) => this.serializeStruct(s)),
      players: this.players.map((p) => this.serializePlayer(p)),
      wave: this.wave,
      waveGoal: this.waveGoal
    });

    this.timer = setInterval(() => this.tick(TICK_DT), 1000 / TICK_HZ);
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  onPlayerDisconnect(socketId, slotIdx) {
    const p = this.players.find((pl) => pl.socketId === socketId || pl.slotIndex === slotIdx);
    if (p) {
      p.isAI = true;
      p.socketId = null;
      p.name = `${p.name} (AI)`;
    }
  }

  handleInput(socketId, data) {
    const p = this.players.find((pl) => pl.socketId === socketId);
    if (!p || !data) return;
    let ix = Number(data.x) || 0;
    let iz = Number(data.z) || 0;
    const len = Math.hypot(ix, iz);
    if (len > 1) { ix /= len; iz /= len; }
    p.inputX = ix;
    p.inputZ = iz;
    if (data.rot !== undefined && Number.isFinite(Number(data.rot))) {
      p.rot = Number(data.rot);
    }
  }

  handleSkill(socketId, data) {
    const p = this.players.find((pl) => pl.socketId === socketId);
    if (!p || !data) return;
    const idx = Number(data.index);
    if (!Number.isInteger(idx) || idx < 0 || idx > 2) return;
    this.castSkill(p, idx, data.dirX, data.dirZ);
  }

  handlePing(socketId, data) {
    const p = this.players.find((pl) => pl.socketId === socketId);
    if (!p || !data || p.pingCd > 0) return;
    const pingCfg = PINGS[data.type] || PINGS.boss;
    const px = Number.isFinite(Number(data.x)) ? clamp(Number(data.x), -this.map.radius, this.map.radius) : p.x;
    const pz = Number.isFinite(Number(data.z)) ? clamp(Number(data.z), -this.map.radius, this.map.radius) : p.z;
    p.pingCd = 1.5;
    const pingObj = {
      id: 'pg_' + this.idSeq++,
      type: pingCfg.id,
      label: pingCfg.label,
      color: pingCfg.color,
      icon: pingCfg.icon,
      ownerName: p.name,
      x: px,
      z: pz,
      ttl: 4.5
    };
    this.pings.push(pingObj);
    this.io.to(this.room.code).emit('fx:ping', pingObj);
  }

  emitFx(ev, payload) {
    this.io.to(this.room.code).emit(ev, payload);
  }

  spawnCrystal(x, z, expAmt, mega) {
    const colors = [0x4cc9ff, 0xffbe2e, 0x66ffd6];
    this.crystals.push({
      id: 'cr_' + this.idSeq++,
      x: clamp(x, -this.map.radius + 8, this.map.radius - 8),
      z: clamp(z, -this.map.radius + 8, this.map.radius - 8),
      exp: expAmt || 22,
      mega: Boolean(mega),
      color: mega ? 0xffbe2e : colors[this.idSeq % colors.length]
    });
  }

  spawnCrystalRandom() {
    const an = Math.random() * Math.PI * 2;
    const d = 20 + Math.random() * (this.map.radius - 42);
    this.spawnCrystal(Math.cos(an) * d, Math.sin(an) * d, 20 + (this.wave === 2 ? 6 : 0), false);
  }

  spawnBuff(x, z, forcedType) {
    const keys = Object.keys(BUFFS);
    const type = forcedType && BUFFS[forcedType] ? forcedType : keys[Math.floor(Math.random() * keys.length)];
    const cfg = BUFFS[type];
    this.buffs.push({
      id: 'bf_' + this.idSeq++,
      type: cfg.id,
      name: cfg.name,
      color: cfg.color,
      x: clamp(x, -this.map.radius + 10, this.map.radius - 10),
      z: clamp(z, -this.map.radius + 10, this.map.radius - 10),
      ttl: 45
    });
  }

  spawnEnemy(isElite) {
    const an = Math.random() * Math.PI * 2;
    const d = 48 + Math.random() * 92;
    const x = Math.cos(an) * d;
    const z = Math.sin(an) * d;
    const maxHp = isElite ? 125 : 52;
    this.enemies.push({
      id: 'en_' + this.idSeq++,
      x, z,
      hp: maxHp,
      maxHp,
      spd: isElite ? 10.5 : 12.2,
      dmg: isElite ? 15 : 8,
      radius: isElite ? 5.2 : 3.8,
      cd: 0.6,
      exp: isElite ? 38 : 20,
      elite: Boolean(isElite),
      color: isElite ? 0x9b3a4a : 0x6b7c77
    });
  }

  spawnBoss() {
    let bossKey = this.room.config.bossId;
    if (!bossKey || bossKey === 'auto' || !BOSSES[bossKey]) {
      bossKey = this.mapId === 'kaiju_city' ? (Math.random() < 0.5 ? 'burning_godzilla' : 'ancient_kraken')
        : (this.mapId === 'volcanic_archipelago' ? 'burning_godzilla' : 'ancient_kraken');
    }
    const cfg = BOSSES[bossKey];
    const scaledHp = Math.round(cfg.hp * (0.75 + 0.12 * this.players.length));
    const spPos = this.map.bossSpawn || { x: 0, z: -76 };
    this.boss = {
      id: 'boss_main',
      bossId: cfg.id,
      speciesId: cfg.speciesId,
      variant: cfg.variant,
      name: cfg.name,
      x: spPos.x,
      z: spPos.z,
      rot: 0,
      hp: scaledHp,
      maxHp: scaledHp,
      spd: cfg.spd,
      radius: cfg.radius,
      scale: cfg.scale,
      fx: cfg.fx,
      cd: 2.2,
      patternIdx: 0,
      enraged: false,
      charging: false,
      atkTimer: 0
    };
    this.emitFx('fx:toast', { text: `CẢNH BÁO: BOSS ${cfg.name.toUpperCase()} XUẤT HIỆN!`, color: '#ff5940' });
    this.emitFx('fx:ring', { x: this.boss.x, z: this.boss.z, color: 0xff4238, radius: 52 });
    this.emitFx('fx:sfx', { name: 'roar' });
  }

  gainExp(player, amount, reason) {
    if (!player || amount <= 0) return;
    const prevStage = player.stage;
    const prevLevel = player.level;
    player.exp += Math.round(amount);
    player.level = getLevelFromExp(player.exp);
    const newStage = getStageFromLevel(player.level);

    if (newStage !== prevStage || player.level !== prevLevel) {
      player.stage = newStage;
      const stInfo = getStageInfo(newStage);
      const sp = SPECIES_MAP[player.speciesId];
      const newMax = Math.round(sp.hp * stInfo.hpMult);
      const hpGain = Math.max(0, newMax - player.maxHp);
      player.maxHp = newMax;
      player.hp = Math.min(player.maxHp, player.hp + hpGain + (newStage > prevStage ? 35 : 10));

      if (newStage > prevStage) {
        this.emitFx('fx:evolve', {
          playerId: player.id,
          name: player.name,
          speciesName: sp.name,
          stage: newStage,
          stageName: stInfo.name,
          x: player.x,
          z: player.z,
          color: sp.fx
        });
      }
    }
    if (reason) {
      this.emitFx('fx:label', { x: player.x, z: player.z, text: `+${Math.round(amount)} EXP${reason === 'bounty' ? ' (x2!)' : ''}`, color: reason === 'bounty' ? '#ffdf4d' : '#7eeeff' });
    }
  }

  getDamageMultiplier(attacker) {
    const st = getStageInfo(attacker.stage);
    const fury = attacker.furyTimer > 0 ? 1.30 : 1.0;
    return st.dmgMult * st.apexBonus * fury;
  }

  getRangeMultiplier(attacker) {
    return getStageInfo(attacker.stage).rangeMult;
  }

  applyDamageToPlayer(target, rawDmg, attacker, opts) {
    opts = opts || {};
    if (!target || target.downed || target.eliminated) return 0;
    // Tank role reduces incoming damage by 15%
    const roleCfg = ROLES[target.role];
    let dmg = Math.round(rawDmg * (roleCfg ? roleCfg.dmgTakenMult : 1.0));
    if (dmg <= 0) return 0;

    // Energy shield absorbs burst
    if (target.shieldHp > 0 && !opts.ignoreShield) {
      const absorbed = Math.min(target.shieldHp, dmg);
      target.shieldHp -= absorbed;
      dmg -= absorbed;
      this.emitFx('fx:label', { x: target.x, z: target.z, text: `Chắn ${absorbed}`, color: '#ffdf4d' });
      if (dmg <= 0) return 0;
    }

    target.hp = Math.max(0, target.hp - dmg);
    if (attacker && attacker.stats) attacker.stats.damageDealt += dmg;
    this.emitFx('fx:label', { x: target.x, z: target.z, text: `-${dmg}`, color: opts.poison ? '#8cff33' : '#ff6b5a' });

    if (opts.knockback && attacker) {
      const dx = target.x - attacker.x;
      const dz = target.z - attacker.z;
      const l = Math.hypot(dx, dz) || 1;
      target.x = clamp(target.x + (dx / l) * opts.knockback, -this.map.radius + 6, this.map.radius - 6);
      target.z = clamp(target.z + (dz / l) * opts.knockback, -this.map.radius + 6, this.map.radius - 6);
    }

    if (target.hp <= 0) {
      this.handlePlayerDown(target, attacker);
    }
    return dmg;
  }

  handlePlayerDown(victim, attacker) {
    victim.hp = 0;
    victim.downed = true;
    victim.reviveProgress = 0;
    victim.poisonTimer = 0;

    if (this.mode === 'coop') {
      this.emitFx('fx:toast', { text: `${victim.name} gục ngã! Lại gần 3s để cứu!`, color: '#ff5e4d' });
      return;
    }

    // PvP knockout drops a Mega EXP crystal worth ~30% of victim's progress
    const dropExp = Math.max(30, Math.round(victim.exp * 0.30));
    this.spawnCrystal(victim.x, victim.z, dropExp, true);
    this.emitFx('fx:burst', { x: victim.x, z: victim.z, color: 0xffbe2e, count: 22 });

    if (attacker && attacker.id && attacker.team !== victim.team) {
      attacker.stats.kills++;
      // Anti-Snowball Bounty: knocking out a higher-stage rival awards x2 EXP!
      const isBounty = victim.stage > attacker.stage;
      const killExp = isBounty ? 80 : 40;
      this.gainExp(attacker, killExp, isBounty ? 'bounty' : 'kill');
      if (isBounty) {
        this.emitFx('fx:toast', { text: `${attacker.name} hạ thú cấp cao ${victim.name}! THƯỞNG x2 EXP!`, color: '#ffdf4d' });
      } else {
        this.emitFx('fx:toast', { text: `${attacker.name} hạ gục ${victim.name}!`, color: '#ff8a47' });
      }
    }

    if (this.zoneActive) {
      victim.eliminated = true;
      victim.respawnTimer = 0;
      this.checkPvpVictory();
    } else {
      victim.respawnTimer = 4.0;
    }
  }

  damageStructure(struct, rawDmg, attacker) {
    if (!struct || struct.destroyed) return 0;
    const dmg = Math.max(1, Math.round(rawDmg));
    struct.hp = Math.max(0, struct.hp - dmg);
    if (attacker && attacker.stats) attacker.stats.damageDealt += dmg;

    const newTiers = struct.hp <= 0 ? 0 : Math.max(1, Math.ceil(struct.hp / struct.hpPerTier));
    if (newTiers < struct.tiers) {
      struct.tiers = newTiers;
      this.emitFx('fx:debris', {
        x: struct.x,
        y: (newTiers + 0.5) * struct.tierHeight,
        z: struct.z,
        colors: struct.colors,
        count: 18
      });
      this.emitFx('fx:sfx', { name: 'collapse' });
    }

    if (struct.hp <= 0 && !struct.destroyed) {
      struct.destroyed = true;
      struct.tiers = 0;
      if (attacker && attacker.stats) {
        attacker.stats.structuresBroken++;
        this.awardSharedExp(attacker, struct.expDrop);
      }
      this.spawnCrystal(struct.x + randRange(-5, 5), struct.z + randRange(-5, 5), Math.round(struct.expDrop * 0.7), true);
      if (Math.random() < struct.buffChance) {
        this.spawnBuff(struct.x + randRange(-6, 6), struct.z + randRange(-6, 6));
      }
      if (this.mode === 'coop' && !this.boss) {
        this.waveGot++;
        this.checkWaveProgress();
      }
      this.emitFx('fx:ring', { x: struct.x, z: struct.z, color: struct.colors[2] || 0xffbe2e, radius: 18 });
    }
    return dmg;
  }

  damageMine(mine, rawDmg, attacker) {
    if (!mine || mine.destroyed) return;
    mine.hp = Math.max(0, mine.hp - Math.round(rawDmg));
    if (attacker && attacker.stats) attacker.stats.damageDealt += Math.round(rawDmg);
    if (mine.hp <= 0) {
      mine.destroyed = true;
      mine.respawnTimer = 24;
      for (let i = 0; i < 3; i++) {
        this.spawnCrystal(mine.x + randRange(-8, 8), mine.z + randRange(-8, 8), Math.round(mine.exp * 0.55), i === 0);
      }
      this.spawnBuff(mine.x, mine.z);
      if (attacker) {
        this.awardSharedExp(attacker, mine.exp);
        this.emitFx('fx:toast', { text: `${attacker.name} phá Siêu Mỏ Tinh Thể!`, color: '#4cd8ff' });
      }
      this.emitFx('fx:burst', { x: mine.x, z: mine.z, color: 0x48e5ff, count: 28 });
    }
  }

  awardSharedExp(earner, amount) {
    if (!earner) return;
    this.gainExp(earner, amount);
    if (this.mode === 'coop') {
      this.players.forEach((p) => {
        if (p.id !== earner.id && p.team === earner.team) {
          this.gainExp(p, Math.round(amount * 0.50));
        }
      });
    }
  }

  checkWaveProgress() {
    if (this.mode !== 'coop' || this.boss) return;
    if (this.waveGot >= this.waveGoal) {
      if (this.wave === 1) {
        this.wave = 2;
        this.waveGot = 0;
        this.waveGoal = 10;
        this.emitFx('fx:toast', { text: 'ĐỢT 2: QUÁI TINH ANH XUẤT HIỆN!', color: '#ffbe2e' });
        for (let i = 0; i < 4; i++) this.spawnEnemy(true);
      } else if (this.wave === 2) {
        this.wave = 3;
        this.spawnBoss();
      }
    }
  }

  // Ray-vs-AABB/circle cover check for Atomic Breath & Hydra Tri-Beam
  computeBeamEnd(x, z, dirX, dirZ, maxLen) {
    let bestLen = maxLen;
    let hitStruct = null;
    for (const s of this.structures) {
      if (s.destroyed || !s.isCover) continue;
      const sx = s.x - x;
      const sz = s.z - z;
      const proj = sx * dirX + sz * dirZ;
      if (proj < 2 || proj > bestLen) continue;
      const perp = Math.abs(sx * (-dirZ) + sz * dirX);
      if (perp <= s.radius + 2.5) {
        bestLen = Math.max(4, proj - s.radius * 0.6);
        hitStruct = s;
      }
    }
    return { len: bestLen, hitStruct };
  }

  castSkill(player, skillIdx, dirX, dirZ) {
    if (player.downed || player.eliminated) return false;
    const sp = SPECIES_MAP[player.speciesId];
    const sk = sp.skills[skillIdx];
    if (!sk) return false;
    if (player.stage < sk.unlockStage || player.cds[skillIdx] > 0) return false;

    const fx = Number.isFinite(Number(dirX)) ? Number(dirX) : Math.sin(player.rot);
    const fz = Number.isFinite(Number(dirZ)) ? Number(dirZ) : Math.cos(player.rot);
    const fl = Math.hypot(fx, fz) || 1;
    const dx = fx / fl;
    const dz = fz / fl;
    player.rot = Math.atan2(dx, dz);

    player.cds[skillIdx] = sk.cd;
    player.atkTimer = 0.42;
    const dmg = Math.round(sk.dmg * this.getDamageMultiplier(player));
    const rm = this.getRangeMultiplier(player);
    const range = sk.range * rm;
    const radius = (sk.radius || 10) * rm;

    if (sk.windup && sk.windup >= 0.25) {
      player.charging = true;
      const tx = (sk.kind === 'telegraph_meteor' || sk.kind === 'dive_meteor' || sk.kind === 'burrow_ambush')
        ? clamp(player.x + dx * Math.min(range, sk.dashDist || 28), -this.map.radius + 8, this.map.radius - 8)
        : player.x;
      const tz = (sk.kind === 'telegraph_meteor' || sk.kind === 'dive_meteor' || sk.kind === 'burrow_ambush')
        ? clamp(player.z + dz * Math.min(range, sk.dashDist || 28), -this.map.radius + 8, this.map.radius - 8)
        : player.z;
      const teleType = (sk.kind === 'telegraph_beam' || sk.kind === 'telegraph_wave') ? 'beam' : 'circle';
      this.emitFx('fx:telegraph', {
        type: teleType,
        x: tx,
        z: tz,
        dirX: dx,
        dirZ: dz,
        radius,
        length: range,
        width: (sk.width || 7) * rm,
        duration: sk.windup,
        color: sp.fx,
        ownerId: player.id
      });
      this.emitFx('fx:sfx', { name: 'charge' });
      this.pendingActions.push({
        delay: sk.windup,
        fn: () => {
          player.charging = false;
          if (!player.downed && !player.eliminated) {
            this.executeSkill(player, sp, sk, dmg, range, radius, dx, dz, tx, tz);
          }
        }
      });
      return true;
    }

    this.executeSkill(player, sp, sk, dmg, range, radius, dx, dz, player.x + dx * Math.min(10, range), player.z + dz * Math.min(10, range));
    return true;
  }

  executeSkill(player, sp, sk, dmg, range, radius, dx, dz, targetX, targetZ) {
    const colorHex = parseInt(sp.fx.replace('#', ''), 16);

    if (sk.kind === 'telegraph_beam') {
      const { len, hitStruct } = this.computeBeamEnd(player.x, player.z, dx, dz, range);
      this.emitFx('fx:beam', {
        ownerId: player.id,
        x: player.x,
        z: player.z,
        dirX: dx,
        dirZ: dz,
        length: len,
        color: colorHex,
        duration: sk.duration || 0.72,
        width: sk.id === 'tri_beam' ? 1.35 : 1.05
      });
      this.emitFx('fx:sfx', { name: 'beam' });
      if (hitStruct) this.damageStructure(hitStruct, dmg * 1.1, player);
      this.hitLineEntities(player, player.x, player.z, dx, dz, len, (sk.width || 6.5) * 0.85, dmg, {});
      return;
    }

    if (sk.kind === 'telegraph_wave') {
      this.emitFx('fx:beam', {
        ownerId: player.id,
        x: player.x,
        z: player.z,
        dirX: dx,
        dirZ: dz,
        length: range,
        color: 0x38d9ff,
        duration: 0.55,
        width: 2.0
      });
      this.emitFx('fx:sfx', { name: 'boom' });
      this.hitLineEntities(player, player.x, player.z, dx, dz, range, (sk.width || 14) * 0.75, dmg, { knockback: sk.knockback || 18 });
      return;
    }

    if (sk.kind === 'dash_aoe' || sk.kind === 'dive_meteor' || sk.kind === 'burrow_ambush') {
      const d = Math.min(sk.dashDist || 22, range);
      player.x = clamp(player.x + dx * d, -this.map.radius + 8, this.map.radius - 8);
      player.z = clamp(player.z + dz * d, -this.map.radius + 8, this.map.radius - 8);
      this.emitFx('fx:ring', { x: player.x, z: player.z, color: colorHex, radius });
      this.emitFx('fx:burst', { x: player.x, z: player.z, color: colorHex, count: 18 });
      this.emitFx('fx:sfx', { name: 'boom' });
      this.hitRadiusEntities(player, player.x, player.z, radius, dmg, {
        knockback: sk.knockback,
        poisonDps: sk.poisonDps,
        poisonDur: sk.poisonDur
      });
      return;
    }

    if (sk.kind === 'shield_pulse') {
      player.shieldHp = Math.max(player.shieldHp, Math.round(player.maxHp * (sk.shieldPct || 0.3)));
      player.shieldTimer = sk.shieldDur || 6.0;
      this.emitFx('fx:ring', { x: player.x, z: player.z, color: 0xffdf4d, radius });
      this.emitFx('fx:sfx', { name: 'roar' });
      this.hitRadiusEntities(player, player.x, player.z, radius, dmg, { knockback: sk.knockback || 10 });
      return;
    }

    if (sk.kind === 'orbit_storm') {
      player.shieldHp = Math.max(player.shieldHp, Math.round(player.maxHp * (sk.shieldPct || 0.2)));
      player.shieldTimer = sk.shieldDur || 4.5;
      const pulses = sk.pulses || 3;
      for (let i = 0; i < pulses; i++) {
        this.pendingActions.push({
          delay: i * 0.45,
          fn: () => {
            if (player.downed || player.eliminated) return;
            this.emitFx('fx:ring', { x: player.x, z: player.z, color: colorHex, radius });
            this.emitFx('fx:sfx', { name: 'boom' });
            this.hitRadiusEntities(player, player.x, player.z, radius, dmg, { knockback: 6 });
          }
        });
      }
      return;
    }

    if (sk.kind === 'pearl_heal') {
      const healAmt = Math.round(player.maxHp * (sk.healPct || 0.28));
      if (this.mode === 'coop') {
        this.players.forEach((ally) => {
          if (ally.team === player.team && !ally.downed && dist(player.x, player.z, ally.x, ally.z) <= radius + 12) {
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            this.emitFx('fx:label', { x: ally.x, z: ally.z, text: `+${healAmt} HP`, color: '#46f07e' });
          }
        });
      } else {
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
        this.emitFx('fx:label', { x: player.x, z: player.z, text: `+${healAmt} HP`, color: '#46f07e' });
      }
      this.emitFx('fx:ring', { x: player.x, z: player.z, color: 0x66ffd6, radius });
      this.emitFx('fx:sfx', { name: 'heal' });
      this.hitRadiusEntities(player, player.x, player.z, radius, dmg, { knockback: sk.knockback || 16 });
      return;
    }

    if (sk.kind === 'rebirth_nova') {
      const healAmt = Math.round(player.maxHp * (sk.healPct || 0.50));
      player.hp = Math.min(player.maxHp, player.hp + healAmt);
      if (sk.cleanse) {
        player.poisonTimer = 0;
        player.slowTimer = 0;
        player.inkBlindTimer = 0;
      }
      this.emitFx('fx:label', { x: player.x, z: player.z, text: `Niết bàn +${healAmt}`, color: '#ffe047' });
      this.emitFx('fx:ring', { x: player.x, z: player.z, color: 0xff961f, radius });
      this.emitFx('fx:burst', { x: player.x, z: player.z, color: 0xffe047, count: 28 });
      this.emitFx('fx:sfx', { name: 'evolve' });
      this.hitRadiusEntities(player, player.x, player.z, radius, dmg, { knockback: 14 });
      return;
    }

    if (sk.kind === 'vortex_pull') {
      this.emitFx('fx:ring', { x: player.x, z: player.z, color: 0x38d9c0, radius });
      this.emitFx('fx:sfx', { name: 'boom' });
      this.hitRadiusEntities(player, player.x, player.z, radius, dmg, {
        pullTo: { x: player.x, z: player.z, force: sk.pullForce || 14 },
        slowDur: sk.slowDur
      });
      return;
    }

    if (sk.kind === 'telegraph_meteor') {
      this.emitFx('fx:ring', { x: targetX, z: targetZ, color: colorHex, radius });
      this.emitFx('fx:burst', { x: targetX, z: targetZ, color: colorHex, count: 24 });
      this.emitFx('fx:sfx', { name: 'boom' });
      this.hitRadiusEntities(player, targetX, targetZ, radius, dmg, { knockback: 8 });
      return;
    }

    // Standard melee cone / AoE / poison / ink / fan breath
    const hitX = (sk.kind === 'spin_aoe' || sk.kind === 'melee_aoe' || sk.kind === 'telegraph_aoe') ? player.x : targetX;
    const hitZ = (sk.kind === 'spin_aoe' || sk.kind === 'melee_aoe' || sk.kind === 'telegraph_aoe') ? player.z : targetZ;
    this.emitFx('fx:ring', { x: hitX, z: hitZ, color: colorHex, radius: Math.min(radius, 28) });
    this.emitFx('fx:burst', { x: hitX, z: hitZ, color: sk.kind === 'ink_cone' ? 0x36194f : colorHex, count: 14 });
    this.emitFx('fx:sfx', { name: sk.windup ? 'boom' : 'hit' });

    this.hitRadiusEntities(player, hitX, hitZ, radius, dmg, {
      knockback: sk.knockback,
      poisonDps: sk.poisonDps,
      poisonDur: sk.poisonDur,
      slowDur: sk.slowDur,
      blindDur: sk.blindDur
    });
  }

  hitLineEntities(attacker, ox, oz, dx, dz, len, halfWidth, dmg, opts) {
    const hitTest = (ex, ez, er) => {
      const rx = ex - ox;
      const rz = ez - oz;
      const proj = rx * dx + rz * dz;
      if (proj < -2 || proj > len + er) return false;
      const perp = Math.abs(rx * (-dz) + rz * dx);
      return perp <= halfWidth + er;
    };

    for (const p of this.players) {
      if (p.id === attacker.id || p.team === attacker.team || p.downed || p.eliminated) continue;
      if (hitTest(p.x, p.z, 5)) this.applyDamageToPlayer(p, dmg, attacker, opts);
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (hitTest(e.x, e.z, e.radius)) this.damageEnemy(e, i, dmg, attacker);
    }
    if (this.boss && hitTest(this.boss.x, this.boss.z, this.boss.radius)) {
      this.damageBoss(dmg, attacker);
    }
    for (const m of this.mines) {
      if (!m.destroyed && hitTest(m.x, m.z, m.r)) this.damageMine(m, dmg, attacker);
    }
  }

  hitRadiusEntities(attacker, cx, cz, radius, dmg, opts) {
    opts = opts || {};
    for (const p of this.players) {
      if (p.id === attacker.id || p.team === attacker.team || p.downed || p.eliminated) continue;
      if (dist(cx, cz, p.x, p.z) <= radius + 4.5) {
        this.applyDamageToPlayer(p, dmg, attacker, opts);
        if (opts.poisonDur) { p.poisonTimer = opts.poisonDur; p.poisonDps = opts.poisonDps || 10; p.poisonOwner = attacker; }
        if (opts.slowDur) p.slowTimer = Math.max(p.slowTimer, opts.slowDur);
        if (opts.blindDur) p.inkBlindTimer = Math.max(p.inkBlindTimer, opts.blindDur);
        if (opts.pullTo) {
          const dx = opts.pullTo.x - p.x;
          const dz = opts.pullTo.z - p.z;
          const d = Math.hypot(dx, dz) || 1;
          p.x += (dx / d) * Math.min(d * 0.6, opts.pullTo.force);
          p.z += (dz / d) * Math.min(d * 0.6, opts.pullTo.force);
        }
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (dist(cx, cz, e.x, e.z) <= radius + e.radius) {
        if (opts.pullTo) {
          const dx = opts.pullTo.x - e.x;
          const dz = opts.pullTo.z - e.z;
          const d = Math.hypot(dx, dz) || 1;
          e.x += (dx / d) * Math.min(d * 0.6, opts.pullTo.force);
          e.z += (dz / d) * Math.min(d * 0.6, opts.pullTo.force);
        }
        this.damageEnemy(e, i, dmg, attacker);
      }
    }

    if (this.boss && dist(cx, cz, this.boss.x, this.boss.z) <= radius + this.boss.radius) {
      this.damageBoss(dmg, attacker);
    }

    for (const s of this.structures) {
      if (!s.destroyed && dist(cx, cz, s.x, s.z) <= radius + s.radius) {
        this.damageStructure(s, dmg, attacker);
      }
    }

    for (const m of this.mines) {
      if (!m.destroyed && dist(cx, cz, m.x, m.z) <= radius + m.r) {
        this.damageMine(m, dmg, attacker);
      }
    }
  }

  damageEnemy(e, idx, dmg, attacker) {
    e.hp -= dmg;
    if (attacker && attacker.stats) attacker.stats.damageDealt += dmg;
    if (e.hp <= 0) {
      this.enemies.splice(idx, 1);
      this.emitFx('fx:burst', { x: e.x, z: e.z, color: e.color, count: 14 });
      if (attacker) {
        attacker.stats.kills++;
        this.awardSharedExp(attacker, e.exp);
      }
      this.spawnCrystal(e.x, e.z, e.elite ? 28 : 16, e.elite);
      if (e.elite && Math.random() < 0.7) this.spawnBuff(e.x + 2, e.z);
      if (this.mode === 'coop' && !this.boss) {
        this.waveGot++;
        this.checkWaveProgress();
      }
    }
  }

  damageBoss(dmg, attacker) {
    if (!this.boss) return;
    this.boss.hp = Math.max(0, this.boss.hp - dmg);
    if (attacker && attacker.stats) attacker.stats.damageDealt += dmg;
    if (!this.boss.enraged && this.boss.hp <= this.boss.maxHp * 0.4) {
      this.boss.enraged = true;
      this.boss.spd *= 1.25;
      this.emitFx('fx:toast', { text: `${this.boss.name} CUỒNG NỘ! Cẩn thận chiêu diện rộng!`, color: '#ff3b28' });
    }
    if (this.boss.hp <= 0) {
      this.emitFx('fx:burst', { x: this.boss.x, z: this.boss.z, color: 0xff961f, count: 40 });
      this.emitFx('fx:ring', { x: this.boss.x, z: this.boss.z, color: 0xffdf4d, radius: 60 });
      this.boss = null;
      this.finishMatch(true, 'Đội đã hợp sức hạ gục Boss Raid!', 0);
    }
  }

  checkPvpVictory() {
    if (this.ended || this.mode === 'coop') return;
    const alive = this.players.filter((p) => !p.eliminated);
    if (this.mode === 'pvp_ffa') {
      if (alive.length <= 1) {
        const winner = alive[0];
        this.finishMatch(true, winner ? `${winner.name} chiến thắng Tranh bá!` : 'Hòa!', winner ? winner.team : -1);
      }
    } else if (this.mode === 'pvp_2v2') {
      const aliveTeams = new Set(alive.map((p) => p.team));
      if (aliveTeams.size <= 1) {
        const wt = [...aliveTeams][0];
        const label = wt === 0 ? 'Đội Xanh chiến thắng 2v2!' : (wt === 1 ? 'Đội Đỏ chiến thắng 2v2!' : 'Hòa!');
        this.finishMatch(true, label, wt !== undefined ? wt : -1);
      }
    }
  }

  finishMatch(victory, subtitle, winnerTeam) {
    if (this.ended) return;
    this.ended = true;
    this.stop();
    this.room.status = 'ended';

    const rows = this.players.map((p) => {
      const sp = SPECIES_MAP[p.speciesId];
      const st = getStageInfo(p.stage);
      const score = Math.round(
        p.stats.damageDealt * 0.4 +
        p.stats.kills * 120 +
        p.stats.structuresBroken * 90 +
        p.stats.revives * 250
      );
      return {
        id: p.id,
        name: p.name,
        speciesName: sp ? sp.name : p.speciesId,
        team: p.team,
        level: p.level,
        stage: p.stage,
        stageName: st.name,
        damageDealt: Math.round(p.stats.damageDealt),
        structuresBroken: p.stats.structuresBroken,
        kills: p.stats.kills,
        revives: p.stats.revives,
        score
      };
    });
    rows.sort((a, b) => b.score - a.score);
    const mvp = rows[0] || null;

    this.io.to(this.room.code).emit('match:ended', {
      victory,
      subtitle,
      winnerTeam: winnerTeam !== undefined ? winnerTeam : -1,
      mode: this.mode,
      mvpId: mvp ? mvp.id : null,
      mvpName: mvp ? mvp.name : '',
      stats: rows
    });
  }

  tick(dt) {
    if (!this.running || this.ended) return;
    this.time += dt;
    this.dayTime = (this.dayTime + dt / DAY_CYCLE_SEC) % 1;

    // Scheduled telegraphed skill executions
    for (let i = this.pendingActions.length - 1; i >= 0; i--) {
      this.pendingActions[i].delay -= dt;
      if (this.pendingActions[i].delay <= 0) {
        const act = this.pendingActions.splice(i, 1)[0];
        try { act.fn(); } catch (_) {}
      }
    }

    // Map hazards: Volcanic lava rain & Ancient Oasis sandstorm
    this.updateHazards(dt);

    // Respawn super crystal mines
    for (const m of this.mines) {
      if (m.destroyed) {
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) { m.destroyed = false; m.hp = m.maxHp; }
      }
    }

    // PvP 90s shrinking zone
    if (this.mode !== 'coop') {
      if (!this.zoneActive && this.time >= PVP_ZONE_START_SEC) {
        this.zoneActive = true;
        this.emitFx('fx:toast', { text: 'VÒNG BO BẮT ĐẦU THU HẸP! HÃY VÀO TÂM SÂN!', color: '#ff4938' });
        this.emitFx('fx:sfx', { name: 'roar' });
      }
      if (this.zoneActive) {
        const shrinkT = Math.min(1, (this.time - PVP_ZONE_START_SEC) / PVP_ZONE_SHRINK_SEC);
        this.zoneRadius = this.map.radius - (this.map.radius - 22) * shrinkT;
      }
    }

    // Keep wild monsters & crystals populated
    if (!this.boss && this.crystals.length < 13 && Math.random() < 0.04) this.spawnCrystalRandom();
    if (!this.boss && this.enemies.length < (this.wave === 2 ? 9 : 7) && Math.random() < 0.035) {
      this.spawnEnemy(this.wave === 2 && Math.random() < 0.55);
    }

    // Expire buffs & pings
    for (let i = this.buffs.length - 1; i >= 0; i--) {
      this.buffs[i].ttl -= dt;
      if (this.buffs[i].ttl <= 0) this.buffs.splice(i, 1);
    }
    for (let i = this.pings.length - 1; i >= 0; i--) {
      this.pings[i].ttl -= dt;
      if (this.pings[i].ttl <= 0) this.pings.splice(i, 1);
    }

    // Update players & AI bots
    this.updatePlayers(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);

    // Check Co-op total defeat
    if (this.mode === 'coop' && this.players.length > 0 && this.players.every((p) => p.downed)) {
      this.finishMatch(false, 'Cả đội đã gục ngã! Hãy thử lại!', -1);
      return;
    }

    this.snapshotTick++;
    if (this.snapshotTick >= 1) {
      this.snapshotTick = 0;
      this.io.to(this.room.code).emit('match:snapshot', this.buildSnapshot());
    }
  }

  updateHazards(dt) {
    const hz = this.map.hazards;
    if (!hz) return;
    if (hz.kind === 'lava_rain') {
      this.lavaTimer -= dt;
      if (this.lavaTimer <= 0) {
        this.lavaTimer = hz.interval || 11;
        const count = hz.count || 4;
        for (let i = 0; i < count; i++) {
          const an = Math.random() * Math.PI * 2;
          const d = 14 + Math.random() * 115;
          const lx = Math.cos(an) * d;
          const lz = Math.sin(an) * d;
          const r = hz.radius || 14;
          const windup = hz.windup || 1.4;
          this.emitFx('fx:telegraph', { type: 'circle', x: lx, z: lz, radius: r, duration: windup, color: '#ff491f' });
          this.pendingActions.push({
            delay: windup,
            fn: () => {
              this.emitFx('fx:ring', { x: lx, z: lz, color: 0xff551f, radius: r });
              this.emitFx('fx:burst', { x: lx, z: lz, color: 0xff7b1f, count: 16 });
              this.players.forEach((p) => {
                if (!p.downed && dist(p.x, p.z, lx, lz) <= r + 4) {
                  this.applyDamageToPlayer(p, hz.dmg || 32, null, {});
                }
              });
            }
          });
        }
      }
    } else if (hz.kind === 'sandstorm') {
      if (this.sandstormActive) {
        this.sandstormLeft -= dt;
        if (this.sandstormLeft <= 0) {
          this.sandstormActive = false;
          this.sandstormTimer = hz.interval || 26;
        }
      } else {
        this.sandstormTimer -= dt;
        if (this.sandstormTimer <= 0) {
          this.sandstormActive = true;
          this.sandstormLeft = hz.duration || 8;
          this.emitFx('fx:toast', { text: 'Bão cát đang thổi qua sa mạc!', color: '#e6c88a' });
        }
      }
    }
  }

  updatePlayers(dt) {
    const mapR = this.map.radius - 6;

    for (const p of this.players) {
      if (p.pingCd > 0) p.pingCd = Math.max(0, p.pingCd - dt);
      for (let i = 0; i < 3; i++) if (p.cds[i] > 0) p.cds[i] = Math.max(0, p.cds[i] - dt);
      if (p.atkTimer > 0) p.atkTimer = Math.max(0, p.atkTimer - dt);
      if (p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);
      if (p.inkBlindTimer > 0) p.inkBlindTimer = Math.max(0, p.inkBlindTimer - dt);
      if (p.furyTimer > 0) p.furyTimer = Math.max(0, p.furyTimer - dt);
      if (p.hasteTimer > 0) p.hasteTimer = Math.max(0, p.hasteTimer - dt);
      if (p.shieldTimer > 0) {
        p.shieldTimer = Math.max(0, p.shieldTimer - dt);
        if (p.shieldTimer === 0) p.shieldHp = 0;
      }

      if (p.poisonTimer > 0 && !p.downed && !p.eliminated) {
        p.poisonTimer = Math.max(0, p.poisonTimer - dt);
        this.applyDamageToPlayer(p, p.poisonDps * dt, p.poisonOwner, { poison: true, ignoreShield: true });
      }

      if (p.eliminated) continue;

      if (p.downed) {
        if (this.mode === 'coop') {
          // Co-op 3-second Revive check
          const rescuer = this.players.find((a) => a.id !== p.id && a.team === p.team && !a.downed && dist(a.x, a.z, p.x, p.z) <= REVIVE_RANGE);
          if (rescuer) {
            p.reviveProgress = Math.min(1, p.reviveProgress + dt / REVIVE_TIME_SEC);
            if (p.reviveProgress >= 1) {
              p.downed = false;
              p.reviveProgress = 0;
              p.hp = Math.round(p.maxHp * 0.65);
              rescuer.stats.revives++;
              this.emitFx('fx:ring', { x: p.x, z: p.z, color: 0x46f07e, radius: 16 });
              this.emitFx('fx:toast', { text: `${rescuer.name} đã cứu sống ${p.name}!`, color: '#46f07e' });
              this.emitFx('fx:sfx', { name: 'heal' });
            }
          } else {
            p.reviveProgress = Math.max(0, p.reviveProgress - dt * 0.35);
          }
        } else if (!this.zoneActive && p.respawnTimer > 0) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            p.downed = false;
            p.hp = p.maxHp;
            const an = Math.random() * Math.PI * 2;
            p.x = Math.cos(an) * 70;
            p.z = Math.sin(an) * 70;
            this.emitFx('fx:ring', { x: p.x, z: p.z, color: 0x4cc9ff, radius: 16 });
          }
        }
        continue;
      }

      // PvP Anti-Snowball check: +15% speed if lower evolution stage than nearest rival
      p.antiSnowball = false;
      if (this.mode !== 'coop') {
        let nearest = null;
        let nd = Infinity;
        for (const r of this.players) {
          if (r.id === p.id || r.team === p.team || r.eliminated) continue;
          const d = dist(p.x, p.z, r.x, r.z);
          if (d < nd) { nd = d; nearest = r; }
        }
        if (nearest && p.stage < nearest.stage) p.antiSnowball = true;
      }

      let mx = p.inputX;
      let mz = p.inputZ;
      if (p.isAI) {
        const ai = updateAiBot(p, this, dt);
        mx = ai.moveX;
        mz = ai.moveZ;
        if (ai.castSkill >= 0) this.castSkill(p, ai.castSkill);
      }

      const sp = SPECIES_MAP[p.speciesId];
      p.inWater = isInWater(this.map, p.x, p.z);
      p.onIce = isOnIce(this.map, p.x, p.z);

      let spd = sp.spd;
      if (sp.aquatic && p.inWater) spd *= 1.20;
      if (p.antiSnowball) spd *= 1.15;
      if (p.hasteTimer > 0) spd *= 1.35;
      if (p.slowTimer > 0) spd *= 0.65;
      if (p.charging) spd *= 0.35;

      // Frosty Ruins ice momentum sliding
      if (p.onIce) {
        p.vx += (mx * spd * 1.18 - p.vx) * Math.min(1, dt * 2.4);
        p.vz += (mz * spd * 1.18 - p.vz) * Math.min(1, dt * 2.4);
      } else {
        p.vx = mx * spd;
        p.vz = mz * spd;
      }

      p.x += p.vx * dt;
      p.z += p.vz * dt;
      const dC = Math.hypot(p.x, p.z);
      if (dC > mapR) { p.x = (p.x / dC) * mapR; p.z = (p.z / dC) * mapR; }

      if (!p.isAI && Math.hypot(mx, mz) > 0.1) {
        const wantRot = Math.atan2(mx, mz);
        const diff = Math.atan2(Math.sin(wantRot - p.rot), Math.cos(wantRot - p.rot));
        p.rot += clamp(diff * 8, -7, 7) * dt;
      }

      // PvP outside shrinking zone damage
      if (this.zoneActive && Math.hypot(p.x, p.z) > this.zoneRadius) {
        const zoneDps = 12 + (this.time - PVP_ZONE_START_SEC) * 0.2;
        this.applyDamageToPlayer(p, zoneDps * dt, null, { ignoreShield: true });
      }

      // Collect crystals
      for (let i = this.crystals.length - 1; i >= 0; i--) {
        const c = this.crystals[i];
        if (dist(p.x, p.z, c.x, c.z) <= 8.5) {
          this.crystals.splice(i, 1);
          p.stats.crystals++;
          this.awardSharedExp(p, c.exp);
          this.emitFx('fx:burst', { x: c.x, z: c.z, color: c.color, count: 10 });
          this.emitFx('fx:sfx', { name: 'gem' });
          if (this.mode === 'coop' && !this.boss) {
            this.waveGot++;
            this.checkWaveProgress();
          }
        }
      }

      // Collect buff orbs
      for (let i = this.buffs.length - 1; i >= 0; i--) {
        const b = this.buffs[i];
        if (dist(p.x, p.z, b.x, b.z) <= 8.5) {
          this.buffs.splice(i, 1);
          const cfg = BUFFS[b.type];
          if (cfg.id === 'heal') {
            const h = Math.round(p.maxHp * cfg.healPct);
            p.hp = Math.min(p.maxHp, p.hp + h);
            this.emitFx('fx:label', { x: p.x, z: p.z, text: `+${h} HP`, color: '#46f07e' });
          } else if (cfg.id === 'fury') {
            p.furyTimer = cfg.duration;
            this.emitFx('fx:label', { x: p.x, z: p.z, text: 'Cuồng nộ +30%', color: '#ff5238' });
          } else if (cfg.id === 'haste') {
            p.hasteTimer = cfg.duration;
            this.emitFx('fx:label', { x: p.x, z: p.z, text: 'Tăng tốc +35%', color: '#4cc9ff' });
          } else if (cfg.id === 'shield') {
            p.shieldHp = Math.max(p.shieldHp, cfg.shieldAmt);
            p.shieldTimer = cfg.duration;
            this.emitFx('fx:label', { x: p.x, z: p.z, text: 'Khiên Năng lượng', color: '#ffdf4d' });
          }
          this.emitFx('fx:sfx', { name: 'heal' });
        }
      }
    }
  }

  updateEnemies(dt) {
    for (const e of this.enemies) {
      if (e.cd > 0) e.cd -= dt;
      let target = null;
      let minD = 999;
      for (const p of this.players) {
        if (p.downed || p.eliminated) continue;
        const d = dist(e.x, e.z, p.x, p.z);
        if (d < minD) { minD = d; target = p; }
      }
      if (!target) continue;
      if (minD > e.radius + 5.5) {
        e.x += ((target.x - e.x) / minD) * e.spd * dt;
        e.z += ((target.z - e.z) / minD) * e.spd * dt;
      } else if (e.cd <= 0) {
        e.cd = 1.45;
        this.applyDamageToPlayer(target, e.dmg, null, {});
      }
    }
  }

  updateBoss(dt) {
    const boss = this.boss;
    if (!boss) return;
    if (boss.cd > 0) boss.cd -= dt;
    if (boss.atkTimer > 0) boss.atkTimer = Math.max(0, boss.atkTimer - dt);

    let target = null;
    let minD = 999;
    for (const p of this.players) {
      if (p.downed || p.eliminated) continue;
      const d = dist(boss.x, boss.z, p.x, p.z);
      if (d < minD) { minD = d; target = p; }
    }
    if (!target) return;

    const dx = target.x - boss.x;
    const dz = target.z - boss.z;
    const d = Math.hypot(dx, dz) || 1;
    boss.rot = Math.atan2(dx, dz);

    if (d > 26 && !boss.charging) {
      boss.x += (dx / d) * boss.spd * dt;
      boss.z += (dz / d) * boss.spd * dt;
    }

    if (boss.cd <= 0) {
      boss.cd = boss.enraged ? 2.6 : 3.6;
      boss.patternIdx = (boss.patternIdx + 1) % 2;
      boss.charging = true;
      boss.atkTimer = 0.8;

      if (boss.patternIdx === 0) {
        // Telegraphed Radial Pulse / Maelstrom
        const r = boss.enraged ? 44 : 36;
        const bDmg = boss.enraged ? 44 : 34;
        this.emitFx('fx:telegraph', { type: 'circle', x: boss.x, z: boss.z, radius: r, duration: 0.75, color: boss.fx });
        this.emitFx('fx:sfx', { name: 'charge' });
        this.pendingActions.push({
          delay: 0.75,
          fn: () => {
            if (!this.boss) return;
            this.boss.charging = false;
            this.emitFx('fx:ring', { x: this.boss.x, z: this.boss.z, color: parseInt(boss.fx.replace('#', ''), 16), radius: r });
            this.emitFx('fx:burst', { x: this.boss.x, z: this.boss.z, color: parseInt(boss.fx.replace('#', ''), 16), count: 30 });
            this.emitFx('fx:sfx', { name: 'boom' });
            this.players.forEach((p) => {
              if (!p.downed && dist(p.x, p.z, this.boss.x, this.boss.z) <= r + 4) {
                this.applyDamageToPlayer(p, bDmg, null, { knockback: 18 });
              }
            });
          }
        });
      } else {
        // Telegraphed Boss Beam / Tidal Surge toward target
        const dirX = dx / d;
        const dirZ = dz / d;
        const beamLen = 78;
        this.emitFx('fx:telegraph', { type: 'beam', x: boss.x, z: boss.z, dirX, dirZ, length: beamLen, width: 10, duration: 0.7, color: boss.fx });
        this.emitFx('fx:sfx', { name: 'charge' });
        this.pendingActions.push({
          delay: 0.7,
          fn: () => {
            if (!this.boss) return;
            this.boss.charging = false;
            const { len, hitStruct } = this.computeBeamEnd(this.boss.x, this.boss.z, dirX, dirZ, beamLen);
            this.emitFx('fx:beam', { ownerId: 'boss_main', x: this.boss.x, z: this.boss.z, dirX, dirZ, length: len, color: parseInt(boss.fx.replace('#', ''), 16), duration: 0.85, width: 1.8 });
            this.emitFx('fx:sfx', { name: 'beam' });
            if (hitStruct) this.damageStructure(hitStruct, 70, null);
            this.players.forEach((p) => {
              if (p.downed) return;
              const rx = p.x - this.boss.x;
              const rz = p.z - this.boss.z;
              const proj = rx * dirX + rz * dirZ;
              const perp = Math.abs(rx * (-dirZ) + rz * dirX);
              if (proj >= 0 && proj <= len && perp <= 8.5) {
                this.applyDamageToPlayer(p, boss.enraged ? 48 : 38, null, {});
                if (this.boss.variant === 'ancient') p.inkBlindTimer = 2.5;
              }
            });
          }
        });
      }
    }
  }

  serializeStruct(s) {
    return { id: s.id, kind: s.kind, x: s.x, z: s.z, width: s.width, depth: s.depth, tiers: s.tiers, maxTiers: s.maxTiers, hp: s.hp, maxHp: s.maxHp, destroyed: s.destroyed, glow: s.glow };
  }

  serializePlayer(p) {
    const prog = getLevelProgress(p.exp);
    return {
      id: p.id,
      name: p.name,
      isAI: p.isAI,
      speciesId: p.speciesId,
      team: p.team,
      x: Math.round(p.x * 10) / 10,
      z: Math.round(p.z * 10) / 10,
      rot: Math.round(p.rot * 100) / 100,
      moving: Math.hypot(p.vx, p.vz) > 1.2,
      hp: Math.round(p.hp),
      maxHp: p.maxHp,
      shieldHp: Math.round(p.shieldHp),
      exp: Math.round(p.exp),
      expPct: prog.pct,
      level: p.level,
      stage: p.stage,
      cds: p.cds.map((c) => Math.round(c * 10) / 10),
      atkTimer: p.atkTimer > 0 ? 1 : 0,
      charging: p.charging,
      downed: p.downed,
      eliminated: p.eliminated,
      respawnTimer: Math.round(p.respawnTimer * 10) / 10,
      reviveProgress: Math.round(p.reviveProgress * 100) / 100,
      poisoned: p.poisonTimer > 0,
      slowed: p.slowTimer > 0,
      inkBlind: p.inkBlindTimer > 0,
      fury: p.furyTimer > 0,
      haste: p.hasteTimer > 0,
      antiSnowball: p.antiSnowball
    };
  }

  buildSnapshot() {
    return {
      t: Math.round(this.time * 10) / 10,
      dayTime: Math.round(this.dayTime * 1000) / 1000,
      sandstorm: this.sandstormActive,
      wave: this.wave,
      waveGoal: this.waveGoal,
      waveGot: this.waveGot,
      zoneActive: this.zoneActive,
      zoneRadius: Math.round(this.zoneRadius * 10) / 10,
      zoneCountdown: Math.max(0, Math.ceil(PVP_ZONE_START_SEC - this.time)),
      players: this.players.map((p) => this.serializePlayer(p)),
      enemies: this.enemies.map((e) => ({ id: e.id, x: Math.round(e.x * 10) / 10, z: Math.round(e.z * 10) / 10, hp: e.hp, maxHp: e.maxHp, elite: e.elite, color: e.color })),
      boss: this.boss ? {
        id: this.boss.id,
        bossId: this.boss.bossId,
        speciesId: this.boss.speciesId,
        variant: this.boss.variant,
        name: this.boss.name,
        x: Math.round(this.boss.x * 10) / 10,
        z: Math.round(this.boss.z * 10) / 10,
        rot: Math.round(this.boss.rot * 100) / 100,
        hp: Math.round(this.boss.hp),
        maxHp: this.boss.maxHp,
        scale: this.boss.scale,
        charging: this.boss.charging,
        atkTimer: this.boss.atkTimer > 0 ? 1 : 0,
        enraged: this.boss.enraged
      } : null,
      crystals: this.crystals.map((c) => ({ id: c.id, x: Math.round(c.x * 10) / 10, z: Math.round(c.z * 10) / 10, mega: c.mega, color: c.color })),
      buffs: this.buffs.map((b) => ({ id: b.id, type: b.type, x: Math.round(b.x * 10) / 10, z: Math.round(b.z * 10) / 10, color: b.color })),
      mines: this.mines.map((m) => ({ id: m.id, x: m.x, z: m.z, r: m.r, hp: m.hp, maxHp: m.maxHp, destroyed: m.destroyed })),
      structures: this.structures.map((s) => this.serializeStruct(s)),
      pings: this.pings.map((pg) => ({ id: pg.id, x: pg.x, z: pg.z, color: pg.color, label: pg.label, icon: pg.icon }))
    };
  }
}

module.exports = { GameMatch, PVP_ZONE_START_SEC, REVIVE_TIME_SEC };

  };

  var __req = __makeRequire("./index");
  var speciesMod = __req("./config/species");
  var RoomManager = __req("./roomManager").RoomManager;
  var GameMatch = __req("./gameLoop").GameMatch;

  global.__LOCAL_CONFIG__ = speciesMod.getClientConfig();

  function createEmitter() {
    var map = new Map();
    return {
      on: function(ev, fn) {
        if (!map.has(ev)) map.set(ev, new Set());
        map.get(ev).add(fn);
        return this;
      },
      off: function(ev, fn) {
        if (!map.has(ev)) return this;
        if (fn) map.get(ev).delete(fn);
        else map.delete(ev);
        return this;
      },
      dispatch: function(ev, data) {
        var set = map.get(ev);
        if (!set) return;
        set.forEach(function(fn) {
          try { fn(data); } catch (err) { console.error("[local io error]", ev, err); }
        });
      }
    };
  }

  global.io = function() {
    var clientBus = createEmitter();
    var serverBus = createEmitter();
    var joinedRooms = new Set();

    var clientSocket = {
      id: "local_p1",
      connected: false,
      on: function(ev, fn) { clientBus.on(ev, fn); return clientSocket; },
      off: function(ev, fn) { clientBus.off(ev, fn); return clientSocket; },
      emit: function(ev, data) {
        setTimeout(function() { serverBus.dispatch(ev, data); }, 0);
        return clientSocket;
      },
      disconnect: function() {
        clientSocket.connected = false;
        setTimeout(function() { serverBus.dispatch("disconnect", "client"); }, 0);
        return clientSocket;
      },
      close: function() { return clientSocket.disconnect(); }
    };

    var serverSocket = {
      id: "local_p1",
      disconnected: false,
      join: function(code) { joinedRooms.add(code); },
      leave: function(code) { joinedRooms.delete(code); },
      emit: function(ev, data) {
        setTimeout(function() { clientBus.dispatch(ev, data); }, 0);
      }
    };

    var ioBridge = {
      to: function(code) {
        return {
          emit: function(ev, data) {
            if (joinedRooms.has(code)) {
              setTimeout(function() { clientBus.dispatch(ev, data); }, 0);
            }
          }
        };
      }
    };

    var roomManager = new RoomManager(
      ioBridge,
      function(room) {
        if (room.match) room.match.stop();
        room.match = new GameMatch(ioBridge, room);
        room.match.start();
      },
      function(room) {
        if (room.match) {
          room.match.stop();
          room.match = null;
        }
      }
    );

    serverBus.on("room:create", function(d) { roomManager.createRoom(serverSocket, d); });
    serverBus.on("room:join", function(d) {
      roomManager.joinRoom(serverSocket, d);
    });
    serverBus.on("room:leave", function() { roomManager.leaveRoom(serverSocket); });
    serverBus.on("room:updatePlayer", function(d) { roomManager.updatePlayer(serverSocket, d); });
    serverBus.on("room:updateConfig", function(d) { roomManager.updateConfig(serverSocket, d); });
    serverBus.on("room:updateSlot", function(d) { roomManager.updateSlot(serverSocket, d); });
    serverBus.on("match:start", function() { roomManager.startMatch(serverSocket); });
    serverBus.on("match:returnLobby", function() { roomManager.returnLobby(serverSocket); });
    serverBus.on("player:input", function(d) {
      var room = roomManager.getRoomForSocket(serverSocket);
      if (room && room.match) room.match.handleInput(serverSocket.id, d);
    });
    serverBus.on("player:skill", function(d) {
      var room = roomManager.getRoomForSocket(serverSocket);
      if (room && room.match) room.match.handleSkill(serverSocket.id, d);
    });
    serverBus.on("player:ping", function(d) {
      var room = roomManager.getRoomForSocket(serverSocket);
      if (room && room.match) room.match.handlePing(serverSocket.id, d);
    });
    serverBus.on("disconnect", function() { roomManager.leaveRoom(serverSocket); });

    setTimeout(function() {
      clientSocket.connected = true;
      clientBus.dispatch("connect", clientSocket.id);
    }, 0);

    return clientSocket;
  };
})(window);
