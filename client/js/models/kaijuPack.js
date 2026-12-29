/* Faithful ports of Godzilla (+ Burning Boss variant), T-Rex, Spinosaurus, and Triceratops */
(function (global) {
  const { createPart, createGlowVoxelBox } = global.VoxelBuilder;

  function addDorsalFin(parent, x, y, h, w, finOffHex, finOnHex, finsList) {
    const voxels = [];
    for (let j = 0; j < h; j++) {
      voxels.push([0, j, 0]);
      if (j < h - 1) voxels.push([-1, j, 0]);
      if (w > 0 && j < h - 2) { voxels.push([0, j, w]); voxels.push([0, j, -w]); }
    }
    const { g, mat } = createGlowVoxelBox(parent, x, y, 0, voxels, finOffHex);
    finsList.push({ g, mat, offHex: finOffHex, onHex: finOnHex });
    return g;
  }

  function buildGodzilla(root, variant) {
    const isBurning = variant === 'burning';
    const B = isBurning ? 0x2b1d1c : 0x2f3945;
    const D = isBurning ? 0x170d0c : 0x1b222b;
    const Be = isBurning ? 0xe85a1c : 0x596675;
    const E = isBurning ? 0xffe45e : 0x7ae8ff;
    const finOff = isBurning ? 0x521d16 : 0x29384a;
    const finOn = isBurning ? 0xff6a1f : 0x38d9ff;
    const W = 0xfff6dc, R = 0x7a1f24, P = 0xd9646a, K = 0x111014;

    const hips = new THREE.Group(); root.add(hips);
    const fins = [];
    const glowList = [];
    const juvParts = [], adultParts = [];

    const torso = createPart(hips, 0, 12, 0, ({ box, s }) => {
      s(-5, 5, 9, 17, 4, B); s(-4, 6, 18, 22, 3, B); s(3, 7, 22, 25, 2, B);
      s(-3, 6, 10, 16, 2, Be); s(2, 6, 17, 21, 2, Be);
      if (isBurning) { for (let y = 11; y <= 20; y += 3) s(5, 6, y, y, 2, 0xffa61f); }
      s(-6, -4, 11, 16, 3, D);
    }, { glowColors: isBurning ? [0xffa61f] : [], glowList });

    const head = createPart(torso, 6, 25, 0, ({ box, s }) => {
      s(4, 9, 24, 28, 2, B); s(8, 14, 25, 28, 2, B); s(14, 15, 25, 27, 1, B); s(7, 12, 24, 24, 1, R);
      for (const z of [-1, 1]) for (const x of [10, 12, 14]) box(x, x, 24, 24, z, z, W);
      for (const e of [-1, 1]) {
        box(9, 10, 27, 27, 2 * e, 2 * e, E); box(8, 11, 28, 28, 2 * e, 2 * e, D);
        box(15, 15, 27, 27, e, e, K); box(5, 6, 28, 29, e, e, D);
      }
    }, { glowColors: [E], glowList });

    const jaw = createPart(head, 7, 23, 0, ({ box, s }) => {
      s(7, 14, 22, 23, 2, B); s(8, 13, 21, 21, 1, Be); s(9, 13, 23, 23, 1, P);
      for (const z of [-1, 1]) for (const x of [10, 12]) box(x, x, 23, 23, z, z, W);
    });

    // Dorsal fins: juvenile grows inner medium fins, adult adds large jagged glowing outer fins
    juvParts.push(addDorsalFin(torso, -5, 16, 4, 0, finOff, finOn, fins));
    juvParts.push(addDorsalFin(torso, -4, 20, 4, 0, finOff, finOn, fins));
    adultParts.push(addDorsalFin(torso, -5, 12, 7, 2, finOff, finOn, fins));
    adultParts.push(addDorsalFin(torso, -4, 17, 6, 2, finOff, finOn, fins));
    adultParts.push(addDorsalFin(torso, 0, 22, 5, 1, finOff, finOn, fins));

    // Tail 4 segments (t1..t2 base, t3..t4 grow on juvenile/adult)
    const t1 = createPart(torso, -5, 10, 0, ({ s }) => s(-11, -6, 6, 12, 3, B));
    const t2 = createPart(t1, -11, 9, 0, ({ s }) => s(-17, -12, 5, 10, 2, B));
    const t3 = createPart(t2, -17, 8, 0, ({ s }) => s(-23, -18, 4, 8, 2, D));
    const t4 = createPart(t3, -23, 6, 0, ({ s }) => s(-30, -24, 4, 7, 1, D));
    juvParts.push(t2);
    adultParts.push(t4);
    juvParts.push(addDorsalFin(t1, -8, 12, 4, 0, finOff, finOn, fins));
    juvParts.push(addDorsalFin(t2, -14, 10, 3, 0, finOff, finOn, fins));

    const legs = [], arms = [];
    for (const e of [-1, 1]) {
      const b = (box, x0, x1, y0, y1, a, d, c) => box(x0, x1, y0, y1, Math.min(a * e, d * e), Math.max(a * e, d * e), c);
      const th = createPart(hips, -1, 12, 0, ({ box }) => b(box, -5, 2, 7, 14, 3, 6, B));
      const sh = createPart(th, 0, 7, 0, ({ box }) => { b(box, -3, 2, 3, 7, 3, 5, B); b(box, -3, 1, 2, 4, 3, 5, D); });
      const ft = createPart(sh, 0, 2, 0, ({ box }) => {
        b(box, -3, 4, 0, 2, 3, 6, B);
        b(box, 5, 5, 0, 0, 3, 3, W); b(box, 5, 5, 0, 0, 4, 4, W); b(box, 5, 5, 0, 0, 6, 6, W);
      });
      legs.push([th, sh, ft]);

      const arm = createPart(torso, 5, 19, 0, ({ box }) => {
        b(box, 4, 7, 16, 20, 4, 5, B); b(box, 6, 10, 14, 17, 4, 5, D);
        b(box, 11, 11, 14, 14, 4, 4, W); b(box, 11, 11, 15, 15, 5, 5, W); b(box, 11, 11, 14, 14, 5, 5, W);
      });
      arms.push(arm);
    }

    // Exact mouth anchor from reference model: head.localToWorld(V(10.5, -1, 0))
    const mouthAnchor = new THREE.Object3D();
    mouthAnchor.position.set(10.5, -1, 0);
    head.add(mouthAnchor);

    return {
      kind: 'godzilla',
      hips, torso, head, jaw, mouthAnchor,
      juvParts, adultParts, glowList,
      legs, arms, tailSegs: [t1, t2, t3, t4],
      fins, finOffHex: finOff, finOnHex: finOn,
      needsAxisFlip: true,
      ringRadius: 8.5,
      fly: false
    };
  }

  function buildTrex(root) {
    const G = 0x4f8a3c, D = 0x2f5a2a, C = 0xd8c98a, W = 0xfff6dc, R = 0x7a1f24, P = 0xd9646a, Y = 0xffc21f, K = 0x14100c;
    const hips = new THREE.Group(); root.add(hips);
    const glowList = [];
    const juvParts = [], adultParts = [];

    const torso = createPart(hips, 0, 12, 0, ({ s }) => {
      s(-6, 5, 10, 17, 3, G); s(-5, -1, 18, 18, 2, G); s(-4, 6, 9, 11, 2, C); s(4, 8, 13, 19, 2, G); s(7, 9, 14, 16, 1, C);
    }, { spikes: true, spikeSrc: G, spikeColor: D });

    const head = createPart(torso, 7, 19, 0, ({ box, s }) => {
      s(6, 9, 17, 22, 2, G); s(8, 17, 20, 24, 3, G); s(18, 19, 20, 23, 2, G); s(9, 10, 18, 19, 2, R);
      for (const z of [-2, 2]) for (const x of [12, 14, 16, 18]) box(x, x, 19, 19, z, z, W);
      for (const e of [-1, 1]) {
        box(12, 13, 22, 22, 3 * e, 3 * e, Y); box(13, 13, 22, 22, 3 * e, 3 * e, K);
        box(11, 14, 23, 23, 3 * e, 3 * e, D); box(19, 19, 23, 23, e, e, K);
      }
    }, { spikes: true, spikeSrc: G, spikeColor: D, glowColors: [Y], glowList });

    const jaw = createPart(head, 9, 18, 0, ({ box, s }) => {
      s(9, 17, 17, 17, 2, G); s(9, 17, 16, 16, 2, C); s(11, 15, 18, 18, 1, P);
      for (const x of [13, 15, 17]) for (const z of [-2, 2]) box(x, x, 18, 18, z, z, W);
    });

    // Adult spine crest armor
    const crest = createPart(torso, 0, 19, 0, ({ box }) => {
      for (let x = -5; x <= 6; x += 2) box(x, x, 19, 21, 0, 0, 0xffbe2e);
    }, { glowColors: [0xffbe2e], glowList });
    adultParts.push(crest);

    const t1 = createPart(torso, -6, 14, 0, ({ s }) => s(-10, -7, 12, 16, 2, G), { spikes: true, spikeSrc: G, spikeColor: D });
    const t2 = createPart(t1, -10, 14, 0, ({ s }) => { s(-14, -11, 13, 16, 1, G); s(-18, -15, 14, 16, 1, G); }, { spikes: true, spikeSrc: G, spikeColor: D });
    const t3 = createPart(t2, -18, 15, 0, ({ s }) => s(-23, -19, 15, 16, 0, G), { spikes: true, spikeSrc: G, spikeColor: D });
    juvParts.push(t2);

    const legs = [], arms = [];
    for (const e of [-1, 1]) {
      const b = (box, x0, x1, y0, y1, a, d, c) => box(x0, x1, y0, y1, Math.min(a * e, d * e), Math.max(a * e, d * e), c);
      const th = createPart(hips, -1, 12, 0, ({ box }) => b(box, -4, 1, 8, 14, 3, 5, G));
      const sh = createPart(th, 0, 8, 0, ({ box }) => { b(box, -2, 2, 5, 7, 3, 4, G); b(box, -3, 0, 2, 4, 3, 4, G); });
      const ft = createPart(sh, -1, 2, 0, ({ box }) => { b(box, -3, 3, 0, 1, 3, 5, G); b(box, 4, 4, 0, 0, 3, 3, W); b(box, 4, 4, 0, 0, 5, 5, W); });
      legs.push([th, sh, ft]);
      arms.push(createPart(torso, 5, 12, 0, ({ box }) => { b(box, 5, 6, 11, 13, 4, 4, G); b(box, 7, 8, 11, 11, 4, 4, G); b(box, 9, 9, 11, 11, 4, 4, W); b(box, 8, 8, 10, 10, 4, 4, W); }));
    }

    const mouthAnchor = new THREE.Object3D();
    mouthAnchor.position.set(11, -1, 0);
    head.add(mouthAnchor);

    return {
      kind: 'trex',
      hips, torso, head, jaw, mouthAnchor,
      juvParts, adultParts, glowList,
      legs, arms, tailSegs: [t1, t2, t3],
      needsAxisFlip: true,
      ringRadius: 8.2,
      fly: false
    };
  }

  function buildSpinosaurus(root) {
    const B = 0x265e61, D = 0x16393d, Be = 0xd8cda0, SA = 0xd95626, SB = 0xf2a138, W = 0xfff6dc, Y = 0xffc21f, K = 0x111416, R = 0x7a1f24, P = 0xd9646a;
    const hips = new THREE.Group(); root.add(hips);
    const glowList = [];
    const juvParts = [], adultParts = [];

    const torso = createPart(hips, 0, 12, 0, ({ s }) => {
      s(-7, 7, 9, 16, 3, B); s(-6, 7, 8, 10, 2, Be); s(-5, 6, 17, 17, 2, D);
    });

    // Iconic tall dorsal sail grows across Stage 2 (lower) and Stage 3 (full tall sail)
    const sailLow = createPart(torso, 0, 17, 0, ({ box }) => {
      for (let x = -6; x <= 6; x++) {
        const h = Math.round(4 - Math.abs(x) * 0.28);
        box(x, x, 18, 18 + h, 0, 0, Math.abs(x) % 2 === 0 ? SA : D);
      }
    });
    const sailHigh = createPart(torso, 0, 22, 0, ({ box }) => {
      for (let x = -5; x <= 5; x++) {
        const h = Math.round(5 - Math.abs(x) * 0.45);
        box(x, x, 22, 22 + h, 0, 0, Math.abs(x) % 2 === 0 ? SB : SA);
      }
    }, { glowColors: [SB], glowList });
    juvParts.push(sailLow);
    adultParts.push(sailHigh);

    const neck = createPart(torso, 8, 17, 0, ({ box, s }) => {
      s(7, 11, 15, 20, 2, B); s(9, 12, 14, 16, 1, Be);
      box(8, 9, 21, 21, 0, 0, SA); box(10, 11, 21, 21, 0, 0, D);
    });
    const head = createPart(neck, 11, 20, 0, ({ box, s }) => {
      s(10, 14, 19, 23, 2, B); s(15, 23, 19, 21, 1, B); s(24, 25, 19, 20, 1, D);
      box(13, 16, 23, 24, 0, 0, SA);
      s(11, 14, 18, 18, 1, R);
      for (const z of [-1, 1]) {
        for (const x of [15, 17, 19, 21, 23]) box(x, x, 18, 18, z, z, W);
        box(13, 13, 22, 22, 2 * z, 2 * z, Y); box(14, 14, 22, 22, 2 * z, 2 * z, K);
        box(24, 24, 21, 21, z, z, K);
      }
    }, { glowColors: [Y], glowList });
    const jaw = createPart(head, 12, 18, 0, ({ box, s }) => {
      s(12, 23, 17, 17, 1, B); s(12, 22, 16, 16, 1, Be); s(14, 20, 18, 18, 0, P);
      for (const x of [16, 18, 20, 22]) for (const z of [-1, 1]) box(x, x, 18, 18, z, z, W);
    });

    const t1 = createPart(torso, -7, 13, 0, ({ box, s }) => { s(-12, -8, 11, 15, 2, B); box(-12, -8, 16, 18, 0, 0, D); box(-11, -9, 17, 19, 0, 0, SA); });
    const t2 = createPart(t1, -12, 13, 0, ({ box, s }) => { s(-18, -13, 11, 14, 1, B); box(-18, -13, 15, 18, 0, 0, D); box(-17, -14, 10, 10, 0, 0, D); });
    const t3 = createPart(t2, -18, 13, 0, ({ box, s }) => { s(-24, -19, 12, 14, 1, B); box(-24, -19, 15, 17, 0, 0, SA); box(-23, -20, 10, 11, 0, 0, D); });
    const t4 = createPart(t3, -24, 13, 0, ({ box, s }) => { s(-30, -25, 12, 14, 0, D); box(-29, -26, 15, 16, 0, 0, SB); box(-28, -26, 11, 11, 0, 0, D); });
    juvParts.push(t2);
    adultParts.push(t4);

    const legs = [], arms = [];
    for (const e of [-1, 1]) {
      const b = (box, x0, x1, y0, y1, a, d, c) => box(x0, x1, y0, y1, Math.min(a * e, d * e), Math.max(a * e, d * e), c);
      const th = createPart(hips, -2, 12, 0, ({ box }) => b(box, -5, 1, 8, 14, 3, 5, B));
      const sh = createPart(th, -1, 8, 0, ({ box }) => { b(box, -3, 1, 5, 7, 3, 4, B); b(box, -3, 0, 2, 4, 3, 4, D); });
      const ft = createPart(sh, -1, 2, 0, ({ box }) => { b(box, -3, 3, 0, 1, 3, 5, B); b(box, 4, 4, 0, 0, 3, 3, W); b(box, 4, 4, 0, 0, 4, 4, W); b(box, 4, 4, 0, 0, 5, 5, W); });
      legs.push([th, sh, ft]);
      arms.push(createPart(torso, 6, 13, 0, ({ box }) => { b(box, 5, 8, 10, 13, 3, 4, B); b(box, 8, 11, 8, 10, 3, 4, D); b(box, 12, 12, 8, 9, 3, 4, W); }));
    }

    const mouthAnchor = new THREE.Object3D();
    mouthAnchor.position.set(14, -1, 0);
    head.add(mouthAnchor);

    return {
      kind: 'spinosaurus',
      hips, torso, neck, head, jaw, mouthAnchor,
      juvParts, adultParts, glowList,
      legs, arms, tailSegs: [t1, t2, t3, t4],
      needsAxisFlip: true,
      ringRadius: 8.6,
      fly: false
    };
  }

  function buildTriceratops(root) {
    const B = 0x9c6b3b, D = 0x633f1f, Be = 0xdcc592, A = 0xb84a2a, W = 0xfff6dc, Y = 0xffc21f, K = 0x16120e, P = 0xd9646a;
    const hips = new THREE.Group(); root.add(hips);
    const glowList = [];
    const juvParts = [], adultParts = [];

    const torso = createPart(hips, 0, 10, 0, ({ s }) => {
      s(-7, 6, 7, 14, 4, B); s(-5, 5, 15, 15, 3, B); s(-6, 6, 6, 8, 3, Be);
      for (let x = -5; x <= 5; x += 3) s(x, x, 14, 15, 2, D);
    });

    const head = createPart(torso, 6, 11, 0, ({ box, s }) => {
      s(6, 9, 9, 13, 3, B); s(10, 14, 9, 13, 2, B); s(15, 17, 9, 11, 1, D); s(15, 17, 8, 8, 1, B);
      for (const e of [-1, 1]) {
        box(12, 12, 12, 12, 3 * e, 3 * e, Y); box(13, 13, 12, 12, 3 * e, 3 * e, K);
      }
    }, { glowColors: [Y], glowList });

    // Frill & medium horns appear at Stage 2; crown spikes & long horns appear at Stage 3
    const frill = createPart(head, 7, 14, 0, ({ box, s }) => {
      s(7, 9, 12, 19, 5, B); s(8, 9, 13, 18, 4, A); s(7, 8, 14, 17, 3, D);
      box(15, 16, 12, 14, 0, 0, W);
      for (const e of [-1, 1]) box(10, 13, 14, 15, 2 * e, 2 * e, W);
    });
    const adultHorns = createPart(head, 9, 16, 0, ({ box }) => {
      for (let z = -5; z <= 5; z += 2) box(7, 8, 20, 20, z, z, W);
      for (let y = 13; y <= 18; y += 2) for (const e of [-1, 1]) box(7, 8, y, y, 6 * e, 6 * e, W);
      for (const e of [-1, 1]) { box(14, 18, 15, 15, 2 * e, 2 * e, W); box(19, 20, 16, 16, 2 * e, 2 * e, W); }
      box(16, 16, 15, 15, 0, 0, W);
    });
    juvParts.push(frill);
    adultParts.push(adultHorns);

    const jaw = createPart(head, 11, 9, 0, ({ s }) => {
      s(10, 15, 8, 9, 2, B); s(11, 14, 9, 9, 1, P);
    });

    const t1 = createPart(torso, -7, 10, 0, ({ s }) => s(-12, -8, 8, 12, 2, B));
    const t2 = createPart(t1, -12, 10, 0, ({ s }) => s(-17, -13, 9, 11, 1, B));
    const t3 = createPart(t2, -17, 10, 0, ({ s }) => s(-21, -18, 9, 10, 0, D));
    juvParts.push(t2);

    const legs = [];
    for (const [lx, ly, si] of [[4, 7, 0], [4, 7, 1], [-5, 7, 0], [-5, 7, 1]]) {
      const e = si ? 1 : -1;
      const up = createPart(hips, lx, ly, 0, ({ box }) => box(lx - 2, lx + 1, 4, ly + 1, Math.min(3 * e, 5 * e), Math.max(3 * e, 5 * e), B));
      const lo = createPart(up, lx, 4, 0, ({ box }) => {
        const b = (x0, x1, y0, y1, a, d, c) => box(x0, x1, y0, y1, Math.min(a * e, d * e), Math.max(a * e, d * e), c);
        b(lx - 1, lx + 1, 1, 3, 3, 5, B); b(lx - 1, lx + 2, 0, 1, 3, 5, D);
        b(lx + 2, lx + 2, 0, 0, 3, 3, W); b(lx + 2, lx + 2, 0, 0, 5, 5, W);
      });
      legs.push([up, lo]);
    }

    const mouthAnchor = new THREE.Object3D();
    mouthAnchor.position.set(12, 0, 0);
    head.add(mouthAnchor);

    return {
      kind: 'triceratops',
      hips, torso, head, jaw, mouthAnchor,
      juvParts, adultParts, glowList,
      legs, tailSegs: [t1, t2, t3],
      needsAxisFlip: true,
      ringRadius: 8.6,
      fly: false
    };
  }

  global.KaijuModels = { buildGodzilla, buildTrex, buildSpinosaurus, buildTriceratops };
})(window);
