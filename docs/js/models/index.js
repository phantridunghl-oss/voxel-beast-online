/* Unified Beast Rig Factory (+Z forward axis normalization & 4-stage visual growth) */
(function (global) {
  const { buildGodzilla, buildTrex, buildSpinosaurus, buildTriceratops } = global.KaijuModels;
  const { buildGolem, buildHydra, buildDragon, buildPhoenix } = global.MythicModels;
  const { buildScorpion, buildWyvern, buildKraken } = global.PredatorModels;

  const STAGE_VISUALS = {
    1: { scale: 0.55, headScale: 1.35, juv: false, adult: false, aura: false },
    2: { scale: 0.85, headScale: 1.08, juv: true, adult: false, aura: false },
    3: { scale: 1.15, headScale: 1.00, juv: true, adult: true, aura: false },
    4: { scale: 1.35, headScale: 1.00, juv: true, adult: true, aura: true }
  };

  function createBeastRig(speciesId, opts) {
    opts = opts || {};
    const root = new THREE.Group();
    const modelPivot = new THREE.Group();
    root.add(modelPivot);

    let spec;
    switch (speciesId) {
      case 'godzilla': spec = buildGodzilla(modelPivot, opts.variant); break;
      case 'trex': spec = buildTrex(modelPivot); break;
      case 'spinosaurus': spec = buildSpinosaurus(modelPivot); break;
      case 'triceratops': spec = buildTriceratops(modelPivot); break;
      case 'golem': spec = buildGolem(modelPivot); break;
      case 'hydra': spec = buildHydra(modelPivot); break;
      case 'dragon': spec = buildDragon(modelPivot); break;
      case 'phoenix': spec = buildPhoenix(modelPivot); break;
      case 'scorpion': spec = buildScorpion(modelPivot); break;
      case 'wyvern': spec = buildWyvern(modelPivot); break;
      case 'kraken': spec = buildKraken(modelPivot, opts.variant); break;
      default: spec = buildGodzilla(modelPivot, opts.variant); break;
    }

    // Normalize all 10 +X models so modelPivot faces +Z!
    if (spec.needsAxisFlip) {
      modelPivot.rotation.y = -Math.PI / 2;
    }
    spec.baseHipY = spec.hips.position.y;

    const ringRadius = spec.ringRadius || 8.0;
    const fxColor = opts.fxColor !== undefined
      ? (typeof opts.fxColor === 'string' ? parseInt(opts.fxColor.replace('#', ''), 16) : opts.fxColor)
      : 0x4cc9ff;
    const ringColor = opts.ringColor !== undefined
      ? (typeof opts.ringColor === 'string' ? parseInt(opts.ringColor.replace('#', ''), 16) : opts.ringColor)
      : 0x4cc9ff;

    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(ringRadius * 0.72, ringRadius * 0.88, 28),
      new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.35;
    root.add(baseRing);

    const apexAura = new THREE.Mesh(
      new THREE.RingGeometry(ringRadius * 0.94, ringRadius * 1.18, 32),
      new THREE.MeshBasicMaterial({ color: fxColor, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })
    );
    apexAura.rotation.x = -Math.PI / 2;
    apexAura.position.y = 0.55;
    apexAura.visible = false;
    root.add(apexAura);

    const reviveRing = new THREE.Mesh(
      new THREE.RingGeometry(ringRadius * 1.0, ringRadius * 1.24, 32),
      new THREE.MeshBasicMaterial({ color: 0x46f07e, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    reviveRing.rotation.x = -Math.PI / 2;
    reviveRing.position.y = 0.65;
    reviveRing.visible = false;
    root.add(reviveRing);

    const shieldDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(ringRadius * 1.25, 1),
      new THREE.MeshBasicMaterial({ color: 0xffdf4d, wireframe: true, transparent: true, opacity: 0.38 })
    );
    shieldDome.position.y = spec.fly ? 12 : 9;
    shieldDome.visible = false;
    root.add(shieldDome);

    const rig = {
      speciesId,
      root,
      modelPivot,
      spec,
      baseRing,
      apexAura,
      shieldDome,
      reviveRing,
      baseScale: opts.baseScale || 0.72,
      stage: 1,
      nightFactor: 0,
      seed: Math.random() * 100
    };

    applyStageVisual(rig, opts.stage || 1);
    return rig;
  }

  function applyStageVisual(rig, stage) {
    const st = Math.max(1, Math.min(4, stage || 1));
    const cfg = STAGE_VISUALS[st];
    rig.stage = st;
    rig.root.scale.setScalar(cfg.scale * rig.baseScale);
    if (rig.spec.head) {
      rig.spec.head.scale.setScalar(cfg.headScale);
    }
    if (rig.spec.juvParts) {
      rig.spec.juvParts.forEach((p) => { if (p) p.visible = cfg.juv; });
    }
    if (rig.spec.adultParts) {
      rig.spec.adultParts.forEach((p) => { if (p) p.visible = cfg.adult; });
    }
    if (rig.apexAura) {
      rig.apexAura.visible = cfg.aura;
    }
  }

  function getMouthWorldPosition(rig, outVec) {
    rig.root.updateMatrixWorld(true);
    const v = outVec || new THREE.Vector3();
    if (rig.spec.mouthAnchor) {
      return rig.spec.mouthAnchor.getWorldPosition(v);
    }
    return rig.root.getWorldPosition(v).add(new THREE.Vector3(0, 6, 0));
  }

  global.BeastModels = { createBeastRig, applyStageVisual, getMouthWorldPosition, STAGE_VISUALS };
})(window);
