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
