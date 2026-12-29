'use strict';

const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const { createApp } = require('../server/index');
const { PVP_ZONE_START_SEC } = require('../server/gameLoop');

function encodeMaskedFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  const mask = crypto.randomBytes(4);
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = 0x80 | len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  const masked = Buffer.alloc(len);
  for (let i = 0; i < len; i++) masked[i] = payload[i] ^ mask[i & 3];
  return Buffer.concat([header, mask, masked]);
}

function connectWsClient(port) {
  return new Promise((resolve, reject) => {
    const key = crypto.randomBytes(16).toString('base64');
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path: '/socket.io/?EIO=4&transport=websocket',
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Key': key,
        'Sec-WebSocket-Version': '13'
      }
    });

    req.on('upgrade', (res, sock, head) => {
      const handlers = new Map();
      const eventLog = [];
      let buf = head && head.length ? Buffer.from(head) : Buffer.alloc(0);
      const client = {
        id: null,
        sock,
        eventLog,
        on(ev, fn) {
          if (!handlers.has(ev)) handlers.set(ev, []);
          handlers.get(ev).push(fn);
        },
        waitFor(ev, pred, timeoutMs = 4000) {
          const hit = eventLog.find((item) => item.ev === ev && (!pred || pred(item.data)));
          if (hit) return Promise.resolve(hit.data);
          return new Promise((resW, rejW) => {
            const timer = setTimeout(() => rejW(new Error(`Timeout waiting for ${ev}`)), timeoutMs);
            const fn = (data) => {
              if (!pred || pred(data)) {
                clearTimeout(timer);
                const list = handlers.get(ev) || [];
                const idx = list.indexOf(fn);
                if (idx >= 0) list.splice(idx, 1);
                resW(data);
              }
            };
            client.on(ev, fn);
          });
        },
        emit(ev, data) {
          sock.write(encodeMaskedFrame(JSON.stringify({ ev, data: data === undefined ? null : data })));
        },
        close() {
          try { sock.destroy(); } catch (_) {}
        }
      };

      function parse() {
        while (buf.length >= 2) {
          const b0 = buf[0];
          const b1 = buf[1];
          const op = b0 & 0x0f;
          let len = b1 & 0x7f;
          let off = 2;
          if (len === 126) {
            if (buf.length < 4) return;
            len = buf.readUInt16BE(2);
            off = 4;
          } else if (len === 127) {
            if (buf.length < 10) return;
            len = Number(buf.readBigUInt64BE(2));
            off = 10;
          }
          if (buf.length < off + len) return;
          const payload = buf.subarray(off, off + len);
          buf = buf.subarray(off + len);
          if (op === 0x1) {
            const msg = JSON.parse(payload.toString('utf8'));
            if (msg.ev === '__welcome') {
              client.id = msg.data.id;
              resolve(client);
              continue;
            }
            eventLog.push(msg);
            (handlers.get(msg.ev) || []).slice().forEach((fn) => fn(msg.data));
          } else if (op === 0x9) {
            const pong = Buffer.alloc(2);
            pong[0] = 0x8A; pong[1] = 0;
            sock.write(pong);
          }
        }
      }

      sock.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        parse();
      });
      sock.on('error', () => {});
      parse();
    });

    req.on('error', reject);
    req.end();
  });
}

function httpGet(port, urlPath) {
  return new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port, path: urlPath }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

