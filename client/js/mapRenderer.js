/* InstancedMesh Map Renderer, Day/Night Cycle, PvP Shrinking Ring, Sandstorm */
(function (global) {
  const { CUBE_GEO } = global.VoxelBuilder;

  class MapRenderer {
    constructor(scene, lights) {
      this.scene = scene;
      this.lights = lights;
      this.root = new THREE.Group();
      scene.add(this.root);

      this.structMeshes = null;
      this.structGlowMeshes = null;
      this.glowEntries = [];
      this.structures = [];
      this.mapData = null;

      this.zoneMesh = null;
      this.zoneRing = null;
      this.sandParticles = null;
      this.nightFactor = 0;

      this.daySkyCol = new THREE.Color(0x7db3cf);
      this.sunsetSkyCol = new THREE.Color(0xd68452);
      this.nightSkyCol = new THREE.Color(0x0b1624);
      this.tmpCol = new THREE.Color();
      this.tmpObj = new THREE.Object3D();
      this.structInstanceMap = new Map();
    }

    load(mapData) {
      this.clear();
      this.mapData = mapData;
      this.structures = (mapData.structures || []).map((s) => ({ ...s }));
      const theme = mapData.theme || {};
      const R = mapData.radius || 180;

      this.daySkyCol.setHex(theme.daySky || 0x7db3cf);
      this.nightSkyCol.setHex(theme.nightSky || 0x0b1624);

      // Base ground cylinder (180+ radius)
      const groundGeo = new THREE.CylinderGeometry(R + 8, R + 16, 6, 48);
      const groundMat = new THREE.MeshLambertMaterial({ color: theme.ground || 0x5a686e });
      const ground = new THREE.Mesh(groundGeo, groundMat);
      ground.position.y = -3.0;
      this.root.add(ground);

      // Arena rim border
      const rim = new THREE.Mesh(
        new THREE.RingGeometry(R - 1.5, R + 4, 64),
        new THREE.MeshBasicMaterial({ color: theme.rim || 0x385458, side: THREE.DoubleSide })
      );
      rim.rotation.x = -Math.PI / 2;
      rim.position.y = 0.25;
      this.root.add(rim);

      // Map-specific terrain layers
      if (mapData.parkZone) {
        const p = mapData.parkZone;
        const park = new THREE.Mesh(
          new THREE.CylinderGeometry(p.r, p.r + 2, 0.4, 32),
          new THREE.MeshLambertMaterial({ color: theme.park || 0x4d8753 })
        );
        park.position.set(p.x, 0.12, p.z);
        this.root.add(park);
      }

      if (mapData.islands) {
        const waterBase = new THREE.Mesh(
          new THREE.CylinderGeometry(R + 6, R + 6, 0.6, 48),
          new THREE.MeshLambertMaterial({ color: theme.water || 0x1d4d66, transparent: true, opacity: 0.78 })
        );
        waterBase.position.y = -0.15;
        this.root.add(waterBase);

        mapData.islands.forEach((isl) => {
          const m = new THREE.Mesh(
            new THREE.CylinderGeometry(isl.r, isl.r + 4, 2.2, 32),
            new THREE.MeshLambertMaterial({ color: isl.color || 0x52403a })
          );
          m.position.set(isl.x, -0.5, isl.z);
          this.root.add(m);
        });

        // Glowing central volcano crater
        const crater = new THREE.Mesh(
          new THREE.CylinderGeometry(16, 21, 1.4, 24),
          new THREE.MeshBasicMaterial({ color: 0xff5a1a })
        );
        crater.position.y = 0.3;
        this.root.add(crater);
        this.glowEntries.push({ mat: crater.material, dayHex: 0xd94c1a, nightHex: 0xff922b });
      }

      (mapData.waterZones || []).forEach((wz) => {
        if (wz.shape === 'rect') {
          const wMesh = new THREE.Mesh(
            new THREE.BoxGeometry(wz.w, 0.6, wz.d),
            new THREE.MeshLambertMaterial({ color: theme.water || 0x1d7ea6, transparent: true, opacity: 0.72 })
          );
          wMesh.position.set(wz.x, -0.02, wz.z);
          this.root.add(wMesh);
        } else if (wz.shape === 'circle') {
          const wMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(wz.r, wz.r, 0.6, 36),
            new THREE.MeshLambertMaterial({ color: theme.water || 0x26a8b8, transparent: true, opacity: 0.75 })
          );
          wMesh.position.set(wz.x, 0.08, wz.z);
          this.root.add(wMesh);
        }
      });

      (mapData.bridges || []).forEach((b) => {
        const br = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, 1.1, b.d),
          new THREE.MeshLambertMaterial({ color: b.color || 0x7a7e7b })
        );
        br.position.set(b.x, 0.52, b.z);
        if (b.rotY) br.rotation.y = b.rotY;
        this.root.add(br);
      });

      (mapData.iceZones || []).forEach((iz) => {
        const ice = new THREE.Mesh(
          new THREE.CylinderGeometry(iz.r, iz.r, 0.4, 32),
          new THREE.MeshLambertMaterial({ color: theme.ice || 0x8fe6ff, transparent: true, opacity: 0.74 })
        );
        ice.position.set(iz.x, 0.14, iz.z);
        this.root.add(ice);
      });

      // Ambient sandstorm particles for Ancient Oasis
      if (mapData.hazards && mapData.hazards.kind === 'sandstorm') {
        const sCount = 140;
        const pos = new Float32Array(sCount * 3);
        for (let i = 0; i < sCount; i++) {
          pos[i * 3] = (Math.random() - 0.5) * 320;
          pos[i * 3 + 1] = 2 + Math.random() * 26;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 320;
        }
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const sm = new THREE.PointsMaterial({ color: 0xe6c88a, size: 2.2, transparent: true, opacity: 0 });
        this.sandParticles = new THREE.Points(sg, sm);
        this.root.add(this.sandParticles);
      }

      // Build ALL destructible structures into InstancedMesh batches (tier bodies + emissive windows/crystals)
      this.buildDestructibleInstances();

      // PvP Shrinking Ring (hidden until active)
      const wallGeo = new THREE.CylinderGeometry(1, 1, 60, 48, 1, true);
      const wallMat = new THREE.MeshBasicMaterial({
        color: 0xff3b2f,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.zoneMesh = new THREE.Mesh(wallGeo, wallMat);
      this.zoneMesh.position.y = 30;
      this.zoneMesh.visible = false;
      this.root.add(this.zoneMesh);

      const zrGeo = new THREE.RingGeometry(0.985, 1.0, 64);
      const zrMat = new THREE.MeshBasicMaterial({ color: 0xff4c3d, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false });
      this.zoneRing = new THREE.Mesh(zrGeo, zrMat);
      this.zoneRing.rotation.x = -Math.PI / 2;
      this.zoneRing.position.y = 0.7;
      this.zoneRing.visible = false;
      this.root.add(this.zoneRing);
    }

    buildDestructibleInstances() {
      const solidItems = [];
      const glowItems = [];
      this.structInstanceMap.clear();

      for (const s of this.structures) {
        const slots = [];
        for (let t = 0; t < s.maxTiers; t++) {
          const shrink = s.kind === 'pyramid' ? (1 - t * 0.19) : (s.kind === 'pine' ? (1 - t * 0.25) : 1);
          const w = s.width * shrink;
          const d = s.depth * shrink;
          const h = s.tierHeight;
          const y = t * h + h * 0.5;
          const color = t % 2 === 0 ? s.colors[0] : s.colors[1];
          const idx = solidItems.length;
          solidItems.push({ x: s.x, y, z: s.z, w, h: h * 0.94, d, color });
          let gIdx = -1;
          if (s.glow && (s.kind === 'skyscraper' || s.kind === 'crystal_tower' || s.kind === 'spire' || s.kind === 'pillar' || s.kind === 'arch' || s.kind === 'pyramid')) {
            gIdx = glowItems.length;
            glowItems.push({
              x: s.x,
              y,
              z: s.z,
              w: w * 1.03,
              h: h * 0.26,
              d: d * 1.03,
              color: s.colors[2]
            });
          }
          slots.push({ tier: t + 1, idx, gIdx, x: s.x, y, z: s.z, w, h: h * 0.94, d });
        }
        this.structInstanceMap.set(s.id, slots);
      }

      if (solidItems.length > 0) {
        const solidMat = new THREE.MeshLambertMaterial();
        this.structMeshes = new THREE.InstancedMesh(CUBE_GEO, solidMat, solidItems.length);
        const col = new THREE.Color();
        solidItems.forEach((it, i) => {
          this.tmpObj.position.set(it.x, it.y, it.z);
          this.tmpObj.rotation.set(0, 0, 0);
          this.tmpObj.scale.set(it.w, it.h, it.d);
          this.tmpObj.updateMatrix();
          this.structMeshes.setMatrixAt(i, this.tmpObj.matrix);
          col.setHex(it.color);
          this.structMeshes.setColorAt(i, col);
        });
        this.structMeshes.instanceMatrix.needsUpdate = true;
        if (this.structMeshes.instanceColor) this.structMeshes.instanceColor.needsUpdate = true;
        this.root.add(this.structMeshes);
      }

      if (glowItems.length > 0) {
        const gMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        this.structGlowMeshes = new THREE.InstancedMesh(CUBE_GEO, gMat, glowItems.length);
        const col = new THREE.Color();
        glowItems.forEach((it, i) => {
          this.tmpObj.position.set(it.x, it.y, it.z);
          this.tmpObj.rotation.set(0, 0, 0);
          this.tmpObj.scale.set(it.w, it.h, it.d);
          this.tmpObj.updateMatrix();
          this.structGlowMeshes.setMatrixAt(i, this.tmpObj.matrix);
          col.setHex(it.color);
          this.structGlowMeshes.setColorAt(i, col);
        });
        this.structGlowMeshes.instanceMatrix.needsUpdate = true;
        if (this.structGlowMeshes.instanceColor) this.structGlowMeshes.instanceColor.needsUpdate = true;
        this.root.add(this.structGlowMeshes);
        this.structGlowMat = gMat;
      }
    }

    syncStructures(states) {
      if (!states || !this.structMeshes) return;
      let dirtySolid = false;
      let dirtyGlow = false;
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);

      for (const st of states) {
        const local = this.structures.find((x) => x.id === st.id);
        if (!local) continue;
        if (local.tiers === st.tiers && local.destroyed === st.destroyed) continue;
        local.tiers = st.tiers;
        local.destroyed = st.destroyed;
        const slots = this.structInstanceMap.get(st.id);
        if (!slots) continue;
        for (const sl of slots) {
          if (sl.tier > st.tiers || st.destroyed) {
            this.structMeshes.setMatrixAt(sl.idx, zero);
            dirtySolid = true;
            if (sl.gIdx !== -1 && this.structGlowMeshes) {
              this.structGlowMeshes.setMatrixAt(sl.gIdx, zero);
              dirtyGlow = true;
            }
          }
        }
      }
      if (dirtySolid) this.structMeshes.instanceMatrix.needsUpdate = true;
      if (dirtyGlow && this.structGlowMeshes) this.structGlowMeshes.instanceMatrix.needsUpdate = true;
    }

    updateZone(zoneActive, zoneRadius) {
      if (!this.zoneMesh || !this.zoneRing) return;
      if (!zoneActive) {
        this.zoneMesh.visible = false;
        this.zoneRing.visible = false;
        return;
      }
      const r = Math.max(4, zoneRadius || 180);
      this.zoneMesh.visible = true;
      this.zoneMesh.scale.set(r, 1, r);
      this.zoneRing.visible = true;
      this.zoneRing.scale.set(r, r, 1);
    }

    updateEnvironment(dayTime, sandstormActive, dt) {
      // dayTime in [0, 1): 0.0-0.45 day, 0.45-0.6 sunset, 0.6-0.88 night, 0.88-1.0 dawn
      const dtNorm = ((dayTime % 1) + 1) % 1;
      let night = 0;
      let sunset = 0;
      if (dtNorm < 0.42) {
        night = 0; sunset = 0;
      } else if (dtNorm < 0.56) {
        const u = (dtNorm - 0.42) / 0.14;
        sunset = Math.sin(u * Math.PI);
        night = u * 0.5;
      } else if (dtNorm < 0.82) {
        const u = (dtNorm - 0.56) / 0.26;
        night = Math.min(1, 0.5 + u * 2.0);
        if (u > 0.72) night = 1 - (u - 0.72) / 0.28 * 0.4;
      } else {
        const u = (dtNorm - 0.82) / 0.18;
        night = Math.max(0, 0.6 * (1 - u));
        sunset = Math.sin(u * Math.PI) * 0.5;
      }

      this.nightFactor = night;

      // Sky & fog
      this.tmpCol.copy(this.daySkyCol).lerp(this.sunsetSkyCol, sunset).lerp(this.nightSkyCol, night * 0.92);
      if (sandstormActive) {
        this.tmpCol.lerp(new THREE.Color(0xc89f5c), 0.55);
      }
      this.scene.background = this.tmpCol;
      if (this.scene.fog) {
        this.scene.fog.color.copy(this.tmpCol);
        this.scene.fog.near = sandstormActive ? 55 : (140 - night * 20);
        this.scene.fog.far = sandstormActive ? 210 : (420 - night * 60);
      }

      if (this.lights.hemi) {
        this.lights.hemi.intensity = 0.92 - night * 0.54;
      }
      if (this.lights.sun) {
        this.lights.sun.intensity = 0.72 - night * 0.52;
        const sunAng = dtNorm * Math.PI * 2;
        this.lights.sun.position.set(Math.cos(sunAng) * 90, 45 + Math.sin(sunAng) * 60, 50);
      }

      if (this.structGlowMat) {
        const brightness = 0.55 + night * 0.7;
        this.structGlowMat.color.setScalar(Math.min(1.25, brightness));
      }
      this.glowEntries.forEach((e) => {
        e.mat.color.setHex(e.dayHex).lerp(new THREE.Color(e.nightHex), night);
      });

      if (this.sandParticles) {
        const targetOp = sandstormActive ? 0.68 : 0.0;
        this.sandParticles.material.opacity += (targetOp - this.sandParticles.material.opacity) * Math.min(1, dt * 3);
        if (this.sandParticles.material.opacity > 0.02) {
          this.sandParticles.position.x = ((this.sandParticles.position.x + dt * 48) % 120) - 60;
        }
      }

      return { night, label: night > 0.55 ? 'Ban đêm' : (sunset > 0.35 ? 'Hoàng hôn' : 'Ban ngày') };
    }

    clear() {
      while (this.root.children.length > 0) {
        const ch = this.root.children[0];
        this.root.remove(ch);
        if (ch.geometry) ch.geometry.dispose();
        if (ch.material && !Array.isArray(ch.material)) ch.material.dispose();
      }
      this.structMeshes = null;
      this.structGlowMeshes = null;
      this.structGlowMat = null;
      this.glowEntries = [];
      this.structures = [];
      this.structInstanceMap.clear();
      this.zoneMesh = null;
      this.zoneRing = null;
      this.sandParticles = null;
    }
  }

  global.MapRenderer = MapRenderer;
})(window);
