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
