/* Hierarchical articulated animator & night-time bioluminescence controller */
(function (global) {
  function animateBeast(rig, state, t, dt) {
    const { spec } = rig;
    const moving = Boolean(state.moving);
    const downed = Boolean(state.downed);
    const atk = state.atkTimer || 0;
    const speed = moving ? 1 : 0;

    // Subtle breathing / hovering
    const br = Math.sin(t * 2.6 + rig.seed);
    const step = moving ? Math.sin(t * 10.5 + rig.seed) : 0;
    const bob = spec.fly
      ? 4.2 + Math.sin(t * 3.8 + rig.seed) * 1.15
      : (moving ? Math.abs(Math.sin(t * 10.5 + rig.seed)) * 0.75 : br * 0.12);

    if (spec.kind === 'dragon') {
      rig.modelPivot.position.y = bob + 2.0;
      const segs = spec.segs;
      const phase = t * 4.5 + rig.seed;
      if (segs) {
        segs[0].position.set(0, 1.4 + Math.sin(phase) * 0.6, 5.5);
        segs[0].rotation.x = atk > 0 ? -0.2 : Math.sin(phase * 0.6) * 0.08;
        segs[0].rotation.y = Math.sin(phase * 0.5) * 0.12;
        if (spec.jaw) spec.jaw.rotation.x = atk > 0 ? 0.55 : 0.08 + br * 0.05;
        for (let i = 1; i < segs.length; i++) {
          const w = Math.sin(phase - i * 0.58) * (moving ? 2.4 : 1.35);
          const v = Math.cos(phase * 0.8 - i * 0.45) * 0.85;
          segs[i].position.set(w, 1.0 + v, 5.5 - i * 3.2);
          segs[i].rotation.y = Math.cos(phase - i * 0.58) * 0.18;
        }
        if (spec.pearl) {
          spec.pearl.position.set(Math.sin(t * 2.4) * 1.5, 2.5 + Math.cos(t * 3.2) * 0.9, 13.5);
          spec.pearl.rotation.y = t * 2.6;
          spec.pearl.rotation.x = t * 1.8;
        }
      }
    } else {
      spec.hips.position.y = (spec.baseHipY || 0) + bob;
    }

    // Quadruped / Biped legs
    if (spec.legs) {
      spec.legs.forEach((lg, i) => {
        const ph = (i % 2 === 0 ? 1 : -1) * step * (spec.legs.length === 4 && i >= 2 ? -0.55 : 0.55);
        if (Array.isArray(lg)) {
          if (lg[0]) lg[0].rotation.z = ph;
          if (lg[1]) lg[1].rotation.z = moving ? Math.max(0, -ph) * 0.5 : 0;
        } else if (lg && lg.rotation) {
          lg.rotation.z = ph;
        }
      });
    }

    if (spec.arms) {
      spec.arms.forEach((arm, i) => {
        arm.rotation.z = (atk > 0 ? 0.65 : (i === 0 ? 1 : -1) * step * 0.25 + br * 0.06);
      });
    }

    if (spec.jaw) {
      if (spec.kind !== 'dragon') {
        spec.jaw.rotation.z = atk > 0 ? -0.62 : (-0.06 - br * 0.03);
      }
    }

    if (spec.head && spec.kind !== 'dragon' && spec.kind !== 'hydra') {
      spec.head.rotation.z = atk > 0 ? 0.16 : br * 0.04;
    }

    if (spec.tailSegs) {
      spec.tailSegs.forEach((seg, i) => {
        if (spec.kind === 'scorpion') {
          seg.rotation.z = [0.65, 0.52, 0.48, 0.42, -0.5][i] + (atk > 0 ? -0.18 : br * 0.05);
          seg.rotation.y = Math.sin(t * 2.8 + i * 0.5) * 0.06;
        } else {
          seg.rotation.y = Math.sin(t * (moving ? 6.5 : 2.6) - i * 0.65 + rig.seed) * (moving ? 0.22 : 0.11);
        }
      });
    }

    if (spec.pincers) {
      spec.pincers.forEach((p, i) => {
        p.arm.rotation.y = p.e * (atk > 0 ? 0.35 : 0.08 + br * 0.05);
        p.inner.rotation.y = -p.e * (atk > 0 ? 0.42 : Math.abs(Math.sin(t * 3.0 + i)) * 0.22);
      });
    }

    if (spec.scorpLegs) {
      spec.scorpLegs.forEach((l) => {
        l.g.rotation.z = Math.sin(t * 14 + l.phase) * 0.24 * speed;
      });
    }

    if (spec.wings) {
      const flapSpeed = spec.fly ? (moving ? 8.8 : 5.6) : 3.5;
      const flap = Math.sin(t * flapSpeed + rig.seed);
      spec.wings.forEach(([w0, w1, w2, e]) => {
        w0.rotation.x = e * (0.28 + flap * 0.45);
        w1.rotation.x = e * (flap * 0.35 - 0.12);
        if (w2) w2.rotation.x = e * (flap * 0.28 - 0.1);
      });
    }

    if (spec.plumes) {
      spec.plumes.forEach((pl, i) => {
        pl.rotation.z = Math.sin(t * 4.5 + i * 0.5) * 0.16;
      });
    }

    if (spec.tentacles) {
      spec.tentacles.forEach((tc) => {
        const wave = t * (moving ? 5.2 : 2.4) + tc.i * 0.8 + rig.seed;
        tc.segs[0].rotation.z = Math.sin(wave) * 0.18 + (atk > 0 ? 0.25 : 0);
        tc.segs[1].rotation.z = Math.sin(wave - 0.7) * 0.22;
        tc.segs[2].rotation.z = Math.sin(wave - 1.4) * 0.26;
        tc.segs[3].rotation.z = Math.sin(wave - 2.1) * 0.30;
      });
    }

    if (spec.heads3) {
      spec.heads3.forEach((h, i) => {
        const ph = t * 2.8 + i * 2.1 + rig.seed;
        h.n1.rotation.z = Math.sin(ph) * 0.08 + (atk > 0 ? -0.14 : 0);
        h.n2.rotation.z = Math.cos(ph * 1.1) * 0.09;
        h.jaw.rotation.z = atk > 0 ? -0.6 : (-0.08 - Math.abs(Math.sin(ph)) * 0.12);
      });
    }

    if (spec.core) {
      spec.core.rotation.y = t * 3.4;
      spec.core.rotation.x = t * 2.2;
      const cs = 1 + Math.sin(t * 5) * 0.12 + (rig.stage >= 4 ? 0.25 : 0);
      spec.core.scale.setScalar(cs);
    }

    if (spec.fins) {
      const charging = Boolean(state.charging);
      const glowTarget = charging ? 1.0 : (rig.stage >= 4 ? 0.7 : (rig.nightFactor || 0) * 0.85);
      spec.fins.forEach((fn, i) => {
        const wave = 0.5 + 0.5 * Math.sin(t * (charging ? 14 : 3.2) - i * 0.55);
        const mix = Math.min(1, glowTarget * (0.55 + 0.45 * wave));
        const off = new THREE.Color(spec.finOffHex || 0x29384a);
        const on = new THREE.Color(spec.finOnHex || 0x38d9ff);
        fn.mat.color.copy(off).lerp(on, mix);
      });
    }

    // Aura, shield dome, downed tilt, attack lunge
    if (rig.apexAura && rig.apexAura.visible) {
      rig.apexAura.rotation.z = t * 2.1;
      const s = 1 + Math.sin(t * 4.5) * 0.06;
      rig.apexAura.scale.set(s, s, 1);
    }
    if (rig.shieldDome) {
      rig.shieldDome.visible = (state.shieldHp || 0) > 0;
      if (rig.shieldDome.visible) {
        rig.shieldDome.rotation.y = t * 1.4;
      }
    }
    if (rig.reviveRing) {
      rig.reviveRing.visible = downed && (state.reviveProgress || 0) > 0;
      if (rig.reviveRing.visible) {
        const rp = Math.max(0.1, state.reviveProgress || 0);
        rig.reviveRing.scale.set(rp, rp, 1);
      }
    }

    // Smooth downed / attack tilt on modelPivot (preserving +Z facing rotation)
    const targetPitch = downed ? 1.15 : (atk > 0 ? -0.18 : 0);
    rig.modelPivot.rotation.x += (targetPitch - rig.modelPivot.rotation.x) * Math.min(1, dt * 10);

    // Night-time bioluminescent glow boost
    const nf = rig.nightFactor || 0;
    if (spec.glowList && spec.glowList.length > 0) {
      for (let i = 0; i < spec.glowList.length; i++) {
        const g = spec.glowList[i];
        if (g.mat && g.mat.color && g.baseHex !== undefined) {
          const base = new THREE.Color(g.baseHex);
          const boost = 1 + nf * 0.35 + (rig.stage >= 4 ? 0.2 : 0);
          g.mat.color.copy(base).multiplyScalar(Math.min(1.4, boost));
        }
      }
    }
  }

  global.BeastAnimator = { animateBeast };
})(window);
