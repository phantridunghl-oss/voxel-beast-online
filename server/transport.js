'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const EventEmitter = require('node:events');

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

// Lightweight browser WebSocket client exposing a Socket.io-compatible window.io() API
const CLIENT_IO_SCRIPT = `(function(global){
  function createSocket(url, opts) {
    opts = opts || {};
    var listeners = new Map();
    var ws = null;
    var closedByUser = false;
    var reconnectTimer = null;
    var reconnectDelay = 800;
    var sendQueue = [];

    var socket = {
      id: null,
      connected: false,
      on: function(ev, fn) {
        if (!listeners.has(ev)) listeners.set(ev, new Set());
        listeners.get(ev).add(fn);
        return socket;
      },
      off: function(ev, fn) {
        if (!listeners.has(ev)) return socket;
        if (fn) listeners.get(ev).delete(fn);
        else listeners.delete(ev);
        return socket;
      },
      emit: function(ev, data) {
        var payload = JSON.stringify({ ev: ev, data: data === undefined ? null : data });
        if (ws && ws.readyState === 1) {
          try { ws.send(payload); } catch (_) {}
        } else if (!closedByUser && ev !== 'player:input') {
          if (sendQueue.length < 64) sendQueue.push(payload);
        }
        return socket;
      },
      disconnect: function() {
        closedByUser = true;
        if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
        if (ws) { try { ws.close(1000, 'client disconnect'); } catch (_) {} }
        socket.connected = false;
        return socket;
      },
      close: function() { return socket.disconnect(); }
    };

    function dispatch(ev, data) {
      var set = listeners.get(ev);
      if (!set) return;
      set.forEach(function(fn) {
        try { fn(data); } catch (err) { console.error('[io listener error]', ev, err); }
      });
    }

    function connect() {
      if (closedByUser) return;
      var wsUrl;
      if (url && /^wss?:\\/\\//.test(url)) {
        wsUrl = url;
      } else {
        var proto = global.location.protocol === 'https:' ? 'wss:' : 'ws:';
        wsUrl = proto + '//' + global.location.host + '/socket.io/?EIO=4&transport=websocket';
      }
      try {
        ws = new WebSocket(wsUrl);
      } catch (err) {
        scheduleReconnect();
        return;
      }

      ws.onopen = function() {
        reconnectDelay = 800;
        while (sendQueue.length > 0 && ws.readyState === 1) {
          ws.send(sendQueue.shift());
        }
      };

      ws.onmessage = function(msg) {
        var parsed;
        try { parsed = JSON.parse(msg.data); } catch (_) { return; }
        if (!parsed || typeof parsed.ev !== 'string') return;
        if (parsed.ev === '__welcome') {
          socket.id = parsed.data && parsed.data.id ? parsed.data.id : null;
          socket.connected = true;
          dispatch('connect', socket.id);
          return;
        }
        dispatch(parsed.ev, parsed.data);
      };

      ws.onclose = function() {
        var wasConnected = socket.connected;
        socket.connected = false;
        if (wasConnected) dispatch('disconnect', 'transport close');
        if (!closedByUser && opts.reconnection !== false) {
          scheduleReconnect();
        }
      };

      ws.onerror = function() {
        // onclose handles reconnect
      };
    }

    function scheduleReconnect() {
      if (closedByUser || reconnectTimer) return;
      reconnectTimer = setTimeout(function() {
        reconnectTimer = null;
        reconnectDelay = Math.min(4000, Math.round(reconnectDelay * 1.4));
        connect();
      }, reconnectDelay);
    }

    connect();
    return socket;
  }

  global.io = createSocket;
})(window);
`;

