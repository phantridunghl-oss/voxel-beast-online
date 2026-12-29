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
