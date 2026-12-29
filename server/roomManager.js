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