function encodeWsFrame(opcode, payloadBuf) {
  const payload = Buffer.isBuffer(payloadBuf) ? payloadBuf : Buffer.from(payloadBuf || '');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function createServer(options) {
  const clientDir = path.resolve(options.clientDir);
  const apiRoutes = options.apiRoutes || {};

  const server = http.createServer((req, res) => {
    handleHttpRequest(req, res, clientDir, apiRoutes);
  });

  const io = new EventEmitter();
  const sockets = new Map();
  const rooms = new Map();

  function addToRoom(roomName, socketId) {
    if (!rooms.has(roomName)) rooms.set(roomName, new Set());
    rooms.get(roomName).add(socketId);
  }

  function removeFromRoom(roomName, socketId) {
    const set = rooms.get(roomName);
    if (!set) return;
    set.delete(socketId);
    if (set.size === 0) rooms.delete(roomName);
  }

  io.to = (roomName) => ({
    emit(ev, data) {
      const set = rooms.get(roomName);
      if (!set || set.size === 0) return;
      const frame = encodeWsFrame(0x1, Buffer.from(JSON.stringify({ ev, data: data === undefined ? null : data })));
      for (const sid of set) {
        const s = sockets.get(sid);
        if (s && !s.disconnected) s._sendFrame(frame);
      }
    },
    except(excludeId) {
      return {
        emit(ev, data) {
          const set = rooms.get(roomName);
          if (!set || set.size === 0) return;
          const frame = encodeWsFrame(0x1, Buffer.from(JSON.stringify({ ev, data: data === undefined ? null : data })));
          for (const sid of set) {
            if (sid === excludeId) continue;
            const s = sockets.get(sid);
            if (s && !s.disconnected) s._sendFrame(frame);
          }
        }
      };
    }
  });

  io.sockets = sockets;
  io.rooms = rooms;

  // Periodic WebSocket ping to keep connections healthy and detect stale tabs
  const heartbeat = setInterval(() => {
    const pingFrame = encodeWsFrame(0x9, Buffer.alloc(0));
    for (const s of sockets.values()) {
      if (!s.disconnected) s._sendFrame(pingFrame);
    }
  }, 25000);
  if (typeof heartbeat.unref === 'function') heartbeat.unref();

  server.on('upgrade', (req, rawSocket, head) => {
    const key = req.headers['sec-websocket-key'];
    const upgradeHeader = (req.headers.upgrade || '').toLowerCase();
    if (!key || upgradeHeader !== 'websocket') {
      rawSocket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      rawSocket.destroy();
      return;
    }

    const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
    const headers = [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '\r\n'
    ];
    rawSocket.write(headers.join('\r\n'));
    rawSocket.setNoDelay(true);

    const id = 'p_' + crypto.randomBytes(6).toString('hex');
    const joinedRooms = new Set();
    const socket = new EventEmitter();
    socket.id = id;
    socket.disconnected = false;
    socket.rooms = joinedRooms;

    socket._sendFrame = (frame) => {
      if (socket.disconnected || rawSocket.destroyed || !rawSocket.writable) return;
      try {
        rawSocket.write(frame);
      } catch (_) {
        cleanup('write error');
      }
    };

    socket.emit = (ev, data) => {
      if (socket.disconnected) return;
      const frame = encodeWsFrame(0x1, Buffer.from(JSON.stringify({ ev, data: data === undefined ? null : data })));
      socket._sendFrame(frame);
    };

    socket.join = (roomName) => {
      if (typeof roomName !== 'string' || !roomName) return;
      joinedRooms.add(roomName);
      addToRoom(roomName, id);
    };

    socket.leave = (roomName) => {
      joinedRooms.delete(roomName);
      removeFromRoom(roomName, id);
    };

    socket.to = (roomName) => ({
      emit(ev, data) {
        io.to(roomName).except(id).emit(ev, data);
      }
    });

    socket.disconnect = () => {
      if (socket.disconnected) return;
      socket._sendFrame(encodeWsFrame(0x8, Buffer.alloc(0)));
      cleanup('server disconnect');
      try { rawSocket.end(); } catch (_) {}
    };

    function cleanup(reason) {
      if (socket.disconnected) return;
      socket.disconnected = true;
      for (const r of joinedRooms) {
        removeFromRoom(r, id);
      }
      joinedRooms.clear();
      sockets.delete(id);
      EventEmitter.prototype.emit.call(socket, 'disconnect', reason || 'closed');
    }

    // RFC 6455 frame parser supporting fragmented chunks, coalesced frames, and 7/16/64-bit lengths
    let buffer = head && head.length > 0 ? Buffer.from(head) : Buffer.alloc(0);
    let fragChunks = [];
    let fragOpcode = 0;

    function processBuffer() {
      while (buffer.length >= 2) {
        const b0 = buffer[0];
        const b1 = buffer[1];
        const fin = (b0 & 0x80) !== 0;
        const opcode = b0 & 0x0f;
        const masked = (b1 & 0x80) !== 0;
        let payloadLen = b1 & 0x7f;
        let offset = 2;

        if (payloadLen === 126) {
          if (buffer.length < 4) return;
          payloadLen = buffer.readUInt16BE(2);
          offset = 4;
        } else if (payloadLen === 127) {
          if (buffer.length < 10) return;
          const bigLen = buffer.readBigUInt64BE(2);
          if (bigLen > BigInt(4 * 1024 * 1024)) {
            cleanup('frame too large');
            rawSocket.destroy();
            return;
          }
          payloadLen = Number(bigLen);
          offset = 10;
        } else if (payloadLen > 4 * 1024 * 1024) {
          cleanup('frame too large');
          rawSocket.destroy();
          return;
        }

        const maskLen = masked ? 4 : 0;
        if (buffer.length < offset + maskLen + payloadLen) return;

        let maskKey = null;
        if (masked) {
          maskKey = buffer.subarray(offset, offset + 4);
          offset += 4;
        }

        const payload = Buffer.from(buffer.subarray(offset, offset + payloadLen));
        buffer = buffer.subarray(offset + payloadLen);

        if (masked && maskKey) {
          for (let i = 0; i < payload.length; i++) {
            payload[i] ^= maskKey[i & 3];
          }
        }

        if (opcode === 0x8) {
          // Close frame
          socket._sendFrame(encodeWsFrame(0x8, Buffer.alloc(0)));
          cleanup('client close');
          try { rawSocket.end(); } catch (_) {}
          return;
        } else if (opcode === 0x9) {
          // Ping -> Pong
          socket._sendFrame(encodeWsFrame(0xA, payload));
        } else if (opcode === 0xA) {
          // Pong
        } else if (opcode === 0x1 || opcode === 0x0) {
          if (opcode === 0x1) {
            fragOpcode = 0x1;
            fragChunks = [payload];
          } else {
            fragChunks.push(payload);
          }
          if (fin && fragOpcode === 0x1) {
            const full = fragChunks.length === 1 ? fragChunks[0] : Buffer.concat(fragChunks);
            fragChunks = [];
            fragOpcode = 0;
            handleTextMessage(full.toString('utf8'));
          }
        }
      }
    }

    function handleTextMessage(text) {
      let msg;
      try { msg = JSON.parse(text); } catch (_) { return; }
      if (!msg || typeof msg.ev !== 'string') return;
      if (msg.ev === 'disconnect' || msg.ev === 'error' || msg.ev === '__welcome') return;
      try {
        EventEmitter.prototype.emit.call(socket, msg.ev, msg.data);
      } catch (err) {
        console.error('[socket handler error]', msg.ev, err.message);
      }
    }

    sockets.set(id, socket);

    rawSocket.on('data', (chunk) => {
      buffer = buffer.length === 0 ? chunk : Buffer.concat([buffer, chunk]);
      processBuffer();
    });
    rawSocket.on('end', () => cleanup('end'));
    rawSocket.on('close', () => cleanup('close'));
    rawSocket.on('error', () => cleanup('error'));

    socket.emit('__welcome', { id });
    io.emit('connection', socket);

    if (buffer.length > 0) processBuffer();
  });

  server.on('close', () => {
    clearInterval(heartbeat);
  });

  return { server, io, encodeWsFrame };
}

function handleHttpRequest(req, res, clientDir, apiRoutes) {
  let reqPath = '/';
  try {
    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    reqPath = decodeURIComponent(parsedUrl.pathname);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (reqPath === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, uptime: Math.round(process.uptime()) }));
    return;
  }

  if (reqPath === '/socket.io/socket.io.js') {
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-cache'
    });
    res.end(CLIENT_IO_SCRIPT);
    return;
  }

  if (apiRoutes[reqPath] && req.method === 'GET') {
    try {
      const payload = apiRoutes[reqPath]();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(JSON.stringify(payload));
    } catch (_) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Internal Server Error' }));
    }
    return;
  }

  // Normalize and strictly confine static serving inside clientDir
  if (reqPath.includes('\0') || reqPath.includes('..')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  const relative = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const resolved = path.resolve(clientDir, relative);
  if (resolved !== clientDir && !resolved.startsWith(clientDir + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isVendor = relative.startsWith('vendor/');
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': isVendor ? 'public, max-age=86400' : 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });
    const stream = fs.createReadStream(resolved);
    stream.on('error', () => {
      if (!res.headersSent) res.writeHead(500);
      res.end('Read Error');
    });
    stream.pipe(res);
  });
}

module.exports = { createServer, encodeWsFrame };
