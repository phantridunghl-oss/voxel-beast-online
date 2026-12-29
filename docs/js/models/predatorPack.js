/* Faithful ports of Scorpion, Wyvern, and Kraken (+ Ancient Kraken Boss variant) */
(function (global) {
  const { createPart } = global.VoxelBuilder;

  function buildScorpion(root) {
    const B = 0x2a1f26, D = 0x171016, A = 0xb83528, G = 0xd99b38, VCol = 0x8cff33, W = 0xfff6dc;
    const hips = new THREE.Group(); root.add(hips);
    const glowList = [];
    const juvParts = [], adultParts = [];

    const body = createPart(hips, 0, 6, 0, ({ box, s }) => {
      s(-8, 6, 4, 8, 4, B); s(-6, 5, 9, 9, 3, D); s(-7, 5, 3, 4, 3, D);
      for (let x = -6; x <= 4; x += 3) s(x, x, 9, 9, 3, A);
      s(7, 8, 5, 7, 2, D);
      for (const e of [-1, 1]) {
        box(8, 8, 7, 7, e, e, 0xff4526); box(7, 7, 7, 7, 2 * e, 2 * e, G);
        box(9, 10, 5, 5, e, e, G);
      }
    }, { glowColors: [0xff4526], glowList });

    // Dedicated head group for baby-stage oversized head scaling
    const head = createPart(body, 7, 6, 0, ({ box, s }) => {
      s(6, 9, 5, 8, 2, D);
      for (const e of [-1, 1]) {
        box(9, 9, 7, 7, e, e, 0xff4526);
        box(8, 8, 7, 7, 2 * e, 2 * e, G);
      }
    }, { glowColors: [0xff4526], glowList });

    // Stage 3 armor carapace ridge
    const armorPlates = createPart(body, 0, 9, 0, ({ s }) => {
      for (let x = -6; x <= 4; x += 3) s(x, x, 10, 11, 2, A);
      s(-5, 3, 10, 10, 1, G);
    });
    adultParts.push(armorPlates);

    const pincers = [-1, 1].map((e) => {
      const b = (box, x0, x1, y0, y1, a, d, c) => box(x0, x1, y0, y1, Math.min(a * e, d * e), Math.max(a * e, d * e), c);
      const arm = createPart(body, 6, 6, 4 * e, ({ box }) => {
        b(box, 6, 9, 5, 7, 4, 6, B); b(box, 9, 13, 5, 7, 5, 8, B); b(box, 10, 12, 8, 8, 6, 7, A);
        b(box, 13, 18, 4, 8, 6, 9, B); b(box, 14, 17, 8, 8, 7, 8, A); b(box, 19, 21, 5, 7, 7, 9, D); b(box, 22, 22, 6, 6, 8, 8, G);
      });
      const inner = createPart(arm, 14, 6, 6 * e, ({ box }) => {
        b(box, 14, 19, 5, 7, 4, 5, D); b(box, 20, 21, 6, 6, 5, 6, G);
      });
      const megaClaw = createPart(arm, 16, 6, 7 * e, ({ box }) => {
        b(box, 15, 22, 4, 9, 6, 10, A); b(box, 23, 24, 5, 8, 7, 9, G);
      });
      adultParts.push(megaClaw);
      return { arm, inner, e };
    });

    // Tail grows in Stage 2 (curved tail + venom stinger)
    const t1 = createPart(body, -8, 6, 0, ({ box, s }) => { s(-12, -8, 5, 8, 2, B); box(-10, -10, 9, 9, 0, 0, A); });
    const t2 = createPart(t1, -12, 6, 0, ({ box, s }) => { s(-16, -12, 5, 8, 2, B); box(-14, -14, 9, 9, 0, 0, A); });
    const t3 = createPart(t2, -16, 6, 0, ({ box, s }) => { s(-20, -16, 5, 7, 1, B); box(-18, -18, 8, 8, 0, 0, G); });
    const t4 = createPart(t3, -20, 6, 0, ({ box, s }) => { s(-24, -20, 5, 7, 1, B); box(-22, -22, 8, 8, 0, 0, A); });
    const t5 = createPart(t4, -24, 6, 0, ({ box, s }) => {
      s(-27, -24, 5, 7, 1, VCol); box(-28, -28, 5, 7, 0, 0, VCol);
      box(-29, -30, 6, 6, 0, 0, W); box(-31, -31, 5, 6, 0, 0, W);
    }, { glowColors: [VCol], glowList });
    juvParts.push(t1);
    const tailSegs = [t1, t2, t3, t4, t5];
    tailSegs.forEach((seg, i) => { seg.rotation.z = [0.65, 0.52, 0.48, 0.42, -0.5][i]; });

    const legs = [];
    const legX = [4, 1, -2, -5];
    for (let i = 0; i < 4; i++) {
      for (const e of [-1, 1]) {
        const x = legX[i];
        const leg = createPart(body, x, 5, 4 * e, ({ box }) => {
          const b = (x0, x1, y0, y1, a, d, c) => box(x0, x1, y0, y1, Math.min(a * e, d * e), Math.max(a * e, d * e), c);
          b(x, x, 5, 7, 4, 6, D); b(x, x, 6, 8, 7, 8, B); b(x, x, 3, 6, 9, 10, B); b(x, x, 0, 3, 10, 11, D); b(x, x, 0, 0, 12, 12, G);
        });
        legs.push({ g: leg, e, i, phase: (i + (e > 0 ? 1 : 0)) * Math.PI });
      }
    }

    const mouthAnchor = new THREE.Object3D();
    mouthAnchor.position.set(4, 0, 0);
    head.add(mouthAnchor);

    return {
      kind: 'scorpion',
      hips, torso: body, head, jaw: null, mouthAnchor,
      juvParts, adultParts, glowList,
      pincers, tailSegs, scorpLegs: legs,
      needsAxisFlip: true,
      ringRadius: 8.5,
      fly: false
    };
  }

  function buildWyvern(root) {
    const B = 0xb8352a, Dk = 0x5e1712, Mb = 0xff8a2a, Be = 0xf0b060, W = 0xfff6dc, R = 0x7a1f24, P = 0xd9646a, Y = 0xffc21f, K = 0x14100c;
    const hips = new THREE.Group(); hips.position.y = 14; root.add(hips);
    const glowList = [];
    const juvParts = [], adultParts = [];

    const torso = createPart(hips, 0, 0, 0, ({ box, s }) => {
      s(-5, 5, -2, 2, 2, B); s(-4, 5, -3, -3, 1, Be); s(-7, -6, -1, 1, 1, B);
      for (let x = -4; x <= 4; x += 2) box(x, x, 3, 4, 0, 0, Dk);
    });

    const neck = createPart(torso, 5, 1, 0, ({ box, s }) => {
      s(5, 8, -1, 2, 1, B); s(7, 10, 1, 4, 1, B); s(9, 11, 3, 6, 1, B); s(10, 12, 5, 7, 1, B);
      s(7, 10, 0, 0, 1, Be); s(9, 11, 2, 2, 1, Be);
      for (const [x, y] of [[6, 3], [8, 5], [9, 7]]) box(x, x, y, y, 0, 0, Dk);
    });

    const head = createPart(neck, 11, 6, 0, ({ box, s }) => {
      s(12, 15, 6, 8, 2, B); s(16, 20, 6, 7, 1, B); s(13, 18, 8, 8, 0, Dk); s(13, 15, 5, 5, 1, R);
      for (const e of [-1, 1]) {
        box(14, 14, 7, 7, 2 * e, 2 * e, Y); box(20, 20, 7, 7, e, e, K);
        for (const x of [16, 18, 20]) box(x, x, 5, 5, e, e, W);
        box(11, 12, 9, 9, e, e, Dk); box(8, 10, 10, 10, e, e, Dk);
      }
    }, { glowColors: [Y], glowList });

    const horns = createPart(head, 11, 6, 0, ({ box }) => {
      for (const e of [-1, 1]) {
        box(9, 10, 10, 12, 2 * e, 2 * e, Dk);
        box(6, 8, 12, 13, 2 * e, 2 * e, W);
      }
    });
    adultParts.push(horns);

    const jaw = createPart(head, 13, 5, 0, ({ box, s }) => {
      s(12, 15, 3, 4, 2, B); s(16, 19, 4, 4, 1, B); s(13, 18, 3, 3, 1, Be); s(14, 18, 5, 5, 0, P);
      for (const e of [-1, 1]) for (const x of [16, 18]) box(x, x, 5, 5, e, e, W);
    });

    const tail = createPart(torso, -5, 0, 0, ({ s }) => s(-11, -6, -1, 1, 1, B));
    const tip = createPart(tail, -11, 0, 0, ({ s }) => {
      s(-16, -12, 0, 1, 0, B); s(-20, -17, -1, 2, 0, Mb);
    }, { glowColors: [Mb], glowList });
    juvParts.push(tail);

    const legs = [-1, 1].map((e) => createPart(torso, -2, -1, 0, ({ box }) => {
      const b = (x0, x1, y0, y1, p, q, c) => box(x0, x1, y0, y1, Math.min(p * e, q * e), Math.max(p * e, q * e), c);
      b(-4, 0, -3, 0, 2, 4, B); b(-3, -2, -5, -4, 3, 3, B); b(-2, 1, -6, -6, 2, 4, B);
      for (const z of [2, 4]) b(2, 3, -6, -6, z, z, W);
    }));

    const wings = [-1, 1].map((e) => {
      const seg = (par, len, kind, pz) => createPart(par, 3, 1, pz, ({ box }) => {
        for (let z = 0; z <= len; z++) {
          const u = z / len;
          const lead = kind === 2 ? 3 - Math.round(u * 7) : 3;
          const back = kind === 2 ? Math.round(-7 + u * 4) + ((z % 4 === 2) ? 2 : 0) : -3 - (kind ? Math.round(u * 3) : 0) + (z % 4 === 2 ? 1 : 0);
          for (let x = back; x <= lead; x++) {
            const bone = x >= lead - 1 || (kind === 2 && (z === len >> 1) && x % 2 === 0);
            box(x, x, 1, 1, pz + z * e, pz + z * e, bone ? Dk : Mb);
          }
          if (kind < 2) box(2, 3, 0, 1, pz + z * e, pz + z * e, B);
        }
      });
      const w0 = seg(torso, 6, 0, 2 * e);
      const w1 = seg(w0, 7, 1, 8 * e);
      const w2 = seg(w1, 11, 2, 15 * e);
      juvParts.push(w0);
      adultParts.push(w2);
      return [w0, w1, w2, e];
    });

    const mouthAnchor = new THREE.Object3D();
    mouthAnchor.position.set(10, 0, 0);
    head.add(mouthAnchor);

    return {
      kind: 'wyvern',
      hips, torso, neck, head, jaw, mouthAnchor,
      juvParts, adultParts, glowList,
      tailSegs: [tail, tip], wings, flyLegs: legs,
      needsAxisFlip: true,
      ringRadius: 7.5,
      fly: true
    };
  }

  function buildKraken(root, variant) {
    const isAncient = variant === 'ancient';
    const B = isAncient ? 0x451230 : 0x7d203c;
    const D = isAncient ? 0x24081a : 0x4a1024;
    const S = isAncient ? 0xf29f8f : 0xf09d82;
    const G = isAncient ? 0x48ffe2 : 0x38d9c0;
    const Y = isAncient ? 0xffe44d : 0xffcc29;
    const K = 0x120d14;
    const hips = new THREE.Group(); root.add(hips);
    const glowList = [];
    const juvParts = [], adultParts = [];

    const head = createPart(hips, 0, 6, 0, ({ box, s }) => {
      s(-5, 5, 2, 9, 5, B); s(-6, 6, 9, 16, 5, B); s(-5, 5, 17, 21, 4, B); s(-3, 3, 22, 24, 3, D); s(-2, 2, 25, 25, 2, D);
      for (let y = 12; y <= 20; y += 4) { box(6, 6, y, y, -2, 2, G); box(-6, -6, y, y, -2, 2, G); }
      for (const e of [-1, 1]) {
        box(5, 6, 6, 8, 3 * e, 4 * e, Y); box(6, 6, 7, 7, 3 * e, 3 * e, K); box(5, 6, 9, 9, 2 * e, 4 * e, D);
      }
      box(5, 6, 3, 4, -1, 1, K);
    }, { glowColors: [G, Y], glowList });

    // Ear fins & glowing crown for Stage 2 / 3
    const earFins = createPart(head, 0, 14, 0, ({ box }) => {
      for (const e of [-1, 1]) {
        box(-3, 2, 18, 22, 6 * e, 7 * e, D); box(-2, 1, 19, 21, 8 * e, 9 * e, B);
      }
    });
    juvParts.push(earFins);

    const crownGlow = createPart(head, 0, 18, 0, ({ box }) => {
      box(-3, 3, 26, 27, -2, 2, D);
      box(0, 0, 27, 29, 0, 0, G);
      for (const e of [-1, 1]) box(-2, 2, 25, 27, 3 * e, 3 * e, G);
    }, { glowColors: [G], glowList });
    adultParts.push(crownGlow);

    const tentacles = [];
    for (let i = 0; i < 8; i++) {
      const pivot = new THREE.Group();
      const baseAng = i * (Math.PI / 4);
      pivot.rotation.y = baseAng;
      hips.add(pivot);
      const t0 = createPart(pivot, 5, 4, 0, ({ box }) => { box(5, 10, 3, 6, -1, 1, B); box(6, 9, 2, 2, -1, 1, S); });
      const t1 = createPart(t0, 10, 4, 0, ({ box }) => { box(10, 15, 3, 5, -1, 1, B); box(11, 14, 2, 2, 0, 0, S); box(12, 13, 6, 6, 0, 0, G); }, { glowColors: [G], glowList });
      const t2 = createPart(t1, 15, 4, 0, ({ box }) => { box(15, 20, 3, 5, 0, 0, B); box(16, 19, 2, 2, 0, 0, S); });
      const t3 = createPart(t2, 20, 4, 0, ({ box }) => { box(20, 24, 3, 4, 0, 0, D); box(21, 23, 2, 2, 0, 0, S); box(25, 25, 4, 4, 0, 0, G); }, { glowColors: [G], glowList });
      // Hatchling shows short stub arms; juvenile grows t1/t2; adult grows glowing tips t3
      juvParts.push(t1);
      adultParts.push(t3);
      tentacles.push({ pivot, segs: [t0, t1, t2, t3], baseAng, i });
    }

    const mouthAnchor = new THREE.Object3D();
    mouthAnchor.position.set(7, -1.5, 0);
    head.add(mouthAnchor);

    return {
      kind: 'kraken',
      hips, torso: head, head, jaw: null, mouthAnchor,
      juvParts, adultParts, glowList,
      tentacles,
      needsAxisFlip: true,
      ringRadius: 9.0,
      fly: false
    };
  }

  global.PredatorModels = { buildScorpion, buildWyvern, buildKraken };
})(window);
