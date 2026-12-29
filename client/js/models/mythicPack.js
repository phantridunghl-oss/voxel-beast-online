/* Faithful ports of Golem, Hydra, Eastern Dragon (Thanh Long), and Phoenix */
(function (global) {
  const { createPart } = global.VoxelBuilder;

  function buildGolem(root) {
    const B = 0x707875, D = 0x3b403d, Tr = 0x56a35e, Cr = 0x48e5ff;
    const hips = new THREE.Group(); root.add(hips);
    const glowList = [];
    const juvParts = [], adultParts = [];

    const torso = createPart(hips, 0, 12, 0, ({ box, s, map }) => {
      s(-4, 4, 9, 13, 4, D);
      s(-5, 5, 14, 22, 6, B);
      for (let y = 16; y <= 20; y++) for (let z = -2; z <= 2; z++) { map.delete('5,' + y + ',' + z); map.delete('4,' + y + ',' + z); }
      for (const e of [-1, 1]) {
        box(-4, 4, 23, 23, 4 * e, 6 * e, Tr);
        box(-3, 3, 23, 24, 5 * e, 6 * e, Tr);
      }
      s(-5, -4, 16, 21, 3, D);
    });

    const coreMat = new THREE.MeshBasicMaterial({ color: Cr });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), coreMat);
    core.position.set(4.5, 6, 0);
    torso.add(core);
    glowList.push({ mat: coreMat, baseHex: Cr });

    const head = createPart(torso, 1, 23, 0, ({ box, s }) => {
      s(-2, 4, 23, 28, 3, B); s(-1, 3, 29, 29, 2, Tr);
      for (const e of [-1, 1]) { box(4, 4, 26, 26, 2 * e, 2 * e, Cr); box(4, 4, 27, 27, 1 * e, 2 * e, D); }
    }, { glowColors: [Cr], glowList });

    // Crystal shoulder spikes grow at Stage 2 & Stage 3
    const shoulderTrim = createPart(torso, 0, 23, 0, ({ box }) => {
      for (const e of [-1, 1]) {
        box(-2, 1, 24, 26, 5 * e, 5 * e, D);
        box(0, 0, 27, 27, 5 * e, 5 * e, Cr);
      }
    }, { glowColors: [Cr], glowList });
    const crownCrystal = createPart(head, 1, 29, 0, ({ box }) => {
      box(0, 2, 30, 32, 0, 0, Cr);
      for (const e of [-1, 1]) box(-1, 1, 29, 30, 2 * e, 2 * e, Cr);
    }, { glowColors: [Cr], glowList });
    juvParts.push(shoulderTrim);
    adultParts.push(crownCrystal);

    const arms = [-1, 1].map((e) => {
      const arm = createPart(torso, 0, 20, 8 * e, ({ box }) => {
        const b = (x0, x1, y0, y1, a, d, c) => box(x0, x1, y0, y1, Math.min(a * e, d * e), Math.max(a * e, d * e), c);
        b(-3, 3, 17, 22, 7, 10, B); b(-2, 2, 23, 23, 7, 10, Tr);
        b(-2, 3, 11, 16, 7, 10, D);
        b(-3, 4, 4, 10, 7, 11, B); b(4, 4, 5, 9, 8, 10, Tr);
      });
      return arm;
    });

    const legs = [-1, 1].map((e) => createPart(hips, 0, 9, 4 * e, ({ box }) => {
      const b = (x0, x1, y0, y1, a, d, c) => box(x0, x1, y0, y1, Math.min(a * e, d * e), Math.max(a * e, d * e), c);
      b(-3, 3, 4, 9, 2, 6, B); b(-3, 4, 0, 3, 2, 6, D); b(4, 4, 0, 1, 3, 5, Tr);
    }));

    const mouthAnchor = new THREE.Object3D();
    mouthAnchor.position.set(5, 2, 0);
    head.add(mouthAnchor);

    return {
      kind: 'golem',
      hips, torso, head, jaw: null, core, mouthAnchor,
      juvParts, adultParts, glowList,
      arms, legs,
      needsAxisFlip: true,
      ringRadius: 9.0,
      fly: false
    };
  }

  function buildHydra(root) {
    const B = 0x2e4d45, D = 0x1b302b, Be = 0xbcc79b, W = 0xfff6dc, K = 0x121414, R = 0x7a1f24, P = 0xd9646a;
    const HEAD_CFG = [
      { z: -4, body: 0x3f6e33, crest: 0xb5ff4d, eye: 0xd9ff66 },
      { z: 0, body: 0x8f2d24, crest: 0xff961f, eye: 0xffd23f },
      { z: 4, body: 0x295980, crest: 0x7ceeff, eye: 0xbff5ff }
    ];
    const hips = new THREE.Group(); root.add(hips);
    const glowList = [];
    const juvParts = [], adultParts = [];

    const torso = createPart(hips, 0, 10, 0, ({ box, s }) => {
      s(-8, 6, 7, 14, 4, B); s(-6, 6, 15, 15, 3, B); s(-7, 6, 6, 8, 3, Be);
      for (let x = -6; x <= 4; x += 2) box(x, x, 16, 16, 0, 0, D);
    });

    const heads3 = HEAD_CFG.map((cfg, idx) => {
      const z0 = Math.round(cfg.z), HB = cfg.body, HC = cfg.crest, HE = cfg.eye;
      const n1 = createPart(torso, 6, 13 + (idx === 1 ? 2 : 0), z0, ({ box }) => {
        box(5, 9, 12, 16, z0 - 1, z0 + 1, B); box(7, 10, 16, 19, z0 - 1, z0 + 1, HB);
        box(6, 8, 12, 13, z0, z0, Be); box(7, 7, 17, 17, z0, z0, HC);
      }, { glowColors: [HC], glowList });
      n1.rotation.x = idx === 0 ? -0.24 : (idx === 2 ? 0.24 : 0);
      const n2 = createPart(n1, 9, 19, z0, ({ box }) => {
        box(8, 11, 19, 23, z0 - 1, z0 + 1, HB); box(10, 13, 22, 25, z0 - 1, z0 + 1, HB);
        box(9, 10, 24, 25, z0, z0, HC);
      }, { glowColors: [HC], glowList });
      const head = createPart(n2, 12, 24, z0, ({ box }) => {
        box(11, 15, 23, 27, z0 - 2, z0 + 2, HB); box(16, 20, 23, 25, z0 - 1, z0 + 1, HB); box(13, 15, 22, 22, z0 - 1, z0 + 1, R);
        for (const e of [-1, 1]) {
          box(14, 14, 25, 25, z0 + 2 * e, z0 + 2 * e, HE); box(15, 15, 25, 25, z0 + 2 * e, z0 + 2 * e, K);
          box(20, 20, 25, 25, z0 + e, z0 + e, K);
          for (const x of [16, 18, 20]) box(x, x, 22, 22, z0 + e, z0 + e, W);
        }
      }, { glowColors: [HE], glowList });
      const horns = createPart(head, 12, 27, z0, ({ box }) => {
        for (const e of [-1, 1]) {
          box(11, 13, 28, 30, z0 + 2 * e, z0 + 2 * e, HC);
          box(9, 10, 29, 31, z0 + 2 * e, z0 + 2 * e, W);
        }
        if (idx === 1) box(12, 16, 28, 29, z0, z0, HC);
      }, { glowColors: [HC], glowList });
      const jaw = createPart(head, 13, 22, z0, ({ box }) => {
        box(13, 19, 21, 21, z0 - 1, z0 + 1, HB); box(13, 18, 20, 20, z0 - 1, z0 + 1, Be); box(14, 18, 22, 22, z0, z0, P);
        for (const e of [-1, 1]) for (const x of [16, 18]) box(x, x, 22, 22, z0 + e, z0 + e, W);
      });
      // Center head always present; side heads sprout at Stage 2, elemental horns at Stage 3
      if (idx !== 1) juvParts.push(n1);
      adultParts.push(horns);
      return { n1, n2, head, jaw, cfg };
    });

    const t1 = createPart(torso, -8, 10, 0, ({ box, s }) => { s(-13, -9, 8, 12, 2, B); box(-11, -11, 13, 13, 0, 0, D); });
    const t2 = createPart(t1, -13, 10, 0, ({ box, s }) => { s(-19, -14, 9, 11, 1, B); box(-16, -16, 12, 12, 0, 0, D); });
    const t3 = createPart(t2, -19, 10, 0, ({ s }) => s(-25, -20, 9, 10, 0, D));
    juvParts.push(t2);

    const legs = [];
    for (const [lx, ly, si] of [[4, 7, 0], [4, 7, 1], [-6, 8, 0], [-6, 8, 1]]) {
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
    mouthAnchor.position.set(9, -2, 0);
    heads3[1].head.add(mouthAnchor);

    return {
      kind: 'hydra',
      hips, torso, head: heads3[1].head, jaw: heads3[1].jaw, heads3, mouthAnchor,
      juvParts, adultParts, glowList,
      legs, tailSegs: [t1, t2, t3],
      needsAxisFlip: true,
      ringRadius: 9.2,
      fly: false
    };
  }

  function buildDragon(root) {
    // Already built along +Z!
    const B = 0x1f8f72, Dk = 0x0f4d40, Be = 0xf0cf6b, Mn = 0x66ffd6, Hn = 0xfff0b3, Pearl = 0x7effdf;
    const W = 0xfff6dc, Y = 0xffd23f, K = 0x111316, R = 0x7a1f24, P = 0xd9646a;
    const wrap = new THREE.Group(); root.add(wrap);
    const segs = [];
    const glowList = [];
    const juvParts = [], adultParts = [];

    const headGrp = new THREE.Group();
    const skull = createPart(headGrp, 0, 0, 0, ({ box }) => {
      box(-2, 2, -1, 2, -2, 1, B); box(-2, 2, 0, 2, 2, 5, B); box(-1, 1, 0, 1, 6, 7, B);
      box(-1, 1, -1, -1, 2, 4, R);
      for (const e of [-1, 1]) {
        box(2 * e, 2 * e, 1, 1, 2, 2, Y); box(2 * e, 2 * e, 1, 1, 3, 3, K);
        box(2 * e, 2 * e, 2, 2, 1, 3, Dk); box(e, e, 2, 2, 6, 6, Dk);
        box(e, e, -1, -1, 4, 4, W); box(e, e, -1, -1, 6, 6, W);
      }
      box(-2, 2, 2, 3, -3, -2, Mn); box(-1, 1, 3, 4, -2, -1, Mn);
    }, { glowColors: [Y, Mn], glowList });

    // Antlers & whiskers grow at Stage 2
    const antlers = createPart(headGrp, 0, 0, 0, ({ box }) => {
      for (const e of [-1, 1]) {
        box(2 * e, 2 * e, 3, 4, -1, -1, Hn); box(2 * e, 2 * e, 5, 6, -2, -2, Hn);
        box(3 * e, 3 * e, 6, 7, -3, -3, Hn); box(2 * e, 2 * e, 5, 6, 0, 0, Hn);
        box(2 * e, 3 * e, 0, 0, 6, 6, Mn); box(4 * e, 5 * e, -1, 0, 5, 5, Mn); box(6 * e, 6 * e, -1, -1, 3, 4, Mn);
      }
    }, { glowColors: [Mn], glowList });
    juvParts.push(antlers);

    const jaw = createPart(headGrp, 0, 0, 1, ({ box }) => {
      box(-1, 1, -2, -1, 1, 6, B); box(-1, 1, -2, -2, 2, 5, Be); box(0, 0, -1, -1, 2, 5, P);
      for (const e of [-1, 1]) box(e, e, 0, 0, 5, 5, W);
    });
    wrap.add(headGrp);
    segs.push(headGrp);

    const legs = [];
    const SEG_COUNT = 12;
    for (let i = 1; i < SEG_COUNT; i++) {
      const sg = new THREE.Group();
      const isTip = i === SEG_COUNT - 1;
      const rad = isTip ? 0 : (i >= 9 ? 1 : (i <= 2 ? 1 : 2));
      createPart(sg, 0, 0, 0, ({ box }) => {
        if (isTip) {
          box(-1, 1, -1, 1, -1, 1, B); box(-2, 2, 0, 2, -4, -1, Mn); box(-1, 1, 1, 3, -5, -2, Hn);
        } else {
          box(-rad, rad, -rad + 1, rad - 1, -2, 2, B);
          if (rad >= 2) box(-1, 1, -2, -1, -2, 2, Be);
          else box(0, 0, -1, -1, -2, 2, Be);
          box(0, 0, rad, rad + (i % 2 === 0 ? 1 : 0), -1, 1, i % 2 === 0 ? Mn : Dk);
        }
      }, { glowColors: [Mn], glowList });

      if (i === 3 || i === 7) {
        for (const e of [-1, 1]) {
          const leg = createPart(sg, 0, 0, 0, ({ box }) => {
            box(2 * e, 3 * e, -2, -1, -1, 1, B); box(3 * e, 4 * e, -4, -2, 0, 1, Dk);
            box(3 * e, 4 * e, -5, -4, 1, 2, B); box(3 * e, 3 * e, -5, -5, 3, 3, W); box(4 * e, 4 * e, -5, -5, 3, 3, W);
          });
          legs.push(leg);
        }
      }
      sg.position.set(0, 0, -i * 3.2);
      wrap.add(sg);
      segs.push(sg);
      if (i >= 6 && i <= 8) juvParts.push(sg);
      if (i >= 9) adultParts.push(sg);
    }

    // Glowing Long Châu floats in front of mouth at Stage 3+
    const pearlMat = new THREE.MeshBasicMaterial({ color: Pearl });
    const pearl = new THREE.Mesh(new THREE.OctahedronGeometry(2.3, 1), pearlMat);
    pearl.position.set(0, 2.5, 13.5);
    wrap.add(pearl);
    adultParts.push(pearl);
    glowList.push({ mat: pearlMat, baseHex: Pearl });

    const mouthAnchor = new THREE.Object3D();
    mouthAnchor.position.set(0, 0, 8);
    headGrp.add(mouthAnchor);

    return {
      kind: 'dragon',
      hips: wrap, torso: segs[1], head: headGrp, jaw, segs, pearl, mouthAnchor,
      juvParts, adultParts, glowList,
      needsAxisFlip: false,
      ringRadius: 8.0,
      fly: true
    };
  }

  function buildPhoenix(root) {
    const B = 0xcf2b1d, Dk = 0x781410, Md = 0xff7b1a, Tp = 0xffe047, Bk = 0xffc21f, Ey = 0xfff6a8, W = 0xffffff, K = 0x111014;
    const hips = new THREE.Group(); hips.position.y = 14; root.add(hips);
    const glowList = [];
    const juvParts = [], adultParts = [];

    const torso = createPart(hips, 0, 0, 0, ({ s }) => {
      s(-5, 5, -2, 2, 2, B); s(-3, 5, -3, -2, 1, Md); s(2, 6, -1, 2, 2, Md); s(-6, -5, -1, 1, 1, Dk);
    });
    const neck = createPart(torso, 5, 1, 0, ({ s }) => {
      s(5, 7, 0, 3, 1, B); s(6, 8, 3, 6, 1, Md); s(7, 8, 6, 8, 1, B);
    });
    const head = createPart(neck, 8, 8, 0, ({ box, s }) => {
      s(7, 11, 7, 10, 1, B); s(12, 14, 8, 9, 0, Bk); box(15, 15, 7, 8, 0, 0, Bk);
      for (const e of [-1, 1]) { box(10, 10, 9, 9, e, e, Ey); box(11, 11, 9, 9, e, e, K); }
    }, { glowColors: [Ey], glowList });
    const crest = createPart(head, 8, 10, 0, ({ box }) => {
      box(5, 7, 11, 11, 0, 0, Tp); box(3, 5, 12, 12, 0, 0, Tp); box(1, 2, 12, 12, 0, 0, W);
      for (const e of [-1, 1]) { box(6, 7, 10, 11, e, e, Md); box(4, 5, 11, 11, e, e, Tp); }
    }, { glowColors: [Tp], glowList });
    juvParts.push(crest);

    const jaw = createPart(head, 11, 7, 0, ({ box }) => box(11, 13, 7, 7, 0, 0, Bk));

    const plumes = [];
    [-2, 0, 2].forEach((pz, pi) => {
      const lenOff = pi === 1 ? 2 : 0;
      const p1 = createPart(torso, -5, 0, pz, ({ box }) => box(-10 - lenOff, -6, 0, 0, pz, pz, B));
      const p2 = createPart(p1, -10 - lenOff, 0, pz, ({ box }) => box(-15 - lenOff, -11 - lenOff, 0, 0, pz, pz, Md));
      const p3 = createPart(p2, -15 - lenOff, 0, pz, ({ box }) => box(-20 - lenOff, -16 - lenOff, 0, 0, pz, pz, Tp), { glowColors: [Tp], glowList });
      const p4 = createPart(p3, -20 - lenOff, 0, pz, ({ box }) => {
        box(-24 - lenOff, -21 - lenOff, 0, 0, pz - 1, pz + 1, Tp);
        box(-25 - lenOff, -24 - lenOff, 0, 0, pz, pz, W);
      }, { glowColors: [Tp, W], glowList });
      juvParts.push(p2);
      adultParts.push(p4);
      plumes.push(p1);
    });

    const legs = [-1, 1].map((e) => createPart(torso, -1, -2, 2 * e, ({ box }) => {
      box(-2, 0, -4, -2, 2 * e, 2 * e, Dk); box(-1, 0, -6, -5, 2 * e, 2 * e, Bk);
      box(1, 2, -6, -6, 2 * e, 2 * e, Bk); box(-2, -2, -6, -6, 2 * e, 2 * e, Bk);
    }));

    const wings = [-1, 1].map((e) => {
      const seg = (par, len, kind, zStart) => createPart(par, 2, 1, zStart, ({ box }) => {
        for (let z = 0; z <= len; z++) {
          const u = z / len;
          const lead = kind === 2 ? 2 - Math.round(u * 6) : 2;
          const back = kind === 2 ? Math.round(-8 + u * 5) + (z % 2 ? 1 : 0) : (-4 - (kind ? Math.round(u * 4) : 0) + (z % 2 ? 1 : 0));
          for (let x = back; x <= lead; x++) {
            const c = x >= lead - 1 ? B : (x <= back + 1 ? (kind === 2 ? Tp : Md) : (x <= back + 3 ? Md : B));
            box(x, x, 1, 1, zStart + z * e, zStart + z * e, c);
          }
          if (kind === 2 && z >= len - 2) box(back, lead, 1, 1, zStart + z * e, zStart + z * e, W);
        }
      }, { glowColors: kind === 2 ? [Tp] : [], glowList });
      const a1 = seg(torso, 6, 0, 2 * e);
      const a2 = seg(a1, 8, 1, 8 * e);
      const a3 = seg(a2, 13, 2, 16 * e);
      juvParts.push(a2);
      adultParts.push(a3);
      return [a1, a2, a3, e];
    });

    const mouthAnchor = new THREE.Object3D();
    mouthAnchor.position.set(8, 0, 0);
    head.add(mouthAnchor);

    return {
      kind: 'phoenix',
      hips, torso, neck, head, jaw, mouthAnchor,
      juvParts, adultParts, glowList,
      plumes, flyLegs: legs, wings,
      needsAxisFlip: true,
      ringRadius: 7.5,
      fly: true
    };
  }

  global.MythicModels = { buildGolem, buildHydra, buildDragon, buildPhoenix };
})(window);
