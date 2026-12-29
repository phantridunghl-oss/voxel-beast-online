/* Shared Voxel InstancedMesh builder, ParticlePool, and VFX manager (Three.js r128) */
(function (global) {
  const CUBE_GEO = new THREE.BoxGeometry(0.97, 0.97, 0.97);
  const VOXEL_MAT = new THREE.MeshLambertMaterial();

  function createGridBuilder() {
    const map = new Map();
    const api = {
      map,
      set(x, y, z, c) {
        map.set(x + ',' + y + ',' + z, c);
      },
      box(x0, x1, y0, y1, z0, z1, c) {
        const ax = Math.min(x0, x1), bx = Math.max(x0, x1);
        const ay = Math.min(y0, y1), by = Math.max(y0, y1);
        const az = Math.min(z0, z1), bz = Math.max(z0, z1);
        for (let x = ax; x <= bx; x++) {
          for (let y = ay; y <= by; y++) {
            for (let z = az; z <= bz; z++) {
              map.set(x + ',' + y + ',' + z, c);
            }
          }
        }
      },
      s(x0, x1, y0, y1, w, c) {
        api.box(x0, x1, y0, y1, -w, w, c);
      }
    };
    return api;
  }

  function createPart(parent, px, py, pz, buildFn, opts) {
    opts = opts || {};
    const b = createGridBuilder();
    buildFn(b);
    const g = new THREE.Group();
    if (opts.spikes) {
      const top = {};
      for (const k of b.map.keys()) {
        const [x, y, z] = k.split(',').map(Number);
        if (z === 0) top[x] = Math.max(y, top[x] === undefined ? y : top[x]);
      }
      for (const [k, c] of b.map) {
        const [x, y] = k.split(',').map(Number);
        if (c === opts.spikeSrc && x % 3 === 0 && y >= top[x] - 2) {
          b.map.set(k, opts.spikeColor);
        }
      }
      for (const x in top) {
        if (Number(x) % 2 === 0) b.map.set(x + ',' + (top[x] + 1) + ',0', opts.spikeColor);
      }
    }

    if (b.map.size > 0) {
      const glowColors = new Set(opts.glowColors || []);
      const normalEntries = [];
      const glowEntries = [];
      for (const [k, c] of b.map) {
        const [x, y, z] = k.split(',').map(Number);
        if (glowColors.has(c)) glowEntries.push([x, y, z, c]);
        else normalEntries.push([x, y, z, c]);
      }

      const o = new THREE.Object3D();
      const col = new THREE.Color();
      const noJitter = new Set(opts.noJitter || [0x111014, 0x14100c, 0x121414, 0x16120e, 0x111316, 0x120d14, 0x100d10, 0xfff6dc, 0xffffff, 0xffc21f, 0xffd23f, 0xffcc29]);

      if (normalEntries.length > 0) {
        const im = new THREE.InstancedMesh(CUBE_GEO, VOXEL_MAT, normalEntries.length);
        for (let i = 0; i < normalEntries.length; i++) {
          const [x, y, z, c] = normalEntries[i];
          o.position.set(x - px, y - py, z - pz);
          o.updateMatrix();
          im.setMatrixAt(i, o.matrix);
          col.setHex(c);
          if (!noJitter.has(c)) {
            col.multiplyScalar(0.92 + (((x * 13 + y * 7 + z * 5) % 7 + 7) % 7) * 0.023);
          }
          im.setColorAt(i, col);
        }
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        g.add(im);
      }

      if (glowEntries.length > 0) {
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const gim = new THREE.InstancedMesh(CUBE_GEO, mat, glowEntries.length);
        for (let i = 0; i < glowEntries.length; i++) {
          const [x, y, z, c] = glowEntries[i];
          o.position.set(x - px, y - py, z - pz);
          o.updateMatrix();
          gim.setMatrixAt(i, o.matrix);
          col.setHex(c);
          gim.setColorAt(i, col);
        }
        gim.instanceMatrix.needsUpdate = true;
        if (gim.instanceColor) gim.instanceColor.needsUpdate = true;
        g.add(gim);
        if (opts.glowList) {
          opts.glowList.push({ mat, mesh: gim, baseIntensity: 1.0, baseColor: 0xffffff });
        }
      }
    }

    g.position.set(px - (parent.px || 0), py - (parent.py || 0), pz - (parent.pz || 0));
    g.px = px;
    g.py = py;
    g.pz = pz;
    parent.add(g);
    return g;
  }

  function createGlowVoxelBox(parent, px, py, pz, voxels, colorHex, glowList) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const g = new THREE.Group();
    if (voxels.length > 0) {
      const im = new THREE.InstancedMesh(CUBE_GEO, mat, voxels.length);
      const o = new THREE.Object3D();
      for (let i = 0; i < voxels.length; i++) {
        o.position.set(voxels[i][0], voxels[i][1], voxels[i][2]);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      g.add(im);
    }
    g.position.set(px - (parent.px || 0), py - (parent.py || 0), pz - (parent.pz || 0));
    parent.add(g);
    if (glowList) glowList.push({ mat, baseHex: colorHex, glow: 0 });
    return { g, mat };
  }

  /* InstancedMesh Particle Pool (single draw call for up to 1000 particles) */
  class ParticlePool {
    constructor(scene, capacity = 950) {
      this.capacity = capacity;
      this.mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      this.mesh = new THREE.InstancedMesh(CUBE_GEO, this.mat, capacity);
      this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.mesh.frustumCulled = false;

      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      const white = new THREE.Color(0xffffff);
      for (let i = 0; i < capacity; i++) {
        this.mesh.setMatrixAt(i, zero);
        this.mesh.setColorAt(i, white);
      }
      scene.add(this.mesh);

      this.data = new Array(capacity);
      for (let i = 0; i < capacity; i++) {
        this.data[i] = { active: false, x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 1, g: 30, ry: 0, rotSpeed: 0 };
      }
      this.cursor = 0;
      this.dummy = new THREE.Object3D();
      this.tmpCol = new THREE.Color();
    }

    spawn(x, y, z, colorHex, vx, vy, vz, life, size, g, rotSpeed) {
      let idx = -1;
      for (let k = 0; k < this.capacity; k++) {
        const i = (this.cursor + k) % this.capacity;
        if (!this.data[i].active) { idx = i; this.cursor = (i + 1) % this.capacity; break; }
      }
      if (idx === -1) {
        idx = this.cursor;
        this.cursor = (this.cursor + 1) % this.capacity;
      }
      const p = this.data[idx];
      p.active = true;
      p.x = x; p.y = y; p.z = z;
      p.vx = vx; p.vy = vy; p.vz = vz;
      p.life = life; p.maxLife = life;
      p.size = size; p.g = g === undefined ? 32 : g;
      p.ry = Math.random() * 6.28;
      p.rotSpeed = rotSpeed || 0;
      this.tmpCol.setHex(colorHex);
      this.mesh.setColorAt(idx, this.tmpCol);
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }

    burst(x, y, z, colorHex, count, force, sizeBase) {
      const s = sizeBase || 1.1;
      for (let i = 0; i < count; i++) {
        this.spawn(
          x + (Math.random() - 0.5) * 2,
          y + Math.random() * 1.5,
          z + (Math.random() - 0.5) * 2,
          colorHex,
          (Math.random() - 0.5) * force,
          4 + Math.random() * force * 0.65,
          (Math.random() - 0.5) * force,
          0.55 + Math.random() * 0.5,
          s + Math.random() * 0.85,
          36,
          (Math.random() - 0.5) * 8
        );
      }
    }

    debris(x, y, z, colors, count, force) {
      for (let i = 0; i < count; i++) {
        const c = colors[i % colors.length];
        this.spawn(
          x + (Math.random() - 0.5) * 5,
          y + Math.random() * 6,
          z + (Math.random() - 0.5) * 5,
          c,
          (Math.random() - 0.5) * force,
          8 + Math.random() * force * 0.8,
          (Math.random() - 0.5) * force,
          0.85 + Math.random() * 0.55,
          1.3 + Math.random() * 1.2,
          42,
          (Math.random() - 0.5) * 10
        );
      }
    }

    update(dt) {
      let dirty = false;
      const d = this.dummy;
      for (let i = 0; i < this.capacity; i++) {
        const p = this.data[i];
        if (!p.active) continue;
        dirty = true;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          d.position.set(0, -200, 0);
          d.scale.set(0, 0, 0);
          d.updateMatrix();
          this.mesh.setMatrixAt(i, d.matrix);
          continue;
        }
        p.vy -= p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < 0.35 && p.g > 0) {
          p.y = 0.35;
          p.vy = -p.vy * 0.25;
          p.vx *= 0.6;
          p.vz *= 0.6;
        }
        p.ry += p.rotSpeed * dt;
        const t = p.life / p.maxLife;
        const sc = t < 0.3 ? p.size * (t / 0.3) : p.size;
        d.position.set(p.x, p.y, p.z);
        d.rotation.set(0, p.ry, 0);
        d.scale.set(sc, sc, sc);
        d.updateMatrix();
        this.mesh.setMatrixAt(i, d.matrix);
      }
      if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
    }

    clear() {
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < this.capacity; i++) {
        this.data[i].active = false;
        this.mesh.setMatrixAt(i, zero);
      }
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /* Effects: rings, ground warning telegraphs, +Z beams, waves, domes, tactical ping pillars */
  class EffectManager {
    constructor(scene, particles) {
      this.scene = scene;
      this.particles = particles;
      this.rings = [];
      this.telegraphs = [];
      this.beams = [];
      this.pingBeacons = [];
      this.ringGeo = new THREE.RingGeometry(0.84, 1.0, 32);
      this.discGeo = new THREE.CircleGeometry(1, 32);
      this.beamOuterGeo = new THREE.BoxGeometry(3.2, 3.2, 1);
      this.beamOuterGeo.translate(0, 0, 0.5);
      this.beamInnerGeo = new THREE.BoxGeometry(1.3, 1.3, 1);
      this.beamInnerGeo.translate(0, 0, 0.5);
    }

    spawnRing(x, z, colorHex, maxRadius, yOffset, speed) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, yOffset || 0.45, z);
      this.scene.add(mesh);
      this.rings.push({ mesh, maxRadius: maxRadius || 18, t: 0, speed: speed || 1.75 });
    }

    spawnTelegraph(data) {
      const color = typeof data.color === 'string' ? parseInt(data.color.replace('#', ''), 16) : (data.color || 0xff4238);
      const dur = Math.max(0.25, data.duration || 0.6);
      if (data.type === 'beam' || data.type === 'wave') {
        const len = data.length || 52;
        const w = data.width || 7;
        const geo = new THREE.PlaneGeometry(w, len);
        geo.translate(0, len * 0.5, 0);
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(data.x, 0.55, data.z);
        const angle = Math.atan2(data.dirX || 0, data.dirZ || 1);
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = angle;
        this.scene.add(mesh);
        this.telegraphs.push({ mesh, geo, mat, t: 0, dur, isRect: true });
      } else {
        const r = data.radius || 16;
        const fillMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
        const grp = new THREE.Group();
        const disc = new THREE.Mesh(this.discGeo, fillMat);
        disc.rotation.x = -Math.PI / 2;
        disc.scale.setScalar(r);
        const borderMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
        const border = new THREE.Mesh(this.ringGeo, borderMat);
        border.rotation.x = -Math.PI / 2;
        border.scale.setScalar(r);
        const inner = new THREE.Mesh(this.discGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false }));
        inner.rotation.x = -Math.PI / 2;
        grp.add(disc, border, inner);
        grp.position.set(data.x, 0.55, data.z);
        this.scene.add(grp);
        this.telegraphs.push({ mesh: grp, inner, fillMat, borderMat, r, t: 0, dur, isRect: false });
      }
    }

    spawnBeam(from, dirX, dirZ, length, colorHex, dur, widthScale) {
      const grp = new THREE.Group();
      const outerMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 });
      const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const outer = new THREE.Mesh(this.beamOuterGeo, outerMat);
      const inner = new THREE.Mesh(this.beamInnerGeo, innerMat);
      const w = widthScale || 1.0;
      outer.scale.set(w, w, length);
      inner.scale.set(w * 0.75, w * 0.75, length);
      grp.add(outer, inner);
      grp.position.set(from.x, Math.max(3.5, from.y), from.z);
      const target = new THREE.Vector3(from.x + dirX * 10, Math.max(3.5, from.y), from.z + dirZ * 10);
      grp.lookAt(target);
      this.scene.add(grp);
      this.beams.push({ grp, outer, inner, outerMat, innerMat, length, w, t: 0, dur: dur || 0.72 });
    }

    spawnPing(x, z, colorHex, dur) {
      const grp = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.75, depthWrite: false });
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 34, 8), mat);
      pillar.position.y = 17;
      const ringMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
      const ring = new THREE.Mesh(this.ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.8;
      ring.scale.setScalar(8);
      grp.add(pillar, ring);
      grp.position.set(x, 0, z);
      this.scene.add(grp);
      this.pingBeacons.push({ grp, mat, ringMat, ring, t: 0, dur: dur || 4.5 });
    }

    update(dt) {
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.t += dt * r.speed;
        r.mesh.scale.setScalar(1 + r.t * r.maxRadius);
        r.mesh.material.opacity = Math.max(0, 1 - r.t);
        if (r.t >= 1) {
          this.scene.remove(r.mesh);
          r.mesh.material.dispose();
          this.rings.splice(i, 1);
        }
      }

      for (let i = this.telegraphs.length - 1; i >= 0; i--) {
        const tg = this.telegraphs[i];
        tg.t += dt;
        const p = Math.min(1, tg.t / tg.dur);
        if (tg.isRect) {
          tg.mat.opacity = 0.22 + Math.sin(p * Math.PI * 6) * 0.14 + p * 0.25;
        } else {
          tg.inner.scale.setScalar(Math.max(0.01, p * tg.r));
          tg.borderMat.opacity = 0.6 + Math.sin(p * Math.PI * 5) * 0.35;
        }
        if (tg.t >= tg.dur) {
          this.scene.remove(tg.mesh);
          if (tg.isRect) { tg.geo.dispose(); tg.mat.dispose(); }
          else { tg.fillMat.dispose(); tg.borderMat.dispose(); tg.inner.material.dispose(); }
          this.telegraphs.splice(i, 1);
        }
      }

      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.t += dt;
        const p = b.t / b.dur;
        const pulse = (p > 0.8 ? (1 - p) / 0.2 : 1) * (0.9 + Math.sin(b.t * 42) * 0.16);
        b.outer.scale.set(b.w * pulse, b.w * pulse, b.length);
        b.inner.scale.set(b.w * 0.72 * pulse, b.w * 0.72 * pulse, b.length);
        b.outerMat.opacity = Math.max(0, 0.78 * (p > 0.75 ? (1 - p) / 0.25 : 1));
        if (b.t >= b.dur) {
          this.scene.remove(b.grp);
          b.outerMat.dispose();
          b.innerMat.dispose();
          this.beams.splice(i, 1);
        }
      }

      for (let i = this.pingBeacons.length - 1; i >= 0; i--) {
        const pb = this.pingBeacons[i];
        pb.t += dt;
        const p = pb.t / pb.dur;
        pb.ring.scale.setScalar(4 + ((pb.t * 14) % 14));
        const fade = p > 0.75 ? (1 - p) / 0.25 : 1;
        pb.mat.opacity = 0.45 * fade;
        pb.ringMat.opacity = 0.85 * fade;
        if (pb.t >= pb.dur) {
          this.scene.remove(pb.grp);
          pb.mat.dispose();
          pb.ringMat.dispose();
          this.pingBeacons.splice(i, 1);
        }
      }
    }

    clear() {
      for (const r of this.rings) { this.scene.remove(r.mesh); r.mesh.material.dispose(); }
      this.rings = [];
      for (const tg of this.telegraphs) {
        this.scene.remove(tg.mesh);
        if (tg.isRect) { tg.geo.dispose(); tg.mat.dispose(); }
        else { tg.fillMat.dispose(); tg.borderMat.dispose(); tg.inner.material.dispose(); }
      }
      this.telegraphs = [];
      for (const b of this.beams) { this.scene.remove(b.grp); b.outerMat.dispose(); b.innerMat.dispose(); }
      this.beams = [];
      for (const pb of this.pingBeacons) { this.scene.remove(pb.grp); pb.mat.dispose(); pb.ringMat.dispose(); }
      this.pingBeacons = [];
    }
  }

  global.VoxelBuilder = { CUBE_GEO, VOXEL_MAT, createPart, createGlowVoxelBox, ParticlePool, EffectManager };
})(window);