async function run() {
  const app = createApp({ port: 0, host: '127.0.0.1', silent: true });
  const { server, roomManager, port } = await app.listen();
  let c1, c2;

  try {
    // 1. Static HTTP & Security checks
    const health = await httpGet(port, '/healthz');
    assert.equal(health.status, 200);
    assert.equal(JSON.parse(health.body).ok, true);

    const cfgRes = await httpGet(port, '/api/config');
    const cfg = JSON.parse(cfgRes.body);
    assert.equal(cfg.SPECIES.length, 11, 'Expected 11 playable species');
    assert.equal(cfg.MAP_LIST.length, 4, 'Expected 4 maps');
    assert.equal(cfg.STAGES.length, 4, 'Expected 4 evolution stages');

    const traversal = await httpGet(port, '/..%2fpackage.json');
    assert.ok(traversal.status === 403 || traversal.status === 404, `Expected traversal blocked, got ${traversal.status}`);
    assert.ok(!traversal.body.includes('/home/antigravity'), 'Must not leak internal paths');

    const ioJs = await httpGet(port, '/socket.io/socket.io.js');
    assert.equal(ioJs.status, 200);
    assert.ok(ioJs.body.includes('global.io'), 'Must expose window.io client wrapper');

    // 2. Connect 2 WebSocket clients & test Room create/join/config/AI toggle
    c1 = await connectWsClient(port);
    c2 = await connectWsClient(port);
    assert.ok(c1.id && c2.id && c1.id !== c2.id);

    c1.emit('room:create', { name: 'Tester1', speciesId: 'godzilla' });
    const joined1 = await c1.waitFor('room:joined');
    assert.match(joined1.code, /^[A-Z0-9]{4}$/);

    c2.emit('room:join', { name: 'Tester2', code: joined1.code, speciesId: 'dragon' });
    const joined2 = await c2.waitFor('room:joined');
    assert.equal(joined2.code, joined1.code);

    const roomSynced = await c1.waitFor('room:state', (s) => s.slots.filter((sl) => !sl.isAI && sl.socketId).length === 2);
    assert.equal(roomSynced.slots.filter((sl) => !sl.isAI && sl.socketId).length, 2);
    assert.equal(roomSynced.slots.filter((sl) => sl.isAI && sl.enabled).length, 2);

    // Host configures AI slot species & toggles AI
    c1.emit('room:updateSlot', { index: 3, speciesId: 'kraken' });
    await c2.waitFor('room:state', (s) => s.slots[3].speciesId === 'kraken');

    // 3. Co-op Boss Raid Match Sync
    c1.emit('room:updateConfig', { mode: 'coop', mapId: 'kaiju_city', bossId: 'burning_godzilla' });
    await c2.waitFor('room:state', (s) => s.config.mode === 'coop' && s.config.mapId === 'kaiju_city');

    c1.emit('match:start');
    const started1 = await c1.waitFor('match:started');
    const started2 = await c2.waitFor('match:started');
    assert.equal(started1.mode, 'coop');
    assert.equal(started2.map.id, 'kaiju_city');
    assert.ok(started1.structures.length >= 15, 'Map should have many destructible structures');

    const room = roomManager.getRoom(joined1.code);
    const match = room.match;
    assert.ok(match);

    // Verify movement synchronization across both clients
    const p1 = match.players.find((p) => p.id === c1.id);
    const p2 = match.players.find((p) => p.id === c2.id);
    const p1StartZ = p1.z;
    c1.emit('player:input', { x: 0, z: -1 });
    await c2.waitFor('match:snapshot', (snap) => {
      const rp1 = snap.players.find((x) => x.id === c1.id);
      return rp1 && rp1.z < p1StartZ - 1.5;
    });
    c1.emit('player:input', { x: 0, z: 0 });

    // Verify Tactical Ping broadcast
    c1.emit('player:ping', { type: 'boss', x: 10, z: -20 });
    const pingRecv = await c2.waitFor('fx:ping');
    assert.equal(pingRecv.type, 'boss');
    assert.equal(pingRecv.label, 'Tập trung Boss!');

    // Verify Shared EXP (100% / 50%) & 4-stage growth (Con non -> Cổ đại)
    p1.exp = 0; p1.level = 1; p1.stage = 1;
    p2.exp = 0; p2.level = 1; p2.stage = 1;
    match.awardSharedExp(p1, 100);
    assert.equal(p1.exp, 100);
    assert.equal(p2.exp, 50, 'Co-op teammate should receive 50% shared EXP');
    assert.equal(p1.stage, 2, 'EXP 100 should reach Lv.3 (Stage 2)');

    // Advance p1 to Apex (Stage 4, Lv.7+) and check 1.2x range/dmg bonus
    match.gainExp(p1, 400);
    assert.equal(p1.stage, 4, 'EXP 500 should reach Stage 4 Apex');
    assert.equal(match.getRangeMultiplier(p1), 1.20);

    // Verify beam cover blocking on Godzilla Atomic Breath
    const struct = match.structures[0];
    const startHp = struct.hp;
    const beamHit = match.computeBeamEnd(struct.x, struct.z + 40, 0, -1, 70);
    assert.ok(beamHit.hitStruct && beamHit.hitStruct.id === struct.id, 'Cover obstacle should block beam');
    assert.ok(beamHit.len < 45, 'Beam length should stop at intact cover');
    match.damageStructure(struct, struct.maxHp + 10, p1);
    assert.equal(struct.destroyed, true);
    assert.equal(p1.stats.structuresBroken, 1);
    assert.ok(startHp > 0);

    // Verify Co-op 3-second Revive mechanic
    p2.downed = true; p2.hp = 0; p2.reviveProgress = 0;
    p1.x = p2.x + 3; p1.z = p2.z;
    for (let i = 0; i < 65; i++) match.updatePlayers(0.05);
    assert.equal(p2.downed, false, 'Teammate standing nearby for 3s should revive downed player');
    assert.ok(p1.stats.revives >= 1, 'Rescuer revive count should increment');

    // Verify Boss spawn & MVP victory summary
    match.spawnBoss();
    assert.ok(match.boss && match.boss.bossId === 'burning_godzilla');
    const endedPromise = c2.waitFor('match:ended');
    match.damageBoss(match.boss.maxHp + 100, p1);
    const ended = await endedPromise;
    assert.equal(ended.victory, true);
    assert.ok(ended.mvpName, 'MVP name must be present');
    assert.equal(ended.stats.length, 4);

    // 4. Return to lobby & verify PvP Anti-Snowball + 30% EXP crystal drop + 90s zone
    c1.emit('match:returnLobby');
    await c2.waitFor('match:lobby');
    c1.emit('room:updateConfig', { mode: 'pvp_ffa', mapId: 'volcanic_archipelago' });
    await c2.waitFor('room:state', (s) => s.config.mode === 'pvp_ffa' && s.config.mapId === 'volcanic_archipelago');
    c1.emit('match:start');
    const pvpStarted = await c2.waitFor('match:started', (d) => d.mode === 'pvp_ffa');
    assert.equal(pvpStarted.mode, 'pvp_ffa');

    const pvpMatch = room.match;
    const pvp1 = pvpMatch.players.find((p) => p.id === c1.id);
    const pvp2 = pvpMatch.players.find((p) => p.id === c2.id);

    // Force stage gap to verify Anti-Snowball (+15% speed) & x2 Bounty EXP + 30% drop
    pvp1.x = 0; pvp1.z = 0;
    pvp2.x = 12; pvp2.z = 0;
    pvpMatch.players.forEach((p) => { if (p.id !== pvp1.id && p.id !== pvp2.id) { p.x = 150; p.z = 150; } });
    pvpMatch.gainExp(pvp1, 300); // Higher stage (Lv.5 Stage 3)
    assert.equal(pvp1.stage, 3);
    assert.equal(pvp2.stage, 1);
    pvpMatch.updatePlayers(0.05);
    assert.equal(pvp2.antiSnowball, true, 'Lower-stage player near higher-stage rival must get +15% anti-snowball speed');

    const prevCrystalCount = pvpMatch.crystals.length;
    const pvp2ExpBefore = pvp2.exp;
    pvpMatch.handlePlayerDown(pvp1, pvp2); // pvp2 knocks out higher-stage pvp1
    assert.ok(pvpMatch.crystals.length > prevCrystalCount, 'PvP knockout must drop Mega EXP crystal (~30%)');
    assert.ok(pvp2.exp - pvp2ExpBefore >= 80, 'Knocking out higher-stage rival must award x2 Bounty EXP (80)');

    // Verify 90s shrinking zone activation
    pvpMatch.time = PVP_ZONE_START_SEC + 1;
    pvpMatch.tick(0.05);
    assert.equal(pvpMatch.zoneActive, true, 'Zone must activate after 90s');
    assert.ok(pvpMatch.zoneRadius < pvpMatch.map.radius, 'Zone radius must shrink');

    console.log('ALL MULTIPLAYER INTEGRATION TESTS PASSED ✓');
  } finally {
    if (c1) c1.close();
    if (c2) c2.close();
    await new Promise((r) => server.close(r));
  }
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
