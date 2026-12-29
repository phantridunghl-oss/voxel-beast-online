/* Real-time circular Minimap canvas renderer */
(function (global) {
  function drawMinimap(canvas, state) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cx = W * 0.5;
    const cy = H * 0.5;
    const R = W * 0.47;
    const mapRadius = (state.mapData && state.mapData.radius) || 180;
    const scale = R / mapRadius;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    // Ground tint
    const theme = (state.mapData && state.mapData.theme) || {};
    ctx.fillStyle = theme.ground !== undefined ? '#' + theme.ground.toString(16).padStart(6, '0') : '#294044';
    ctx.fillRect(0, 0, W, H);

    // Water & ice zones
    if (state.mapData) {
      if (state.mapData.islands) {
        ctx.fillStyle = '#1d4d66';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#52403a';
        state.mapData.islands.forEach((isl) => {
          ctx.beginPath();
          ctx.arc(cx + isl.x * scale, cy + isl.z * scale, isl.r * scale, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      (state.mapData.waterZones || []).forEach((w) => {
        ctx.fillStyle = 'rgba(32, 148, 194, 0.78)';
        if (w.shape === 'rect') {
          ctx.fillRect(cx + (w.x - w.w * 0.5) * scale, cy + (w.z - w.d * 0.5) * scale, w.w * scale, w.d * scale);
        } else if (w.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(cx + w.x * scale, cy + w.z * scale, w.r * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      (state.mapData.iceZones || []).forEach((iz) => {
        ctx.fillStyle = 'rgba(143, 230, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(cx + iz.x * scale, cy + iz.z * scale, iz.r * scale, 0, Math.PI * 2);
        ctx.fill();
      });
      (state.mapData.bridges || []).forEach((b) => {
        ctx.save();
        ctx.translate(cx + b.x * scale, cy + b.z * scale);
        if (b.rotY) ctx.rotate(-b.rotY);
        ctx.fillStyle = '#7e827d';
        ctx.fillRect(-b.w * 0.5 * scale, -b.d * 0.5 * scale, b.w * scale, b.d * scale);
        ctx.restore();
      });
    }

    // Intact destructible structures
    (state.structures || []).forEach((s) => {
      if (s.destroyed) return;
      ctx.fillStyle = s.glow ? 'rgba(175, 224, 240, 0.58)' : 'rgba(40, 48, 52, 0.65)';
      const sw = Math.max(2.5, (s.width || 10) * scale);
      const sd = Math.max(2.5, (s.depth || 10) * scale);
      ctx.fillRect(cx + s.x * scale - sw * 0.5, cy + s.z * scale - sd * 0.5, sw, sd);
    });

    // Super Crystal Mines
    (state.mines || []).forEach((m) => {
      if (m.destroyed) return;
      const mx = cx + m.x * scale;
      const my = cy + m.z * scale;
      ctx.fillStyle = '#48e5ff';
      ctx.beginPath();
      ctx.moveTo(mx, my - 4.5);
      ctx.lineTo(mx + 4.5, my);
      ctx.lineTo(mx, my + 4.5);
      ctx.lineTo(mx - 4.5, my);
      ctx.closePath();
      ctx.fill();
    });

    // Buff orbs
    (state.buffs || []).forEach((b) => {
      ctx.fillStyle = b.color || '#ffdf4d';
      ctx.beginPath();
      ctx.arc(cx + b.x * scale, cy + b.z * scale, 2.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Wild monsters
    (state.enemies || []).forEach((e) => {
      ctx.fillStyle = e.elite ? '#ff9f38' : '#b83c3c';
      ctx.beginPath();
      ctx.arc(cx + e.x * scale, cy + e.z * scale, e.elite ? 2.6 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    });

    // PvP Shrinking Ring
    if (state.zoneActive) {
      ctx.strokeStyle = '#ff4030';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2, state.zoneRadius * scale), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active Tactical Pings (animated pulsing rings)
    const now = performance.now() / 1000;
    (state.pings || []).forEach((p) => {
      const px = cx + p.x * scale;
      const py = cy + p.z * scale;
      const pulse = 4 + ((now * 16) % 10);
      ctx.strokeStyle = p.color || '#ffbe2e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = p.color || '#ffbe2e';
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Boss marker
    if (state.boss) {
      const bx = cx + state.boss.x * scale;
      const by = cy + state.boss.z * scale;
      ctx.fillStyle = '#ff2a1f';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Players (4 slots)
    (state.players || []).forEach((p) => {
      const px = cx + p.x * scale;
      const py = cy + p.z * scale;
      const isMe = p.id === state.myId;
      const isAlly = state.myTeam !== undefined && p.team === state.myTeam;
      ctx.fillStyle = p.downed ? '#888' : (isMe ? '#ffbe2e' : (isAlly ? '#46e07a' : '#ff5544'));
      ctx.strokeStyle = '#081214';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, isMe ? 4.8 : 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (isMe && p.rot !== undefined) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.sin(p.rot) * 8, py + Math.cos(p.rot) * 8);
        ctx.stroke();
      }
    });

    ctx.restore();

    // Outer subtle compass ring
    ctx.strokeStyle = 'rgba(130, 220, 232, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R - 1, 0, Math.PI * 2);
    ctx.stroke();
  }

  global.Minimap = { drawMinimap };
})(window);
