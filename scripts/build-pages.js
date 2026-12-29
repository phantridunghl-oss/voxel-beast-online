'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const CLIENT_DIR = path.join(ROOT, 'client');
const SERVER_DIR = path.join(ROOT, 'server');
const OUT_DIR = path.join(ROOT, 'docs');

const SERVER_MODULES = [
  ['./config/species', path.join(SERVER_DIR, 'config', 'species.js')],
  ['./config/maps', path.join(SERVER_DIR, 'config', 'maps.js')],
  ['./ai', path.join(SERVER_DIR, 'ai.js')],
  ['./roomManager', path.join(SERVER_DIR, 'roomManager.js')],
  ['./gameLoop', path.join(SERVER_DIR, 'gameLoop.js')]
];

function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function buildLocalServerBundle() {
  const parts = [];
  parts.push('/* Auto-generated standalone in-browser server bundle for GitHub Pages */');
  parts.push('(function(global){');
  parts.push('  var __factories = Object.create(null);');
  parts.push('  var __cache = Object.create(null);');
  parts.push('  function __resolve(fromId, reqId) {');
  parts.push('    if (__factories[reqId]) return reqId;');
  parts.push('    if (reqId.indexOf("./") === 0) {');
  parts.push('      var base = fromId.lastIndexOf("/") >= 0 ? fromId.slice(0, fromId.lastIndexOf("/")) : ".";');
  parts.push('      var joined = (base === "." ? "./" : base + "/") + reqId.slice(2);');
  parts.push('      if (__factories[joined]) return joined;');
  parts.push('    }');
  parts.push('    return reqId;');
  parts.push('  }');
  parts.push('  function __makeRequire(fromId) {');
  parts.push('    return function(reqId) {');
  parts.push('      var key = __resolve(fromId, reqId);');
  parts.push('      if (__cache[key]) return __cache[key].exports;');
  parts.push('      var factory = __factories[key];');
  parts.push('      if (!factory) throw new Error("Module not found: " + reqId + " (from " + fromId + ")");');
  parts.push('      var mod = { exports: {} };');
  parts.push('      __cache[key] = mod;');
  parts.push('      factory(mod, mod.exports, __makeRequire(key));');
  parts.push('      return mod.exports;');
  parts.push('    };');
  parts.push('  }');

  for (const [id, filePath] of SERVER_MODULES) {
    const code = fs.readFileSync(filePath, 'utf8');
    parts.push(`  __factories[${JSON.stringify(id)}] = function(module, exports, require) {`);
    parts.push(code);
    parts.push('  };');
  }

  parts.push(`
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
`);

  return parts.join('\n');
}

function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  copyDirSync(CLIENT_DIR, OUT_DIR);
  fs.writeFileSync(path.join(OUT_DIR, '.nojekyll'), '');

  const localBundle = buildLocalServerBundle();
  fs.writeFileSync(path.join(OUT_DIR, 'js', 'localServer.js'), localBundle, 'utf8');

  const indexHtmlPath = path.join(OUT_DIR, 'index.html');
  let html = fs.readFileSync(indexHtmlPath, 'utf8');
  html = html.replace(
    '<script src="/socket.io/socket.io.js"></script>',
    '<script src="js/localServer.js"></script>'
  );
  fs.writeFileSync(indexHtmlPath, html, 'utf8');

  console.log('Built GitHub Pages static bundle in docs/ ✓');
}

main();
