'use strict';

const path = require('node:path');
const { createServer } = require('./transport');
const { getClientConfig } = require('./config/species');
const { RoomManager } = require('./roomManager');

let GameMatch = null;
try {
  ({ GameMatch } = require('./gameLoop'));
} catch (_) {
  GameMatch = null;
}

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const CLIENT_DIR = path.resolve(__dirname, '..', 'client');

function createApp(options = {}) {
  const port = options.port !== undefined ? options.port : PORT;
  const host = options.host || HOST;

  let ioRef = null;
  const roomManager = new RoomManager(
    { to: (room) => ioRef.to(room) },
    (room) => {
      if (!GameMatch) {
        const mod = require('./gameLoop');
        GameMatch = mod.GameMatch;
      }
      if (room.match) room.match.stop();
      room.match = new GameMatch(ioRef, room);
      room.match.start();
    },
    (room) => {
      if (room.match) {
        room.match.stop();
        room.match = null;
      }
    }
  );

  const apiRoutes = {
    '/api/config': () => getClientConfig()
  };

  const { server, io } = createServer({ clientDir: CLIENT_DIR, apiRoutes });
  ioRef = io;

  io.on('connection', (socket) => {
    socket.on('room:create', (data) => roomManager.createRoom(socket, data));
    socket.on('room:join', (data) => roomManager.joinRoom(socket, data));
    socket.on('room:leave', () => roomManager.leaveRoom(socket));
    socket.on('room:updatePlayer', (data) => roomManager.updatePlayer(socket, data));
    socket.on('room:updateConfig', (data) => roomManager.updateConfig(socket, data));
    socket.on('room:updateSlot', (data) => roomManager.updateSlot(socket, data));
    socket.on('match:start', () => roomManager.startMatch(socket));
    socket.on('match:returnLobby', () => roomManager.returnLobby(socket));

    socket.on('player:input', (data) => {
      const room = roomManager.getRoomForSocket(socket);
      if (room && room.match) room.match.handleInput(socket.id, data);
    });
    socket.on('player:skill', (data) => {
      const room = roomManager.getRoomForSocket(socket);
      if (room && room.match) room.match.handleSkill(socket.id, data);
    });
    socket.on('player:ping', (data) => {
      const room = roomManager.getRoomForSocket(socket);
      if (room && room.match) room.match.handlePing(socket.id, data);
    });
    socket.on('disconnect', () => {
      roomManager.leaveRoom(socket);
    });
  });

  function listen() {
    return new Promise((resolve) => {
      server.listen(port, host, () => {
        const addr = server.address();
        const actualPort = typeof addr === 'object' && addr ? addr.port : port;
        if (!options.silent) {
          console.log(`Voxel Beast Online listening at http://localhost:${actualPort}`);
        }
        resolve({ server, io, roomManager, port: actualPort });
      });
    });
  }

  return { server, io, roomManager, listen };
}

if (require.main === module) {
  const app = createApp();
  app.listen().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { createApp };
