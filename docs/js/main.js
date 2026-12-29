/* Voxel Beast Online 4P — Main 3D Client & Lobby Controller */
(function () {
  const socket = window.io();

  let gameConfig = null;
  let roomState = null;
  let mySocketId = null;
  let selectedSpeciesId = 'godzilla';
  let previewStage = 1;
  let roleFilter = 'all';

  let inMatch = false;
  let latestSnapshot = null;
  let currentMapData = null;

  // === Three.js Setup ===
  const viewport = document.getElementById('viewport');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x16282e);
  scene.fog = new THREE.Fog(0x16282e, 140, 420);

  const camera = new THREE.PerspectiveCamera(44, 1, 1, 900);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  viewport.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334c54, 0.9);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight(0xffffff, 0.72);
  sunLight.position.set(40, 90, 60);
  scene.add(sunLight);

  const particles = new window.VoxelBuilder.ParticlePool(scene, 950);
  const effects = new window.VoxelBuilder.EffectManager(scene, particles);
  const mapRenderer = new window.MapRenderer(scene, { hemi: hemiLight, sun: sunLight });

  // Lobby 3D Showcase Group
  const previewGroup = new THREE.Group();
  scene.add(previewGroup);
  const previewPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(18, 22, 3, 24),
    new THREE.MeshLambertMaterial({ color: 0x26484e })
  );
  previewPedestal.position.y = -1.6;
  previewGroup.add(previewPedestal);
  let previewRig = null;

  // Active Match 3D Entity Maps
  const matchGroup = new THREE.Group();
  scene.add(matchGroup);
  const playerRigs = new Map();
  const enemyMeshes = new Map();
  const crystalMeshes = new Map();
  const buffMeshes = new Map();
  const mineMeshes = new Map();
  let bossRig = null;

  const sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const sharedCrystalGeo = new THREE.OctahedronGeometry(2.6, 0);
  const sharedBuffGeo = new THREE.OctahedronGeometry(2.8, 1);
  const sharedMineGeo = new THREE.DodecahedronGeometry(6.5, 0);

  // Camera state
  let camYaw = 0.0;
  let camPitch = 0.56;
  let camDist = 92;
  const camLook = new THREE.Vector3(0, 6, 0);
  let shakeAmp = 0;

  // Controls
  const keys = {};
  let clickTarget = null;
  let joyVec = { x: 0, z: 0 };
  let lastInputEmit = 0;
  let toastTimer = 0;
  let pingMenuOpen = false;
  const floatingLabels = [];

  function resize() {
    const w = viewport.clientWidth || window.innerWidth;
    const h = viewport.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resize);
  resize();

  function showToast(text, color) {
    const el = document.getElementById('toast');
    el.textContent = text;
    el.style.borderColor = color || '#ffbe2e';
    el.style.color = color || '#ffbe2e';
    el.classList.add('show');
    toastTimer = 2.6;
  }

  function spawnFloatingLabel(x, z, text, color) {
    const dom = document.createElement('div');
    dom.className = 'dmg-pop';
    dom.textContent = text;
    dom.style.color = color || '#fff';
    document.getElementById('damageLabels').appendChild(dom);
    floatingLabels.push({
      dom,
      x: x + (Math.random() - 0.5) * 9,
      y: 12 + Math.random() * 5,
      z: z + (Math.random() - 0.5) * 5,
      life: 1.05,
      maxLife: 1.05
    });
    if (floatingLabels.length > 26) {
      const old = floatingLabels.shift();
      old.dom.remove();
    }
  }

  function updatePreviewModel() {
    if (!gameConfig) return;
    if (previewRig) {
      previewGroup.remove(previewRig.root);
      previewRig = null;
    }
    const sp = gameConfig.SPECIES.find((s) => s.id === selectedSpeciesId) || gameConfig.SPECIES[0];
    previewRig = window.BeastModels.createBeastRig(sp.id, {
      stage: previewStage,
      fxColor: sp.fx,
      ringColor: 0xffbe2e,
      baseScale: 0.92
    });
    previewGroup.add(previewRig.root);
    document.getElementById('selectedBeastInfo').textContent = `${sp.name} (${gameConfig.ROLES[sp.role].name})`;
    const stInfo = gameConfig.STAGES[previewStage - 1];
    document.getElementById('previewStageLabel').textContent = `${stInfo.name} (${stInfo.scale.toFixed(2)}x)`;
  }

  function renderSpeciesGrid() {
    if (!gameConfig) return;
    const grid = document.getElementById('speciesGrid');
    grid.innerHTML = '';
    const filtered = gameConfig.SPECIES.filter((s) => roleFilter === 'all' || s.role === roleFilter);
    filtered.forEach((sp) => {
      const role = gameConfig.ROLES[sp.role];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'sp-card' + (sp.id === selectedSpeciesId ? ' sel' : '');
      card.innerHTML = `
        <div class="sp-head">
          <span class="sp-swatch" style="background:${sp.color}"></span>
          <span>${sp.name}</span>
        </div>
        <div class="sp-role" style="color:${role.color}">${role.name}</div>
        <div class="sp-stats">HP ${sp.hp} • Tốc ${sp.spd}${sp.aquatic ? ' • Thủy' : ''}${sp.fly ? ' • Bay' : ''}</div>
      `;
      card.addEventListener('click', () => {
        selectedSpeciesId = sp.id;
        renderSpeciesGrid();
        updatePreviewModel();
        if (roomState) socket.emit('room:updatePlayer', { speciesId: sp.id });
      });
      grid.appendChild(card);
    });
  }

  function renderLobbyState() {
    if (!roomState || !gameConfig) return;
    const isHost = roomState.hostId === mySocketId;
    document.getElementById('roomCodeBadge').textContent = `PHÒNG: #${roomState.code}`;
    document.getElementById('hostBadge').textContent = isHost ? 'Bạn là Chủ phòng' : 'Đang chờ chủ phòng';

    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.classList.toggle('sel', btn.dataset.mode === roomState.config.mode);
      btn.disabled = !isHost;
    });
    const modeCfg = gameConfig.GAME_MODES.find((m) => m.id === roomState.config.mode);
    document.getElementById('modeDesc').textContent = modeCfg ? modeCfg.desc : '';
    document.getElementById('bossRow').classList.toggle('hidden', roomState.config.mode !== 'coop');

    const mapSelect = document.getElementById('mapSelect');
    mapSelect.value = roomState.config.mapId;
    mapSelect.disabled = !isHost;

    const bossSelect = document.getElementById('bossSelect');
    bossSelect.value = roomState.config.bossId || 'auto';
    bossSelect.disabled = !isHost;

    document.getElementById('startBtn').disabled = !isHost;
    document.getElementById('startBtn').textContent = isHost ? 'Bắt đầu trận đấu!' : 'Chờ chủ phòng bắt đầu...';

    const list = document.getElementById('slotList');
    list.innerHTML = '';
    roomState.slots.forEach((sl) => {
      const sp = gameConfig.SPECIES.find((s) => s.id === sl.speciesId) || gameConfig.SPECIES[0];
      const isMe = sl.socketId && sl.socketId === mySocketId;
      const row = document.createElement('div');
      row.className = `slot-row team-${sl.team % 2}${isMe ? ' you' : ''}`;

      const meta = document.createElement('div');
      meta.className = 'slot-meta';
      const roleTag = sl.socketId ? (sl.socketId === roomState.hostId ? '★ ' : '👤 ') : (sl.enabled ? '🤖 ' : '○ ');
      const teamLabel = roomState.config.mode === 'pvp_2v2' ? (sl.team === 0 ? ' • Đội Xanh' : ' • Đội Đỏ') : '';
      meta.innerHTML = `<span class="slot-name">${roleTag}${sl.name}${isMe ? ' (Bạn)' : ''}</span><span class="slot-sub">${sl.enabled ? sp.name : 'Đang tắt'}${teamLabel}</span>`;
      row.appendChild(meta);

      if (isHost && !sl.socketId) {
        const actions = document.createElement('div');
        actions.className = 'slot-actions';
        const sel = document.createElement('select');
        sel.setAttribute('aria-label', `Chọn thú AI ô ${sl.index + 1}`);
        gameConfig.SPECIES.forEach((optSp) => {
          const opt = document.createElement('option');
          opt.value = optSp.id;
          opt.textContent = optSp.name;
          if (optSp.id === sl.speciesId) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener('change', () => {
          socket.emit('room:updateSlot', { index: sl.index, speciesId: sel.value });
        });

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'sec small';
        toggle.textContent = sl.enabled ? 'Tắt AI' : 'Bật AI';
        toggle.addEventListener('click', () => {
          socket.emit('room:updateSlot', { index: sl.index, enabled: !sl.enabled });
        });

        actions.appendChild(sel);
        actions.appendChild(toggle);
        row.appendChild(actions);
      }
      list.appendChild(row);
    });
  }

  function clearMatchWorld() {
    playerRigs.forEach((r) => matchGroup.remove(r.root));
    playerRigs.clear();
    enemyMeshes.forEach((m) => matchGroup.remove(m));
    enemyMeshes.clear();
    crystalMeshes.forEach((m) => matchGroup.remove(m));
    crystalMeshes.clear();
    buffMeshes.forEach((m) => matchGroup.remove(m));
    buffMeshes.clear();
    mineMeshes.forEach((m) => matchGroup.remove(m));
    mineMeshes.clear();
    if (bossRig) { matchGroup.remove(bossRig.root); bossRig = null; }
    particles.clear();
    effects.clear();
    mapRenderer.clear();
    floatingLabels.forEach((l) => l.dom.remove());
    floatingLabels.length = 0;
    document.getElementById('inkOverlay').classList.remove('active');
    document.getElementById('reviveBanner').classList.add('hidden');
  }

  function renderSkillBar(me) {
    if (!me || !gameConfig) return;
    const sp = gameConfig.SPECIES.find((s) => s.id === me.speciesId);
    if (!sp) return;
    const bar = document.getElementById('skillBar');
    if (bar.children.length === 0 || bar.dataset.species !== sp.id) {
      bar.dataset.species = sp.id;
      bar.innerHTML = '';
      sp.skills.forEach((sk, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sk-btn';
        btn.id = 'skBtn_' + i;
        btn.innerHTML = `<span class="sk-title">${sk.name}</span><span class="sk-sub">Phím ${i + 1}</span>`;
        btn.addEventListener('click', () => triggerSkill(i));
        bar.appendChild(btn);
      });
      const pingBtn = document.createElement('button');
      pingBtn.type = 'button';
      pingBtn.className = 'sk-btn sec';
      pingBtn.id = 'pingToggleBtn';
      pingBtn.innerHTML = '<span class="sk-title">Ping (G)</span><span class="sk-sub">Tín hiệu nhanh</span>';
      pingBtn.addEventListener('click', togglePingMenu);
      bar.appendChild(pingBtn);
    }

    sp.skills.forEach((sk, i) => {
      const btn = document.getElementById('skBtn_' + i);
      if (!btn) return;
      const unlocked = me.stage >= sk.unlockStage;
      const cd = me.cds[i] || 0;
      btn.disabled = !unlocked || me.downed || cd > 0;
      btn.classList.toggle('locked', !unlocked);
      btn.classList.toggle('ready', unlocked && cd <= 0 && !me.downed);
      const sub = btn.querySelector('.sk-sub');
      if (sub) {
        if (!unlocked) sub.textContent = `Mở: ${gameConfig.STAGES[sk.unlockStage - 1].name}`;
        else if (cd > 0) sub.textContent = `Hồi: ${cd.toFixed(1)}s`;
        else sub.textContent = `Phím ${i + 1}`;
      }
    });
  }

  function triggerSkill(idx) {
    if (!inMatch) return;
    window.SFX.init();
    const me = latestSnapshot && latestSnapshot.players.find((p) => p.id === mySocketId);
    let dirX, dirZ;
    if (me) {
      dirX = Math.sin(me.rot);
      dirZ = Math.cos(me.rot);
    }
    socket.emit('player:skill', { index: idx, dirX, dirZ });
  }

  function togglePingMenu() {
    pingMenuOpen = !pingMenuOpen;
    document.getElementById('pingMenu').classList.toggle('hidden', !pingMenuOpen);
  }

  function sendPing(type) {
    const me = latestSnapshot && latestSnapshot.players.find((p) => p.id === mySocketId);
    socket.emit('player:ping', { type, x: me ? me.x : 0, z: me ? me.z : 0 });
    pingMenuOpen = false;
    document.getElementById('pingMenu').classList.add('hidden');
  }

  function updateHudFromSnapshot(snap) {
    if (!snap || !gameConfig) return;
    const me = snap.players.find((p) => p.id === mySocketId);
    const partyEl = document.getElementById('partyHud');
    partyEl.innerHTML = snap.players.map((p) => {
      const sp = gameConfig.SPECIES.find((s) => s.id === p.speciesId) || { name: p.speciesId };
      const st = gameConfig.STAGES[p.stage - 1] || { name: 'Con non' };
      const isMe = p.id === mySocketId;
      const isEnemy = me && p.team !== me.team;
      const hpPct = Math.max(0, Math.min(100, (p.hp / Math.max(1, p.maxHp)) * 100));
      const shPct = Math.max(0, Math.min(100, (p.shieldHp / Math.max(1, p.maxHp)) * 100));
      const badges = [];
      if (p.antiSnowball) badges.push('<span class="badge anti">+15% Tốc</span>');
      if (p.poisoned) badges.push('<span class="badge poison">Độc</span>');
      if (p.fury) badges.push('<span class="badge fury">Cuồng nộ</span>');
      if (p.haste) badges.push('<span class="badge haste">Tăng tốc</span>');
      const statusTxt = p.eliminated ? 'Bị loại' : (p.downed ? (snap.zoneActive ? 'Gục' : `Gục ${Math.round(p.reviveProgress * 100)}%`) : `Lv.${p.level} ${st.name}`);
      return `
        <div class="p-card${isMe ? ' me' : ''}${p.downed ? ' downed' : ''}">
          <div class="p-top">
            <span class="p-name">${p.name} • ${sp.name}</span>
            <span class="p-stage">${statusTxt}</span>
          </div>
          <div class="bar-bg">
            <div class="bar-fill bar-hp${isEnemy ? ' enemy' : ''}" style="width:${hpPct}%"></div>
            ${shPct > 0 ? `<div class="bar-shield" style="width:${shPct}%"></div>` : ''}
          </div>
          <div class="bar-bg"><div class="bar-fill bar-exp" style="width:${p.expPct}%"></div></div>
          ${badges.length ? `<div class="p-badges">${badges.join('')}</div>` : ''}
        </div>
      `;
    }).join('');

    // Objective panel
    const objTitle = document.getElementById('objTitle');
    const objSub = document.getElementById('objSub');
    const bossWrap = document.getElementById('bossBarWrap');
    if (roomState && roomState.config.mode === 'coop') {
      if (snap.boss) {
        bossWrap.classList.remove('hidden');
        objTitle.textContent = `BOSS: ${snap.boss.name}${snap.boss.enraged ? ' (CUỒNG NỘ)' : ''}`;
        objSub.textContent = `${snap.boss.hp} / ${snap.boss.maxHp} HP`;
        document.getElementById('bossHp').style.width = Math.max(0, (snap.boss.hp / snap.boss.maxHp) * 100) + '%';
      } else {
        bossWrap.classList.add('hidden');
        objTitle.textContent = `Đợt ${snap.wave}/2: ${snap.wave === 1 ? 'Săn quái & Tinh thể' : 'Quái Tinh Anh'}`;
        objSub.textContent = `Tiến độ: ${snap.waveGot} / ${snap.waveGoal}`;
      }
    } else {
      bossWrap.classList.add('hidden');
      objTitle.textContent = roomState && roomState.config.mode === 'pvp_2v2' ? 'PvP 2v2 Tranh bá' : 'PvP FFA Tranh bá';
      objSub.textContent = snap.zoneActive
        ? `VÒNG BO: ${Math.round(snap.zoneRadius)}m (Vào tâm!)`
        : `Vòng bo thu sau: ${snap.zoneCountdown}s`;
    }

    // Ink Blind overlay (Kraken) & Revive banner
    document.getElementById('inkOverlay').classList.toggle('active', Boolean(me && me.inkBlind));
    const nearDowned = me && !me.downed && roomState && roomState.config.mode === 'coop' && snap.players.some((a) => a.team === me.team && a.downed && Math.hypot(a.x - me.x, a.z - me.z) <= 22);
    document.getElementById('reviveBanner').classList.toggle('hidden', !nearDowned);

    renderSkillBar(me);
  }

  function syncMatchEntities(snap, dt) {
    if (!snap || !gameConfig) return;
    mapRenderer.syncStructures(snap.structures);
    mapRenderer.updateZone(snap.zoneActive, snap.zoneRadius);

    // Sync Players
    const seenPlayers = new Set();
    snap.players.forEach((p) => {
      seenPlayers.add(p.id);
      let rig = playerRigs.get(p.id);
      if (!rig) {
        const sp = gameConfig.SPECIES.find((s) => s.id === p.speciesId) || gameConfig.SPECIES[0];
        const isMe = p.id === mySocketId;
        const meObj = snap.players.find((x) => x.id === mySocketId);
        const ringCol = isMe ? 0xffbe2e : (meObj && p.team === meObj.team ? 0x46e07a : 0xff5544);
        rig = window.BeastModels.createBeastRig(sp.id, {
          stage: p.stage,
          fxColor: sp.fx,
          ringColor: ringCol,
          baseScale: 0.72
        });
        rig.tx = p.x; rig.tz = p.z; rig.trot = p.rot;
        rig.root.position.set(p.x, 0, p.z);
        rig.root.rotation.y = p.rot;
        matchGroup.add(rig.root);
        playerRigs.set(p.id, rig);
      }
      if (rig.stage !== p.stage) {
        window.BeastModels.applyStageVisual(rig, p.stage);
      }
      rig.root.visible = !p.eliminated;
      rig.tx = p.x; rig.tz = p.z; rig.trot = p.rot;
      rig.nightFactor = mapRenderer.nightFactor;

      const lerpF = Math.min(1, dt * 13);
      rig.root.position.x += (rig.tx - rig.root.position.x) * lerpF;
      rig.root.position.z += (rig.tz - rig.root.position.z) * lerpF;
      const dRot = Math.atan2(Math.sin(rig.trot - rig.root.rotation.y), Math.cos(rig.trot - rig.root.rotation.y));
      rig.root.rotation.y += dRot * lerpF;

      window.BeastAnimator.animateBeast(rig, p, snap.t, dt);
    });
    for (const [id, rig] of playerRigs) {
      if (!seenPlayers.has(id)) {
        matchGroup.remove(rig.root);
        playerRigs.delete(id);
      }
    }

    // Sync Boss
    if (snap.boss) {
      if (!bossRig || bossRig.bossId !== snap.boss.bossId) {
        if (bossRig) matchGroup.remove(bossRig.root);
        bossRig = window.BeastModels.createBeastRig(snap.boss.speciesId, {
          variant: snap.boss.variant,
          stage: 4,
          fxColor: snap.boss.variant === 'burning' ? 0xff5a1f : 0x48ffe2,
          ringColor: 0xff3b28,
          baseScale: 1.45
        });
        bossRig.bossId = snap.boss.bossId;
        bossRig.root.position.set(snap.boss.x, 0, snap.boss.z);
        matchGroup.add(bossRig.root);
      }
      bossRig.root.position.x += (snap.boss.x - bossRig.root.position.x) * Math.min(1, dt * 10);
      bossRig.root.position.z += (snap.boss.z - bossRig.root.position.z) * Math.min(1, dt * 10);
      bossRig.root.rotation.y = snap.boss.rot;
      bossRig.nightFactor = mapRenderer.nightFactor;
      window.BeastAnimator.animateBeast(bossRig, { moving: true, charging: snap.boss.charging, atkTimer: snap.boss.atkTimer }, snap.t, dt);
    } else if (bossRig) {
      matchGroup.remove(bossRig.root);
      bossRig = null;
    }

    // Sync Wild Enemies
    const seenEn = new Set();
    snap.enemies.forEach((e) => {
      seenEn.add(e.id);
      let m = enemyMeshes.get(e.id);
      if (!m) {
        const sz = e.elite ? 7.2 : 4.8;
        m = new THREE.Mesh(sharedBoxGeo, new THREE.MeshLambertMaterial({ color: e.color }));
        m.scale.set(sz, sz, sz);
        m.position.set(e.x, sz * 0.5, e.z);
        matchGroup.add(m);
        enemyMeshes.set(e.id, m);
      }
      m.position.x += (e.x - m.position.x) * Math.min(1, dt * 12);
      m.position.z += (e.z - m.position.z) * Math.min(1, dt * 12);
      m.rotation.y += dt * 1.4;
    });
    for (const [id, m] of enemyMeshes) {
      if (!seenEn.has(id)) { matchGroup.remove(m); m.material.dispose(); enemyMeshes.delete(id); }
    }

    // Sync Crystals
    const seenCr = new Set();
    snap.crystals.forEach((c) => {
      seenCr.add(c.id);
      let m = crystalMeshes.get(c.id);
      if (!m) {
        m = new THREE.Mesh(sharedCrystalGeo, new THREE.MeshBasicMaterial({ color: c.color }));
        m.scale.setScalar(c.mega ? 1.65 : 1.0);
        m.position.set(c.x, 3.2, c.z);
        matchGroup.add(m);
        crystalMeshes.set(c.id, m);
      }
      m.position.y = 3.2 + Math.sin(snap.t * 3.4 + c.x) * 0.8;
      m.rotation.y += dt * 2.6;
    });
    for (const [id, m] of crystalMeshes) {
      if (!seenCr.has(id)) { matchGroup.remove(m); m.material.dispose(); crystalMeshes.delete(id); }
    }

    // Sync Buff Orbs
    const seenBf = new Set();
    snap.buffs.forEach((b) => {
      seenBf.add(b.id);
      let m = buffMeshes.get(b.id);
      if (!m) {
        const hex = parseInt(b.color.replace('#', ''), 16);
        m = new THREE.Mesh(sharedBuffGeo, new THREE.MeshBasicMaterial({ color: hex }));
        m.position.set(b.x, 4.0, b.z);
        matchGroup.add(m);
        buffMeshes.set(b.id, m);
      }
      m.position.y = 4.0 + Math.cos(snap.t * 4.0 + b.z) * 1.1;
      m.rotation.y -= dt * 2.2;
      m.rotation.x += dt * 1.4;
    });
    for (const [id, m] of buffMeshes) {
      if (!seenBf.has(id)) { matchGroup.remove(m); m.material.dispose(); buffMeshes.delete(id); }
    }

    // Sync Super Crystal Mines
    const seenMn = new Set();
    snap.mines.forEach((mn) => {
      seenMn.add(mn.id);
      let m = mineMeshes.get(mn.id);
      if (!m) {
        m = new THREE.Mesh(sharedMineGeo, new THREE.MeshBasicMaterial({ color: 0x48e5ff }));
        m.position.set(mn.x, 5.2, mn.z);
        matchGroup.add(m);
        mineMeshes.set(mn.id, m);
      }
      m.visible = !mn.destroyed;
      m.rotation.y += dt * 0.8;
    });
  }

  // === Socket Events ===
  socket.on('connect', () => {
    mySocketId = socket.id;
    const name = document.getElementById('playerName').value.trim() || 'Chiến binh';
    if (!roomState) {
      socket.emit('room:create', { name, speciesId: selectedSpeciesId });
    }
  });

  socket.on('room:joined', (state) => {
    roomState = state;
    document.getElementById('lobbyError').classList.add('hidden');
    renderLobbyState();
  });

  socket.on('room:state', (state) => {
    roomState = state;
    renderLobbyState();
  });

  socket.on('room:error', (err) => {
    const msg = (err && err.message) || 'Đã xảy ra lỗi.';
    if (inMatch) {
      showToast(msg, '#ff6b5a');
    } else {
      const box = document.getElementById('lobbyError');
      box.textContent = msg;
      box.classList.remove('hidden');
    }
  });

  socket.on('match:started', (payload) => {
    inMatch = true;
    currentMapData = payload.map;
    latestSnapshot = null;
    clearMatchWorld();
    previewGroup.visible = false;
    mapRenderer.load(payload.map);
    document.getElementById('lobby').classList.add('hidden');
    document.getElementById('endModal').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    const bar = document.getElementById('skillBar');
    bar.innerHTML = '';
    bar.dataset.species = '';
    camDist = 96;
    const myStart = payload.players.find((p) => p.id === mySocketId);
    if (myStart) camLook.set(myStart.x, 6, myStart.z);
    window.SFX.init();
    showToast('Trận đấu bắt đầu!', '#ffbe2e');
  });

  socket.on('match:snapshot', (snap) => {
    latestSnapshot = snap;
    updateHudFromSnapshot(snap);
  });

  socket.on('match:lobby', (state) => {
    inMatch = false;
    roomState = state;
    latestSnapshot = null;
    clearMatchWorld();
    previewGroup.visible = true;
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('endModal').classList.add('hidden');
    document.getElementById('lobby').classList.remove('hidden');
    renderLobbyState();
  });

  socket.on('match:ended', (data) => {
    window.SFX.play(data.victory ? 'victory' : 'collapse');
    document.getElementById('endTitle').textContent = data.victory ? 'CHIẾN THẮNG!' : 'THẤT BẠI!';
    document.getElementById('endSub').textContent = data.subtitle || '';
    document.getElementById('mvpBanner').textContent = data.mvpName ? `🏆 MVP: ${data.mvpName}` : '';
    const tbody = document.getElementById('statsBody');
    tbody.innerHTML = (data.stats || []).map((row) => `
      <tr class="${row.id === data.mvpId ? 'mvp-row' : ''}">
        <td>${row.id === data.mvpId ? '★ ' : ''}${row.name}</td>
        <td>${row.speciesName} (${row.stageName} Lv.${row.level})</td>
        <td>${row.damageDealt}</td>
        <td>${row.structuresBroken}</td>
        <td>${row.kills}</td>
        <td>${row.revives}</td>
      </tr>
    `).join('');
    document.getElementById('endModal').classList.remove('hidden');
  });

  // VFX Events
  socket.on('fx:telegraph', (d) => effects.spawnTelegraph(d));
  socket.on('fx:ring', (d) => effects.spawnRing(d.x, d.z, d.color, d.radius));
  socket.on('fx:burst', (d) => particles.burst(d.x, 4, d.z, d.color, d.count || 14, 24, 1.1));
  socket.on('fx:debris', (d) => {
    particles.debris(d.x, d.y || 8, d.z, d.colors || [0x777777], d.count || 18, 28);
    shakeAmp = Math.max(shakeAmp, 1.6);
  });
  socket.on('fx:beam', (d) => {
    let from = new THREE.Vector3(d.x, 12, d.z);
    if (d.ownerId === 'boss_main' && bossRig) {
      from = window.BeastModels.getMouthWorldPosition(bossRig);
    } else if (playerRigs.has(d.ownerId)) {
      from = window.BeastModels.getMouthWorldPosition(playerRigs.get(d.ownerId));
    }
    effects.spawnBeam(from, d.dirX, d.dirZ, d.length, d.color, d.duration, d.width);
    shakeAmp = Math.max(shakeAmp, 1.8);
  });
  socket.on('fx:evolve', (d) => {
    particles.burst(d.x, 6, d.z, parseInt(d.color.replace('#', ''), 16), 30, 32, 1.4);
    effects.spawnRing(d.x, d.z, 0xffd23f, 28);
    window.SFX.play('evolve');
    showToast(`${d.name} tiến hóa → ${d.stageName.toUpperCase()}!`, '#ffdf4d');
  });
  socket.on('fx:ping', (d) => {
    effects.spawnPing(d.x, d.z, parseInt(d.color.replace('#', ''), 16), d.ttl);
    window.SFX.play('ping');
    showToast(`${d.ownerName}: ${d.label}`, d.color);
  });
  socket.on('fx:toast', (d) => showToast(d.text, d.color));
  socket.on('fx:label', (d) => spawnFloatingLabel(d.x, d.z, d.text, d.color));
  socket.on('fx:sfx', (d) => window.SFX.play(d.name));

  // === UI Bindings ===
  document.getElementById('createRoomBtn').addEventListener('click', () => {
    const name = document.getElementById('playerName').value.trim() || 'Chiến binh';
    socket.emit('room:create', { name, speciesId: selectedSpeciesId });
  });
  document.getElementById('joinRoomBtn').addEventListener('click', () => {
    const name = document.getElementById('playerName').value.trim() || 'Chiến binh';
    const code = document.getElementById('joinInput').value.trim();
    if (!code) return;
    socket.emit('room:join', { name, code, speciesId: selectedSpeciesId });
  });
  document.getElementById('playerName').addEventListener('change', (e) => {
    socket.emit('room:updatePlayer', { name: e.target.value.trim() });
  });
  document.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      roleFilter = chip.dataset.role;
      document.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderSpeciesGrid();
    });
  });
  document.querySelectorAll('#previewStageBtns button').forEach((btn) => {
    btn.addEventListener('click', () => {
      previewStage = Number(btn.dataset.stage) || 1;
      document.querySelectorAll('#previewStageBtns button').forEach((b) => b.classList.toggle('active', b === btn));
      updatePreviewModel();
    });
  });
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => socket.emit('room:updateConfig', { mode: btn.dataset.mode }));
  });
  document.getElementById('mapSelect').addEventListener('change', (e) => {
    socket.emit('room:updateConfig', { mapId: e.target.value });
  });
  document.getElementById('bossSelect').addEventListener('change', (e) => {
    socket.emit('room:updateConfig', { bossId: e.target.value });
  });
  document.getElementById('startBtn').addEventListener('click', () => {
    window.SFX.init();
    socket.emit('match:start');
  });
  document.getElementById('replayBtn').addEventListener('click', () => {
    document.getElementById('endModal').classList.add('hidden');
    socket.emit('match:returnLobby');
  });
  document.getElementById('endLobbyBtn').addEventListener('click', () => {
    socket.emit('match:returnLobby');
  });
  document.getElementById('backLobbyBtn').addEventListener('click', () => {
    socket.emit('match:returnLobby');
  });
  document.getElementById('muteBtn').addEventListener('click', (e) => {
    const m = window.SFX.setMuted(!window.SFX.isMuted());
    e.target.textContent = m ? 'Âm: Tắt' : 'Âm: Bật';
  });
  document.querySelectorAll('#pingMenu button').forEach((btn) => {
    btn.addEventListener('click', () => sendPing(btn.dataset.ping));
  });

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT')) return;
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (!inMatch) return;
    if (k === '1' || k === '2' || k === '3') triggerSkill(Number(k) - 1);
    else if (k === 'g') togglePingMenu();
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  // Pointer orbit, zoom, & tap-to-move
  let dragging = false, moved = false, ptrX = 0, ptrY = 0;
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  renderer.domElement.addEventListener('pointerdown', (e) => {
    dragging = true; moved = false; ptrX = e.clientX; ptrY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - ptrX;
    const dy = e.clientY - ptrY;
    if (Math.hypot(dx, dy) > 5) moved = true;
    if (moved) {
      camYaw -= dx * 0.006;
      camPitch = Math.max(0.28, Math.min(1.18, camPitch + dy * 0.005));
      ptrX = e.clientX; ptrY = e.clientY;
    }
  });
  window.addEventListener('pointerup', (e) => {
    if (dragging && !moved && inMatch) {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hit)) {
        clickTarget = { x: hit.x, z: hit.z };
        effects.spawnRing(hit.x, hit.z, 0xffbe2e, 5.5, 0.4, 3.0);
      }
    }
    dragging = false;
  });
  renderer.domElement.addEventListener('wheel', (e) => {
    camDist = Math.max(42, Math.min(155, camDist + e.deltaY * 0.08));
  }, { passive: true });

  // Mobile Touch Joystick
  const joy = document.getElementById('touchJoy');
  const knob = document.getElementById('touchKnob');
  let joyActive = false, joyRect = null;
  joy.addEventListener('pointerdown', (e) => { joyActive = true; joyRect = joy.getBoundingClientRect(); e.stopPropagation(); });
  window.addEventListener('pointermove', (e) => {
    if (!joyActive || !joyRect) return;
    const dx = e.clientX - (joyRect.left + joyRect.width * 0.5);
    const dy = e.clientY - (joyRect.top + joyRect.height * 0.5);
    const d = Math.hypot(dx, dy);
    const maxR = 32;
    const cl = Math.min(maxR, d);
    const nx = d > 0 ? dx / d : 0;
    const ny = d > 0 ? dy / d : 0;
    knob.style.transform = `translate(${nx * cl}px, ${ny * cl}px)`;
    joyVec.x = nx * (cl / maxR);
    joyVec.z = ny * (cl / maxR);
  });
  window.addEventListener('pointerup', () => {
    joyActive = false;
    joyVec.x = 0; joyVec.z = 0;
    knob.style.transform = 'translate(0, 0)';
  });

  // Load config & populate map dropdown (supports standalone static build & live server)
  function initConfig(cfg) {
    gameConfig = cfg;
    const mapSelect = document.getElementById('mapSelect');
    mapSelect.innerHTML = cfg.MAP_LIST.map((m) => `<option value="${m.id}">${m.name}</option>`).join('');
    renderSpeciesGrid();
    updatePreviewModel();
    if (roomState) renderLobbyState();
  }
  if (window.__LOCAL_CONFIG__) {
    initConfig(window.__LOCAL_CONFIG__);
  } else {
    fetch('/api/config').then((r) => r.json()).then(initConfig).catch((err) => console.error('Failed to load config:', err));
  }

  // === Main 60 FPS Render Loop ===
  const minimapCanvas = document.getElementById('minimap');
  let lastNow = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.max(0.001, Math.min(0.05, (now - lastNow) / 1000));
    lastNow = now;
    const t = now / 1000;

    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) document.getElementById('toast').classList.remove('show');
    }

    if (!inMatch) {
      if (previewRig) {
        previewRig.root.rotation.y = t * 0.55;
        window.BeastAnimator.animateBeast(previewRig, { moving: false }, t, dt);
      }
      camera.position.set(0, 28, 62);
      camera.lookAt(0, 10, 0);
      renderer.render(scene, camera);
      return;
    }

    // Send input vector to server at ~20 Hz
    if (now - lastInputEmit >= 45) {
      lastInputEmit = now;
      const fwd = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
      const right = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
      let mx = 0, mz = 0;
      if (fwd || right || Math.hypot(joyVec.x, joyVec.z) > 0.1) {
        clickTarget = null;
        const jF = fwd - joyVec.z;
        const jR = right + joyVec.x;
        mx = -Math.sin(camYaw) * jF + Math.cos(camYaw) * jR;
        mz = -Math.cos(camYaw) * jF - Math.sin(camYaw) * jR;
        const l = Math.hypot(mx, mz);
        if (l > 1) { mx /= l; mz /= l; }
      } else if (clickTarget && latestSnapshot) {
        const me = latestSnapshot.players.find((p) => p.id === mySocketId);
        if (me) {
          const dx = clickTarget.x - me.x;
          const dz = clickTarget.z - me.z;
          const d = Math.hypot(dx, dz);
          if (d < 3.5) clickTarget = null;
          else { mx = dx / d; mz = dz / d; }
        }
      }
      socket.emit('player:input', { x: mx, z: mz });
    }

    if (latestSnapshot) {
      const env = mapRenderer.updateEnvironment(latestSnapshot.dayTime, latestSnapshot.sandstorm, dt);
      document.getElementById('envPill').textContent = latestSnapshot.sandstorm ? 'Bão cát' : env.label;
      syncMatchEntities(latestSnapshot, dt);
      window.Minimap.drawMinimap(minimapCanvas, {
        mapData: currentMapData,
        structures: latestSnapshot.structures,
        mines: latestSnapshot.mines,
        buffs: latestSnapshot.buffs,
        enemies: latestSnapshot.enemies,
        players: latestSnapshot.players,
        boss: latestSnapshot.boss,
        pings: latestSnapshot.pings,
        zoneActive: latestSnapshot.zoneActive,
        zoneRadius: latestSnapshot.zoneRadius,
        myId: mySocketId,
        myTeam: (latestSnapshot.players.find((p) => p.id === mySocketId) || {}).team
      });
    }

    particles.update(dt);
    effects.update(dt);

    // Camera follow self
    const myRig = playerRigs.get(mySocketId);
    if (myRig) {
      camLook.lerp(new THREE.Vector3(myRig.root.position.x, 7, myRig.root.position.z), Math.min(1, dt * 6));
    }
    shakeAmp *= Math.pow(0.03, dt);
    const sx = (Math.random() - 0.5) * shakeAmp * 2;
    const sy = (Math.random() - 0.5) * shakeAmp * 2;
    camera.position.set(
      camLook.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist + sx,
      camLook.y + Math.sin(camPitch) * camDist + sy,
      camLook.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
    );
    camera.lookAt(camLook);

    // Project floating damage/EXP labels
    const vw = viewport.clientWidth || window.innerWidth;
    const vh = viewport.clientHeight || window.innerHeight;
    for (let i = floatingLabels.length - 1; i >= 0; i--) {
      const fl = floatingLabels[i];
      fl.life -= dt;
      fl.y += dt * 11;
      if (fl.life <= 0) {
        fl.dom.remove();
        floatingLabels.splice(i, 1);
        continue;
      }
      const p3 = new THREE.Vector3(fl.x, fl.y, fl.z).project(camera);
      fl.dom.style.left = ((p3.x * 0.5 + 0.5) * vw) + 'px';
      fl.dom.style.top = ((-p3.y * 0.5 + 0.5) * vh) + 'px';
      fl.dom.style.opacity = Math.min(1, fl.life * 2).toFixed(2);
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
})();
