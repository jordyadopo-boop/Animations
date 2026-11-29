// ================= « LE CHIFFRE » — Lionel (Mr A) — format « Dans cette ville, si tu… »
const P3 = new THREE.Vector3();
function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const W_ = TL.words;
// instant ou un mot est prononce (premier apres le repere)
const wordT = (cue, w) => (W_.find(x => x.start >= C[cue] && x.w.replace(/[.,!?]/g, '').toLowerCase() === w) ?? { start: C[cue] }).start;
const talkK = (t, spk) => { let k = 0; for (const l of TL.lines) if (l.speaker === spk) k = Math.max(k, win(t, l.start - 0.1, l.end + 0.15, 0.15, 0.2)); return k; };
const exprAt = (t, spk, def = 'neutral') => { for (const l of TL.lines) if (l.speaker === spk && t >= l.start && t < l.end + 0.2) return l.expr; return def; };

// ---------- le chiffre au-dessus des tetes
const CTX = {};
function counterTex(v, style) {
  const k = v + style; if (CTX[k]) return CTX[k];
  const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d');
  const dim = style === 'dim', glow = style === 'glow';
  if (glow) { g.shadowColor = '#ffe9a8'; g.shadowBlur = 40; }
  g.fillStyle = dim ? '#c9c6c0' : '#ffffff';
  g.beginPath(); g.roundRect(40, 30, 240, 180, 48); g.fill();
  g.shadowBlur = 0; g.lineWidth = 10; g.strokeStyle = dim ? '#8a8680' : (glow ? '#ffd56a' : '#1a1a1a'); g.stroke();
  g.fillStyle = dim ? '#6a6660' : '#141414'; g.font = `900 ${String(v).length > 2 ? 104 : 140}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(v), 160, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; CTX[k] = t; return t;
}
// changes : [[t0, v0], [t1, v1], ...] ; o.style(v) ; o.drop : instant ou le chiffre tombe du ciel
function counter(scene, who, changes, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.225), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  m.renderOrder = 10; scene.add(m);
  const hl = o.glow ? new THREE.PointLight(0xffe0a0, 0, 1.5, 1.5) : null; if (hl) scene.add(hl);
  return {
    m, update(t, cam) {
      let v = changes[0][1], tc = -99;
      for (const [ti, vi] of changes) if (t >= ti) { v = vi; tc = ti; }
      const style = o.style ? o.style(v, t) : 'n';
      m.material.map = counterTex(v, style); m.material.needsUpdate = true;
      const head = who.head ?? who; head.getWorldPosition(P3);
      const s = (o.scale ?? 1);
      m.position.copy(P3); m.position.y += (o.dy ?? 0.4) * s;
      const dt = t - tc;
      let k = 1;
      if (dt >= 0 && dt < 0.5 && tc > 0) { m.position.x += Math.sin(dt * 70) * 0.025 * (1 - dt / 0.5) * s; k = 1 + 0.4 * Math.exp(-dt * 7) * Math.abs(Math.sin(dt * 14)); }
      if (o.drop !== undefined) {
        const u = clamp((t - o.drop) / 0.45, 0, 1);
        m.visible = t > o.drop - 0.02;
        const b = u < 1 ? (1 - u) * (1 - u) * 1.6 : 0;
        m.position.y += b * s; if (u >= 1) k *= 1 + 0.25 * Math.exp(-(t - o.drop - 0.45) * 8) * Math.sin((t - o.drop - 0.45) * 22);
      } else m.visible = o.hide ? !o.hide(t) : true;
      m.scale.setScalar(k * s);
      m.quaternion.copy(cam.quaternion);
      if (hl) { hl.position.copy(m.position); hl.intensity = style === 'glow' ? 1.2 : 0; }
    }
  };
}

// ---------- personnages
function lionel() { return mrA(); }
function edmond() {
  const h = new Human({ skin: 0x4a2c1a, hair: 0xe8e4dc, hairStyle: 'bald', beard: 'full', beardColor: 0xe0dcd4, browColor: 0xe0dcd4, top: 0xc8642a, bottom: 0x4a443e, shortSleeve: true, shoes: 0x3a2a1a, seed: 7101 });
  // motif pagne sur la chemise
  const dots = M(0xf0c040);
  for (let i = 0; i < 6; i++) { const d = at(box(0.06, 0.06, 0.01, dots), -0.12 + (i % 3) * 0.12, 0.18 + Math.floor(i / 3) * 0.2, 0.123); h.spine.add(d); }
  const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 6), M(0x5a3a1a)); cane.position.set(0, -0.36, 0.03); h.hand.R.add(cane); h.cane = cane;
  return h;
}
function awa() {
  const h = new Human({ skin: 0x6a4028, hair: 0x2a5aa8, hairStyle: 'wrap', top: 0x9cc8e6, bottom: 0x9cc8e6, robe: 0x9cc8e6, robeL: 0.62, shoes: 0xf0f0f0, seed: 7202 });
  h.spine.add(at(box(0.1, 0.12, 0.02, M(0xffffff)), 0.1, 0.42, 0.125)); // badge
  return h;
}
const SKINS = [0x4a2c1a, 0x6a4028, 0x5a3420, 0x3a2416, 0x7a4a2a];
const TOPS = [0xe85a3a, 0x3a8ad8, 0xf0c040, 0x2a9a6a, 0xd84a8a, 0xf4ece0, 0x8a5ad8, 0xe8a03a];
function extra(i, o = {}) {
  return new Human({ skin: SKINS[i % 5], hair: 0x120c08, hairStyle: ['short', 'wrap', 'curly', 'bald', 'bun'][i % 5], top: TOPS[i % 8], bottom: [0x2a2a3a, 0x4a3a2a, 0x1a2a4a][i % 3], robe: i % 5 === 1 ? TOPS[(i + 3) % 8] : undefined, shortSleeve: i % 2 === 0, seed: 8000 + i, ...o });
}
function critter(s = 0.75) { const c = L.makeClaude(); c.g.scale.setScalar(s); return c; }
function bag() {
  const g = new THREE.Group(); g.add(at(box(0.2, 0.16, 0.12, M(0x2a6a3a)), 0, -0.09, 0));
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M(0xf0a020)); m.scale.set(1, 1.25, 1); m.position.set(-0.05 + i * 0.05, 0.0, (i % 2) * 0.03 - 0.015); g.add(m); }
  return g;
}

// ---------- decor : briques de base
function house(w, h, d, col, roof = 0x8a8e94) {
  const g = new THREE.Group();
  g.add(at(box(w, h, d, M(col)), 0, h / 2, 0));
  const r = at(box(w + 0.3, 0.08, d + 0.4, M(roof, { metalness: 0.3, roughness: 0.5 })), 0, h + 0.05, 0); r.rotation.x = 0.06; g.add(r);
  const win_ = M(0x2a2420), sh = M([0x2a8a5a, 0x3a6ab8, 0xc84a3a][Math.floor(hash(w * 9 + h) * 3)]);
  for (let i = 0; i < Math.floor(w / 1.6); i++) {
    const x = -w / 2 + 0.9 + i * 1.6;
    g.add(at(box(0.55, 0.65, 0.04, win_), x, h * 0.6, d / 2 + 0.01));
    g.add(at(box(0.18, 0.7, 0.05, sh), x - 0.38, h * 0.6, d / 2 + 0.02)); g.add(at(box(0.18, 0.7, 0.05, sh), x + 0.38, h * 0.6, d / 2 + 0.02));
  }
  g.add(at(box(0.8, 1.6, 0.05, M(0x5a3a22)), w / 2 - 0.8, 0.8, d / 2 + 0.01));
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
function stall(col) {
  const g = new THREE.Group();
  g.add(at(box(1.4, 0.08, 0.7, M(0x8a6a44)), 0, 0.8, 0));
  for (const x of [-0.62, 0.62]) for (const z of [-0.28, 0.28]) g.add(at(box(0.06, 0.8, 0.06, M(0x6a4a2a)), x, 0.4, z));
  const umb = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.45, 8), M(col)); umb.position.y = 2.15; g.add(umb);
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), M(0xdddddd)), 0, 1.5, 0));
  const fr = [0xf0a020, 0xf4d03a, 0x6aa83a, 0xd84a2a];
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M(fr[i % 4])); m.position.set(-0.55 + (i % 9) * 0.135, 0.89 + Math.floor(i / 9) * 0.06, -0.12 + Math.floor(i / 9) * 0.2); g.add(m); }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
function bench(col = 0x7a5a3a) {
  const g = new THREE.Group(); const m = M(col);
  g.add(at(box(1.4, 0.06, 0.4, m), 0, 0.44, 0)); g.add(at(box(1.4, 0.35, 0.05, m), 0, 0.72, -0.2));
  for (const x of [-0.6, 0.6]) g.add(at(box(0.06, 0.44, 0.36, M(0x3a3a3a)), x, 0.22, 0));
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g;
}
function plasticChair(col) {
  const g = new THREE.Group(); const m = M(col, { roughness: 0.35 });
  g.add(at(box(0.44, 0.05, 0.42, m), 0, 0.44, 0)); g.add(at(box(0.44, 0.42, 0.05, m), 0, 0.68, -0.2));
  for (const x of [-0.19, 0.19]) for (const z of [-0.18, 0.18]) g.add(at(box(0.04, 0.44, 0.04, m), x, 0.22, z));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function plasticTable(col = 0xc8c4bc) {
  const g = new THREE.Group(); const m = M(col, { roughness: 0.35 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 20), m), 0, 0.72, 0));
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), m), 0, 0.36, 0));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function bottle(col = 0x2a6a2a) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.24, 8), M(col, { roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.9 })); b.position.y = 0.86; return b; }
function damier() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#3a2416' : '#e8d4a8'; g.fillRect(i * 32, j * 32, 32, 32); }
  const t = canvasTex(c);
  const b = new THREE.Group();
  b.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.42), [M(0x6a4a2a), M(0x6a4a2a), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), M(0x6a4a2a), M(0x6a4a2a), M(0x6a4a2a)]));
  const pw = M(0xf4f0e8), pb = M(0x1a1a1a);
  for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.012, 12), i < 7 ? pw : pb); p.position.set(-0.184 + ((i * 3) % 8) * 0.0525, 0.018, (i < 7 ? 0.13 : -0.13) + (i % 2) * 0.05 * (i < 7 ? 1 : -1)); b.add(p); }
  return b;
}
function mangoTree(s = 1) {
  const g = new THREE.Group(); const tm = M(0x5a3a22);
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.4, 8), tm), 0, 1.2, 0));
  for (const [x, y, z, r] of [[0, 3.2, 0, 1.6], [1.1, 2.9, 0.4, 1.1], [-1.1, 3.0, -0.2, 1.2], [0.3, 3.0, 1.0, 1.0], [-0.4, 3.9, 0.2, 1.0], [0.5, 3.4, -0.9, 1.0]]) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), M(0x2f6a2a, { flatShading: true })); c.position.set(x, y, z); g.add(c);
  }
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), M(i % 3 ? 0x8ab83a : 0xf0a020)); m.scale.y = 1.3; const a = i * 2.4; m.position.set(Math.cos(a) * 1.3, 2.3 + hash(i) * 0.6, Math.sin(a) * 1.3); g.add(m); }
  g.scale.setScalar(s); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g;
}
function ground(scene, size, col, amp = 0.0, seed = 3) {
  const gp = L.groundPlane(size, 60, col, amp, seed); scene.add(gp); return gp;
}
function bulbString(scene, a, b, n, sag = 0.4) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd890).multiplyScalar(2.2) });
  const wire = M(0x111111); const bulbs = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = new THREE.Vector3().lerpVectors(a, b, u); p.y -= sag * Math.sin(Math.PI * u);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), m); s.position.copy(p); s.position.y -= 0.06; scene.add(s); bulbs.push(s);
    if (i < n) { const q = new THREE.Vector3().lerpVectors(a, b, (i + 1) / n); q.y -= sag * Math.sin(Math.PI * (i + 1) / n); scene.add(L.beam ? L.beam(p, q, 0.01, wire) : new THREE.Object3D()); }
  }
  return bulbs;
}
function sign(text, w, h, bg = '#c8302a', fg = '#fff4d0') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 14; g.strokeRect(14, 14, c.width - 28, c.height - 28);
  g.fillStyle = fg; g.font = `900 ${c.height * 0.5}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 4);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasTex(c), roughness: 0.7 }));
}

// ---------- pose helpers
const stand = (h, t, o = {}) => h.pose({ aL: [0.05, 0.1], aR: [0.05, 0.1], eL: 0.15, eR: 0.15, lean: 0.01 * Math.sin(t * 1.3), hp: o.hp ?? 0, hy: o.hy ?? 0, ...o });
function walkAlong(h, t, t0, x0, z0, x1, z1, speed = 1.0) {
  const D = Math.hypot(x1 - x0, z1 - z0), u = clamp((t - t0) * speed / D, 0, 1), moving = u > 0 && u < 1;
  const ry = Math.atan2(x1 - x0, z1 - z0);
  h.place(lerp(x0, x1, u), 0, lerp(z0, z1, u), ry);
  if (moving) h.pose(L.walkPose((t - t0) * 7.5 * speed, 0.9)); else stand(h, t);
  return moving;
}

// ======================= DECOR 1 : la rue / le marche (jour, laterite)
function streetWorld() {
  const B = base({ sky: [0x3f8ee0, 0xf4dcb0, 0x9cc8f0], fog: [0xf0d8b0, 25, 70], hemi: [0xdfe8ff, 0x8a5a3a, 1.1], sun: [0xfff0d0, 2.6, [8, 14, 6]], shadowSize: 14, target: [0, 0, -6], bloom: [0.25, 0.4, 0.92], exposure: 1.0 });
  const { scene } = B;
  ground(scene, 160, 0xb5562a, 0.04, 2);
  const cols = [0xeedcb4, 0x9ccab8, 0xeaa87c, 0xd8d0c8, 0xf0e08a, 0xc8a8d8];
  for (let i = 0; i < 9; i++) {
    for (const s of [-1, 1]) {
      const w = 3.2 + hash(i * 3 + s) * 1.4, h = 2.6 + hash(i * 5 + s) * 1.8;
      const hs = house(w, h, 3, cols[(i * 2 + (s > 0 ? 1 : 0)) % cols.length]);
      hs.position.set(s * 6.2, 0, 8 - i * 4.4); hs.rotation.y = -s * Math.PI / 2; scene.add(hs);
    }
  }
  const stalls = [];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const st = stall([0xd8402a, 0x2a7ad8, 0xf0c030, 0x2a9a5a][(i + (s > 0)) % 4]); st.position.set(s * 3.6, 0, 4 - i * 6); st.rotation.y = -s * Math.PI / 2; scene.add(st); stalls.push(st); }
  for (let i = 0; i < 5; i++) { const p = L.makePalm(4.5 + hash(i) * 1.5, i); p.position.set((i % 2 ? 1 : -1) * 4.8, 0, 2 - i * 7.5); scene.add(p); }
  const bn = bench(); bn.position.set(-2.4, 0, -4.9); bn.rotation.y = Math.PI / 2; scene.add(bn);
  return B;
}
SETS.rue = () => {
  const B = streetWorld(); const { scene, cam } = B;
  const li = lionel(); scene.add(li.root);
  const crit = critter(); scene.add(crit.g);
  // foule : chacun son chiffre
  const crowd = [];
  const nums = [12, 4, 31, 8, 56, 19, 3, 27, 40, 7, 15, 22];
  for (let i = 0; i < 12; i++) {
    const h = extra(i); scene.add(h.root);
    const lane = (i % 4) - 1.5, dir = i % 2 ? 1 : -1;
    crowd.push({ h, x: lane * 0.9 + (hash(i) - 0.5) * 0.4, z0: dir > 0 ? -22 + hash(i * 7) * 10 : 6 - hash(i * 7) * 10, dir, sp: 0.7 + hash(i * 3) * 0.4, ph: hash(i) * 6, c: counter(scene, h, [[0, nums[i]]]) });
  }
  const pastor = extra(20, { top: 0xf4f4f4, jacket: 0x1a1a24, bottom: 0x1a1a24, hairStyle: 'bald', beard: 'side' }); scene.add(pastor.root);
  const seller = extra(21, { hairStyle: 'wrap', hair: 0xe8502a, robe: 0xf0a020, top: 0xf0a020 }); scene.add(seller.root); seller.place(3.0, 0, -2.0, -Math.PI / 2);
  const cpA = extra(22, { top: 0xd84a8a }), cpB = extra(23, { top: 0x3a8ad8, hairStyle: 'short' });
  scene.add(cpA.root, cpB.root); cpA.place(-2.4, 0, -5.25, Math.PI / 2); cpB.place(-2.4, 0, -4.55, Math.PI / 2);
  const cs = [counter(scene, pastor, [[0, 87]]), counter(scene, seller, [[0, 23]]), counter(scene, cpA, [[0, 1]]), counter(scene, cpB, [[0, 1]])];
  const tZero = wordT('s02', 'zéro');
  const lc = counter(scene, li, [[0, 0]], { style: () => 'dim', drop: tZero - 0.25 });
  const lookers = [crowd[1], crowd[2], crowd[4], crowd[6], crowd[9]];
  return {
    ...B, update(t) {
      // Lionel : fixe en gros plan (s02), puis marche dans le marche
      if (t < C.s03) { li.place(0.4, 0, 1.5, 0); stand(li, t, { hp: -0.05 }); }
      else if (t < C.s04) walkAlong(li, t, C.s03, 0.4, 1.5, 0.1, -9, 1.0);
      else if (t < C.s05) walkAlong(li, t, C.s04, -3.15, -3.6, -3.15, -7, 0.9);
      else { li.place(0.3, 0, -6.0, 0); stand(li, t, { hp: 0.1, hy: 0.15 * Math.sin(t * 0.8) }); }
      li.face(0, t < C.s03 ? 'neutral' : 'sad', t);
      // la bete suit Lionel
      crit.g.position.set(li.root.position.x + 0.55, 0, li.root.position.z + 0.3); crit.g.rotation.y = li.root.rotation.y; crit.update(t, 0, {});
      crit.g.visible = t > C.s03;
      for (const p of crowd) {
        let z = p.z0 + p.dir * p.sp * t;
        const li_ = lookers.indexOf(p);
        if (t > C.s05 && li_ >= 0) { // ils s'arretent et levent les yeux vers le 0 de Lionel
          const ARC = [[-1.0, -4.7], [-0.1, -4.3], [0.9, -4.5], [1.7, -5.1], [-1.7, -5.3]];
          const [px, pz] = ARC[li_];
          const ry = Math.atan2(li.root.position.x - px, li.root.position.z - pz);
          p.h.place(px, 0, pz, ry); stand(p.h, t, { hp: -0.22 * sstep(C.s05, C.s05 + 0.6, t) });
          p.h.face(0, 'neutral', t);
        } else {
          p.h.place(p.x, 0, z, p.dir > 0 ? Math.PI : 0); p.h.pose(L.walkPose(t * 7 * p.sp + p.ph, 0.85)); p.h.face(0, 'neutral', t);
        }
      }
      walkAlong(pastor, t, C.s03 - 0.3, -0.9, -14, -0.6, 4, 1.1); pastor.face(0, 'happy', t);
      stand(seller, t, { aR: [0.5 + 0.3 * Math.sin(t * 3), 0.2], eR: 1.2 }); seller.face(0, 'happy', t);
      const look = 0.4 * Math.sin(t * 0.7);
      cpA.pose(L.sitPose(0.46, { hy: -0.35 + 0.05 * look, aL: [0.6, 0.1], eL: 0.9 })); cpB.pose(L.sitPose(0.46, { hy: 0.35 - 0.05 * look, aR: [0.6, 0.1], eR: 0.9 }));
      cpA.face(0, 'happy', t); cpB.face(0, 'happy', t);
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: 0, p: [0.5, 11, 9], l: [0, 0, -6], f: 50 }, { t: C.s02 - 0.05, p: [0.4, 7, 5.5], l: [0, 0.5, -4], f: 50 },
        { t: C.s02, p: [0.55, 1.78, 4.3], l: [0.4, 1.82, 1.5], f: 40 }, { t: C.s03 - 0.02, p: [0.5, 1.8, 3.8], l: [0.4, 1.85, 1.5], f: 40 },
        { t: C.s03, p: [1.7, 1.7, 3.9], l: [0.4, 1.4, 1.3], f: 46 }, { t: C.s04 - 0.02, lin: true, p: [1.5, 1.7, 1.4], l: [0.3, 1.4, -1.2], f: 46 },
        { t: C.s04, p: [-0.4, 1.15, -4.9], l: [-2.6, 1.2, -4.9], f: 44 }, { t: C.s05 - 0.02, p: [-0.5, 1.15, -4.7], l: [-2.6, 1.2, -4.95], f: 44 },
        { t: C.s05, p: [0.6, 0.55, -2.4], l: [0.3, 2.0, -6.0], f: 50 }, { t: SC.rue.end, p: [0.55, 0.65, -2.8], l: [0.3, 2.1, -6.0], f: 50 },
      ]);
      [...crowd.map(p => p.c), ...cs, lc].forEach(c => c.update(t, cam));
    }
  };
};

// ======================= DECOR 2 : le maquis (nuit)
SETS.maquis = () => {
  const B = base({ sky: [0x0a0c22, 0x2a1a30, 0x141432], fog: [0x141228, 10, 34], hemi: [0x6070b0, 0x201418, 0.55], sun: [0xffc890, 0.5, [-3, 8, 4]], shadowSize: 8, bloom: [0.85, 0.5, 0.75], exposure: 1.05 });
  const { scene, cam } = B;
  ground(scene, 80, 0x6a6460, 0.0);
  const wall = at(box(14, 3.2, 0.3, M(0xd8b07a)), 0, 1.6, -4.5); scene.add(wall);
  const sg = sign('MAQUIS CHEZ TANTIE', 4.6, 0.8); sg.position.set(0, 2.6, -4.33); scene.add(sg);
  for (const x of [-6.5, 6.5]) scene.add(at(box(0.3, 3.2, 10, M(0xc8a070)), x, 1.6, 0));
  const bulbs = [...bulbString(scene, new THREE.Vector3(-6.3, 3.0, -4.2), new THREE.Vector3(6.3, 3.0, -4.2), 16, 0.5), ...bulbString(scene, new THREE.Vector3(-6.3, 3.0, -4.2), new THREE.Vector3(5, 3.0, 4), 16, 0.6)];
  for (const [x, z] of [[-3, -2], [3, -2], [0, 1.5], [-3.5, 2.2]]) { const l = new THREE.PointLight(0xffc880, 1.9, 7, 1.4); l.position.set(x, 2.6, z); scene.add(l); }
  const tables = [[-3, -2], [3, -2.2], [-3.4, 2.0], [3.2, 1.6], [0.2, -0.2]];
  const people = [], cs = [];
  tables.forEach(([x, z], ti) => {
    const tb = plasticTable(); tb.position.set(x, 0, z); scene.add(tb);
    for (let k = 0; k < 3; k++) { const b = bottle([0x2a6a2a, 0x6a3a1a, 0xc8a020][k]); b.position.set(x + (k - 1) * 0.12, 0.86, z + 0.05 * k); scene.add(b); }
    const seats = ti === 4 ? 2 : 4;
    for (let k = 0; k < seats; k++) {
      const a = ti === 4 ? [Math.PI / 2, -Math.PI / 2][k] : k * Math.PI / 2 + 0.3;
      const ch = plasticChair(ti % 2 ? 0xf4f4f4 : 0xd83a2a); ch.position.set(x + Math.sin(a) * 0.75, 0, z + Math.cos(a) * 0.75); ch.rotation.y = a + Math.PI; scene.add(ch);
      if (ti !== 4) { const h = extra(ti * 4 + k + 1); h.place(ch.position.x, 0, ch.position.z, a + Math.PI); scene.add(h.root); people.push(h); cs.push(counter(scene, h, [[0, [9, 14, 6, 21, 33, 11, 5, 18, 26, 8, 12, 40, 17, 4, 29, 10][(ti * 4 + k) % 16]]])); }
    }
  });
  // la table de Lionel : au centre, la chaise a cote reste vide
  const li = lionel(); scene.add(li.root); li.place(0.2 + 0.75, 0, -0.2, -Math.PI / 2);
  const crit = critter(0.62); scene.add(crit.g);
  const lc = counter(scene, li, [[0, 0]], { style: () => 'dim' });
  return {
    ...B, update(t) {
      people.forEach((h, i) => { const tk = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); h.pose(L.sitPose(0.46, { aR: [0.5 + 0.4 * tk * (i % 2), 0.15], eR: 0.8 + 0.6 * tk, hy: 0.4 * Math.sin(t * 0.6 + i), lean: 0.05 * Math.sin(t * 1.2 + i) })); h.face(tk * 0.4 * (i % 3 === 0), i % 2 ? 'joy' : 'happy', t); });
      li.pose(L.sitPose(0.46, { aL: [0.75, 0.1], eL: 1.0, aR: [0.75, -0.05], eR: 1.0, hp: 0.12, lean: 0.12 })); li.face(0, t > C.s07 ? 'happy' : 'sad', t);
      // la bete saute sur la chaise vide (s07)
      const j = clamp((t - C.s07 - 0.2) / 0.55, 0, 1);
      const x0 = -1.6, x1 = 0.2 - 0.75; const y = t < C.s07 ? 0 : 0.47 * sstep(0, 1, j) + Math.sin(Math.PI * j) * 0.5;
      crit.g.position.set(lerp(x0, x1, sstep(0, 1, j)), y, -0.2 + (t < C.s07 ? 0.6 : 0.0)); crit.g.rotation.y = t < C.s07 + 0.8 ? Math.PI / 2 : Math.PI / 2 + 0.3 * sstep(C.s08, C.s08 + 0.5, t) + 0.0;
      crit.update(t, 0, { wave: win(t, C.s07 + 0.9, C.s08 - 0.2, 0.2, 0.3) });
      bulbs.forEach((b, i) => b.material.color.setScalar(1));
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: SC.maquis.start, p: [0.4, 1.7, 4.6], l: [0.4, 0.9, -0.2], f: 44 }, { t: C.s07 - 0.02, p: [0.3, 1.5, 3.4], l: [0.4, 0.9, -0.2], f: 44 },
        { t: C.s07, p: [0.2, 1.55, 3.9], l: [0.2, 1.0, -0.2], f: 44 }, { t: C.s08 - 0.02, p: [0.2, 1.5, 3.6], l: [0.2, 1.0, -0.2], f: 44 },
        { t: C.s08, p: [0.45, 1.15, 0.6], l: [-0.55, 0.95, -0.2], f: 42 }, { t: SC.maquis.end, p: [0.4, 1.15, 0.5], l: [-0.55, 0.97, -0.2], f: 42 },
      ]);
      [...cs, lc].forEach(c => c.update(t, cam));
    }
  };
};

// ======================= DECOR 3 : la maison de retraite (cour, manguier) — sert aussi pour « retour »
function homeWorld(o = {}) {
  const B = base({ sky: o.sky ?? [0x4a96e0, 0xf6e6c8, 0xa8d0f0], fog: [0xf0e4c8, 18, 60], hemi: [0xe8f0ff, 0x6a5a3a, 1.05], sun: [o.sunCol ?? 0xfff2d8, o.sunK ?? 2.4, [6, 11, 7]], shadowSize: 9, target: [0, 0, -1], bloom: [0.25, 0.4, 0.92], exposure: o.exposure ?? 1.0 });
  const { scene } = B;
  ground(scene, 120, 0x7a9a4a, 0.05, 5);
  scene.add(at(box(9, 0.04, 3.2, M(0xc8b8a0)), 0, 0.02, -2.6)); // terrasse
  const bld = new THREE.Group(); scene.add(bld); bld.position.set(0, 0, -4.6);
  bld.add(at(box(12, 3.6, 0.4, M(0xf2e6cc)), 0, 1.8, 0));
  bld.add(at(box(12.6, 0.15, 2.0, M(0xa84a2a)), 0, 3.7, 0.6));
  const winM = new THREE.MeshStandardMaterial({ color: 0x9cc0d8, roughness: 0.1, metalness: 0.2 });
  for (const x of [-4, -1.2, 1.6, 4.4]) { bld.add(at(box(1.1, 1.3, 0.06, winM), x, 1.75, 0.22)); for (const s of [-1, 1]) bld.add(at(box(0.45, 1.35, 0.06, M(0x2a8a5a)), x + s * 0.8, 1.75, 0.24)); }
  bld.add(at(box(1.1, 2.2, 0.06, M(0x5a3a22)), -2.6, 1.1, 0.22));
  const sg = sign('MAISON DE RETRAITE « LES MANGUIERS »', 4.2, 0.42, '#f2e6cc', '#2a6a4a'); sg.position.set(0, 3.15, 0.21); bld.add(sg);
  bld.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const tree = mangoTree(1.05); tree.position.set(2.6, 0, -1.4); scene.add(tree);
  // portail
  const gate = new THREE.Group(); gate.position.set(-1.0, 0, 5.5); scene.add(gate);
  for (const x of [-1.3, 1.3]) gate.add(at(box(0.45, 2.2, 0.45, M(0xe8dcc4)), x, 1.1, 0));
  for (const s of [-1, 1]) { const w = at(box(3.5, 1.4, 0.25, M(0xe8dcc4)), s * 3.3, 0.7, 0); gate.add(w); }
  const leaf = new THREE.Group(); leaf.position.set(-1.1, 0, 0); gate.add(leaf);
  for (let i = 0; i < 9; i++) leaf.add(at(box(0.04, 1.6, 0.04, M(0x2a2a2a, { metalness: 0.5 })), 0.12 + i * 0.12, 0.9, 0));
  leaf.add(at(box(1.1, 0.05, 0.05, M(0x2a2a2a)), 0.55, 1.6, 0)); leaf.add(at(box(1.1, 0.05, 0.05, M(0x2a2a2a)), 0.55, 0.3, 0));
  // table et chaises pres de la fenetre, sous le manguier
  const tb = new THREE.Group(); tb.position.set(1.6, 0, -2.4); scene.add(tb);
  tb.add(at(box(0.8, 0.05, 0.8, M(0x8a6a44)), 0, 0.7, 0)); for (const x of [-0.34, 0.34]) for (const z of [-0.34, 0.34]) tb.add(at(box(0.05, 0.7, 0.05, M(0x6a4a2a)), x, 0.35, z));
  const dm = damier(); dm.position.set(0, 0.74, 0); tb.add(dm);
  const chE = plasticChair(0xf4f4f4); chE.position.set(1.6, 0, -3.05); scene.add(chE);
  const chL = plasticChair(0xf4f4f4); chL.position.set(1.6, 0, -1.75); chL.rotation.y = Math.PI; scene.add(chL);
  tb.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return { ...B, tree, leaf, dm, tb, chE, chL };
}
function cardDay(K, text, a, b) { return K(text, { w: 0.9, h: 0.2, border: '#ffffff', color: '#ffffff', bg: 'rgba(20,16,12,0.55)' }, t => win(t, a, b, 0.08, 0.1), 0.62, 0.36); }
SETS.retraite = () => {
  const B = homeWorld(); const { scene, cam } = B;
  const li = lionel(); scene.add(li.root);
  const ed = edmond(); scene.add(ed.root); ed.place(1.6, 0, -3.05, 0);
  const crit = critter(0.6); scene.add(crit.g);
  const bg = bag(); scene.add(bg);
  const photo = new THREE.Group(); photo.add(at(box(0.16, 0.12, 0.01, M(0x6a4a2a)), 0, 0, 0)); photo.add(at(box(0.13, 0.09, 0.012, M(0xd8c8a0)), 0, 0, 0.002)); ed.hand.L.add(photo); photo.position.set(0, -0.1, 0.06); photo.rotation.x = -1.2;
  const tUn = C.n12;
  const ec = counter(scene, ed, [[0, 0], [tUn, 1]]);
  const lc = counter(scene, li, [[0, 0]], { style: () => 'dim' });
  const K = cardsMgr(scene, cam);
  const m1 = C.s13, m2 = C.s13 + (C.s14 - C.s13) * 0.4, m3 = C.s13 + (C.s14 - C.s13) * 0.72;
  cardDay(K, 'LUNDI', m1, m2); cardDay(K, 'MERCREDI', m2, m3); cardDay(K, 'SAMEDI', m3, C.s14);
  return {
    ...B, update(t) {
      const seated = t >= C.s11;
      // Lionel : entre par le portail (s09), s'arrete en voyant Edmond (s10), s'assoit (s11)
      if (t < C.s10) { walkAlong(li, t, C.s09 - 0.3, -0.8, 6.5, -0.3, 1.8, 1.2); }
      else if (t < C.s11) { walkAlong(li, t, C.s10, -0.3, 1.8, 0.9, -0.2, 0.6); }
      else { li.place(1.6, 0, -1.75, Math.PI); }
      if (seated) {
        const shake = win(t, C.s17, SC.retraite.end, 0.3, 0.1);
        li.pose(L.sitPose(0.46, { aL: [0.9, 0.1], eL: 0.9, aR: [0.9 + 0.3 * shake, -0.05], eR: 0.9 - 0.6 * shake, hp: t > C.s16 && t < C.s17 ? -0.55 : 0.18, lean: 0.12 }));
      }
      li.face(0, t > C.s12 && t < C.s16 ? 'happy' : 'sad', t);
      // sac de mangues : a la main, puis pose sur la table
      if (!seated) { li.hand.L.getWorldPosition(P3); bg.position.copy(P3); bg.position.y -= 0.02; } else bg.position.set(1.95, 0.75, -2.2);
      // Edmond
      const laugh = win(t, tUn, tUn + 1.5, 0.1, 0.4) + win(t, C.s17, SC.retraite.end, 0.3, 0.2);
      const story = win(t, C.s13, C.s16, 0.3, 0.3);
      const showPhoto = win(t, C.s14, C.s15, 0.2, 0.2);
      ed.pose(L.sitPose(0.46, { aR: [0.5 + 0.6 * story * (0.5 + 0.5 * Math.sin(t * 3.3)) + 0.5 * win(t, C.s17, 99, 0.3, 0.1), 0.15], eR: 0.6 + 0.8 * story + 0.3 * win(t, C.s17, 99, 0.3, 0.1), aL: [0.4 + 0.9 * showPhoto, 0.1], eL: 0.6 + 0.5 * showPhoto, hp: (t < C.s11 ? 0.2 : 0) - 0.08 * laugh, lean: 0.06 * laugh * Math.sin(t * 14) + (t < C.s11 ? 0.15 : 0) }));
      ed.face(story * 0.5 * (0.5 + 0.5 * Math.sin(t * 9)) + laugh * 0.4, laugh > 0.3 ? 'joy' : (seated ? 'happy' : 'sad'), t);
      photo.visible = showPhoto > 0.05;
      ed.cane.visible = !seated;
      // la bete : suit Lionel, puis dort sur les genoux d'Edmond (s15)
      if (t < C.s15) { crit.g.position.set(li.root.position.x - 0.5, 0, li.root.position.z + 0.2); crit.g.rotation.y = li.root.rotation.y; crit.update(t, 0, {}); crit.g.visible = !seated; }
      else { crit.g.visible = true; crit.g.position.set(1.6, 0.62, -2.8); crit.g.rotation.y = 0; crit.g.scale.setScalar(0.45); crit.update(t * 0.2, 0, { squint: true }); crit.eyes.forEach(e => e.scale.y = 0.12); }
      if (t >= C.s16) crit.g.visible = t < C.s16 ? true : false;
      // le manguier bouge un peu
      B.tree.rotation.z = 0.01 * Math.sin(t * 0.9);
      B.leaf.rotation.y = -1.2 * win(t, C.s09 - 0.4, C.s10, 0.6, 0.6);
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: SC.retraite.start, p: [-0.6, 1.4, 9.0], l: [-0.8, 1.2, 4.5], f: 46 }, { t: C.s10 - 0.02, p: [-0.4, 1.6, 4.6], l: [-0.3, 1.2, 1.0], f: 46 },
        { t: C.s10, p: [0.7, 1.5, -0.4], l: [1.6, 1.35, -3.05], f: 40 }, { t: C.s11 - 0.02, p: [0.8, 1.5, -0.8], l: [1.6, 1.38, -3.05], f: 40 },
        { t: C.s11, p: [4.4, 1.9, -2.3], l: [1.6, 1.0, -2.4], f: 42 }, { t: C.s12 - 0.02, p: [4.2, 1.85, -2.3], l: [1.6, 1.0, -2.4], f: 42 },
        { t: C.s12, p: [2.1, 1.55, -1.8], l: [1.6, 1.45, -3.05], f: 40 }, { t: C.s13 - 0.02, p: [2.05, 1.55, -1.9], l: [1.6, 1.47, -3.05], f: 40 },
        { t: m1, p: [-0.6, 1.6, 0.2], l: [1.6, 0.95, -2.4], f: 44 }, { t: m2 - 0.02, p: [-0.4, 1.6, 0.0], l: [1.6, 0.95, -2.4], f: 44 },
        { t: m2, p: [1.9, 1.7, 0.4], l: [1.6, 1.0, -2.6], f: 44 }, { t: m3 - 0.02, p: [1.85, 1.7, 0.2], l: [1.6, 1.0, -2.6], f: 44 },
        { t: m3, p: [1.6, 4.2, -1.0], l: [1.6, 0.6, -2.4], f: 44 }, { t: C.s14 - 0.02, p: [1.6, 3.8, -1.2], l: [1.6, 0.6, -2.4], f: 44 },
        { t: C.s14, p: [1.95, 1.6, -1.3], l: [1.55, 1.15, -3.0], f: 36 }, { t: C.s15 - 0.02, p: [1.9, 1.55, -1.45], l: [1.55, 1.15, -3.0], f: 36 },
        { t: C.s15, p: [-0.1, 1.3, -1.7], l: [1.6, 0.85, -2.9], f: 40 }, { t: C.s16 - 0.02, p: [0.1, 1.28, -1.85], l: [1.6, 0.85, -2.9], f: 40 },
        { t: C.s16, p: [1.72, 0.98, -2.25], l: [1.6, 1.95, -1.75], f: 50 }, { t: C.s17 - 0.02, p: [1.72, 0.96, -2.22], l: [1.6, 2.0, -1.75], f: 50 },
        { t: C.s17, p: [3.9, 1.5, -1.9], l: [1.6, 1.05, -2.4], f: 42 }, { t: SC.retraite.end, p: [3.7, 1.45, -1.95], l: [1.6, 1.05, -2.4], f: 42 },
      ]);
      K.update(t);
      ec.update(t, cam); lc.update(t, cam);
    }
  };
};

// ======================= DECOR 4 : le couloir (froid, neons)
SETS.couloir = () => {
  const B = base({ bg: 0x1a2228, fog: [0x1a2430, 9, 22], hemi: [0xc8e0ff, 0x2a3440, 0.75], sun: [0xd8ecff, 0.6, [2, 6, 3]], shadowSize: 6, bloom: [0.55, 0.4, 0.85], exposure: 1.0 });
  const { scene, cam } = B;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(4, 30), M(0xb8c4c8, { roughness: 0.25 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  scene.add(at(box(0.2, 3, 30, M(0xdce8ec)), 1.6, 1.5, 0));
  scene.add(at(box(3.4, 0.1, 30, M(0xe8f0f2)), 0, 3.0, 0));
  scene.add(at(box(0.05, 0.25, 30, M(0x6a9ab0)), -1.49, 0.12, 0)); scene.add(at(box(0.05, 0.25, 30, M(0x6a9ab0)), 1.49, 0.12, 0));
  for (let i = 0; i < 6; i++) { scene.add(at(box(0.25, 0.04, 1.4, G(0xeaf6ff, 1.6)), 0, 2.93, 4 - i * 4)); const l = new THREE.PointLight(0xdcefff, 2.0, 6, 1.4); l.position.set(0, 2.7, 4 - i * 4); scene.add(l); }
  for (let i = 0; i < 4; i++) scene.add(at(box(0.06, 2.1, 0.95, M(0x5a7a8a)), 1.47, 1.05, 2 - i * 4));
  // la vitre de la chambre d'Edmond (mur gauche) : on voit Edmond assis dedans
  const room = new THREE.Group(); room.position.set(-1.6, 0, -0.5); scene.add(room);
  room.add(at(box(0.25, 1.1, 1.6, new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.18, roughness: 0.05 })), 0, 1.5, 0));
  scene.add(at(box(2.6, 3, 0.15, M(0xf0e6d0)), -2.9, 1.5, 0.4)); scene.add(at(box(2.6, 3, 0.15, M(0xf0e6d0)), -2.9, 1.5, -1.4));
  scene.add(at(box(0.15, 3, 2, M(0xf0e6d0)), -4.1, 1.5, -0.5));
  const rl = new THREE.PointLight(0xffe2b0, 2.0, 4, 1.4); rl.position.set(-2.8, 2.3, -0.5); scene.add(rl);
  // mur gauche en morceaux autour de la vitre
  scene.add(at(box(0.2, 3, 14, M(0xdce8ec)), -1.6, 1.5, 7.5)); scene.add(at(box(0.2, 3, 14, M(0xdce8ec)), -1.6, 1.5, -8.5));
  scene.add(at(box(0.2, 0.95, 1.6, M(0xdce8ec)), -1.6, 0.47, -0.5)); scene.add(at(box(0.2, 0.95, 1.6, M(0xdce8ec)), -1.6, 2.52, -0.5));
  const ed = edmond(); scene.add(ed.root); ed.place(-2.9, 0, -0.6, Math.PI / 2 + 0.3); const ch = plasticChair(0xf4f4f4); ch.position.set(-2.95, 0, -0.6); ch.rotation.y = Math.PI / 2 + 0.3; scene.add(ch);
  const li = lionel(); scene.add(li.root);
  const aw = awa(); scene.add(aw.root);
  const tDrop = C.s20 + 0.8;
  const ec = counter(scene, ed, [[0, 1], [tDrop, 0]]);
  const lc = counter(scene, li, [[0, 0]], { style: () => 'dim' });
  const ac = counter(scene, aw, [[0, 6]]);
  return {
    ...B, update(t) {
      // Lionel sort de la chambre et marche vers la camera ; Awa arrive et l'arrete
      if (t < C.s19) walkAlong(li, t, C.s18 - 0.2, -0.6, -1.2, -0.1, 1.4, 0.9); else li.place(-0.1, 0, 1.4, 0.1);
      if (t >= C.s19) { stand(li, t, { hp: 0.1 + 0.2 * sstep(C.s20, C.s20 + 1, t), hy: -0.6 * win(t, C.s20 + 0.2, C.s20 + 2.2, 0.4, 0.5) }); }
      li.face(0, 'sad', t);
      if (t < C.s19 - 0.3) walkAlong(aw, t, C.s18 + 0.4, 0.8, 6, 0.4, 2.3, 1.2); else aw.place(0.4, 0, 2.3, Math.PI + 0.25);
      if (t >= C.s19 - 0.3) { const sp = talkK(t, 'awa'); stand(aw, t, { aR: [0.3 + 0.5 * sp * (0.5 + 0.5 * Math.sin(t * 3)), 0.2], eR: 0.4 + 0.6 * sp, aL: [0.2 + 0.4 * win(t, C.s19 + 2.5, C.s20, 0.3, 0.3), 0.3], eL: 0.6, hp: 0.05 }); }
      aw.face(env('awa', t), 'sad', t);
      ed.pose(L.sitPose(0.46, { hp: 0.15, aL: [0.5, 0.1], eL: 0.9, aR: [0.5, 0.1], eR: 0.9 })); ed.face(0, 'neutral', t);
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: SC.couloir.start, p: [0.3, 1.5, 5.2], l: [-0.2, 1.2, -1.0], f: 44 }, { t: C.s19 - 0.02, p: [0.25, 1.5, 4.6], l: [-0.1, 1.25, 0.6], f: 44 },
        { t: C.s19, p: [-1.1, 1.6, 1.15], l: [0.4, 1.6, 2.3], f: 36 }, { t: C.s20 - 0.02, p: [-1.05, 1.6, 1.25], l: [0.4, 1.6, 2.3], f: 36 },
        { t: C.s20, p: [1.15, 1.75, 1.3], l: [-1.6, 1.55, -0.5], f: 44 }, { t: SC.couloir.end, p: [1.05, 1.75, 1.0], l: [-1.7, 1.55, -0.5], f: 44 },
      ]);
      [ec, lc, ac].forEach(c => c.update(t, cam));
    }
  };
};

// ======================= DECOR 5 : le retour (meme cour, lumiere plus douce), puis la chaise vide
SETS.retour = () => {
  const B = homeWorld({ sunCol: 0xffe6c0, sunK: 2.1 }); const { scene, cam } = B;
  const li = lionel(); scene.add(li.root);
  const ed = edmond(); scene.add(ed.root); ed.place(1.6, 0, -3.05, 0);
  const crit = critter(0.6); scene.add(crit.g);
  const bg = bag(); scene.add(bg);
  const ec = counter(scene, ed, [[0, 0], [C.s22 - 0.6, 1]], { hide: t => t >= C.s23 });
  const lc = counter(scene, li, [[0, 0]], { style: () => 'dim' });
  return {
    ...B, update(t) {
      if (t < C.s22) walkAlong(li, t, C.s21 - 0.2, -0.8, 6.5, -0.2, 2.2, 1.25); else if (t < C.s23) { li.place(1.6, 0, -1.75, Math.PI); li.pose(L.sitPose(0.46, { aL: [0.9, 0.1], eL: 0.9, aR: [0.9, -0.05], eR: 0.9, hp: 0.1 })); }
      else { li.place(0.6, 0, -1.2, -2.6); stand(li, t, { hp: 0.15 }); }
      li.face(0, t > C.s22 && t < C.s23 ? 'happy' : 'sad', t);
      if (t < C.s22) { li.hand.L.getWorldPosition(P3); bg.position.copy(P3); bg.position.y -= 0.02; bg.visible = true; } else if (t < C.s23) bg.position.set(1.95, 0.75, -2.2); else bg.visible = false;
      const sp = talkK(t, 'edmond');
      ed.root.visible = t < C.s23;
      ed.pose(L.sitPose(0.46, { aR: [0.5 + 0.5 * sp, 0.15], eR: 0.6 + 0.6 * sp, aL: [0.4, 0.1], eL: 0.6, hp: 0.02 })); ed.face(env('edmond', t), 'happy', t);
      ed.cane.visible = false;
      B.dm.visible = t < C.s23;
      crit.g.position.set(li.root.position.x - 0.5, 0, li.root.position.z + 0.2); crit.g.rotation.y = li.root.rotation.y; crit.update(t, 0, {});
      crit.g.visible = t < C.s22 || t >= C.s23;
      B.leaf.rotation.y = -1.2 * win(t, C.s21 - 0.6, C.s21 + 2.4, 0.6, 0.6);
      B.tree.rotation.z = 0.015 * Math.sin(t * 1.3);
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: SC.retour.start, p: [-0.6, 1.4, 9.0], l: [-0.8, 1.2, 4.5], f: 46 }, { t: C.s22 - 0.02, p: [-0.4, 1.5, 5.0], l: [-0.3, 1.2, 1.5], f: 46 },
        { t: C.s22, p: [1.72, 1.3, -2.1], l: [1.6, 1.27, -3.05], f: 38 }, { t: C.s23 - 0.02, p: [1.7, 1.3, -2.2], l: [1.6, 1.28, -3.05], f: 38 },
        { t: C.s23, p: [2.4, 1.2, -0.4], l: [1.6, 0.6, -3.05], f: 44 }, { t: SC.retour.end, p: [2.3, 1.15, -0.8], l: [1.6, 0.6, -3.05], f: 44 },
      ]);
      ec.update(t, cam); lc.update(t, cam);
    }
  };
};

// ======================= DECOR 6 : le cimetiere (coucher de soleil)
SETS.cimetiere = () => {
  const B = base({ sky: [0x6a2a5a, 0xf08a5a, 0xd85a6a], fog: [0xd87a6a, 14, 60], hemi: [0xffc8b0, 0x3a2a3a, 0.9], sun: [0xffa860, 2.2, [-10, 4, -8]], shadowSize: 10, target: [0, 0, -1], bloom: [0.5, 0.5, 0.82], exposure: 1.05 });
  const { scene, cam } = B;
  ground(scene, 140, 0x5a7a3a, 0.08, 9);
  const sunD = new THREE.Mesh(new THREE.CircleGeometry(6, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd0a0).multiplyScalar(1.6), fog: false })); sunD.position.set(-60, 12, -90); sunD.lookAt(0, 1, 0); scene.add(sunD);
  const stone = M(0xb8b0a8), stone2 = M(0x8a8680);
  for (let i = 0; i < 26; i++) {
    const x = (i % 6 - 2.5) * 1.8 + (hash(i) - 0.5) * 0.4, z = -2 - Math.floor(i / 6) * 2.2;
    if (Math.abs(x) < 1 && z > -3) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    if (i % 3 === 0) { g.add(at(box(0.08, 0.8, 0.08, stone), 0, 0.4, 0)); g.add(at(box(0.4, 0.08, 0.08, stone), 0, 0.58, 0)); }
    else g.add(at(box(0.5, 0.65 + hash(i) * 0.3, 0.12, i % 2 ? stone : stone2), 0, 0.35, 0));
    g.add(at(box(0.6, 0.08, 1.1, stone2), 0, 0.04, 0.5));
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  }
  // la tombe fraiche d'Edmond, avec des fleurs et l'echarpe… ici : un damier pose
  const grave = new THREE.Group(); grave.position.set(0, 0, -1.8); scene.add(grave);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x7a4a2a)); mound.scale.set(0.8, 0.35, 1.5); grave.add(mound);
  grave.add(at(box(0.08, 0.95, 0.08, M(0x6a4a2a)), 0, 0.47, -0.85)); grave.add(at(box(0.5, 0.08, 0.08, M(0x6a4a2a)), 0, 0.7, -0.85));
  const pl = sign('EDMOND', 0.4, 0.12, '#f2e6cc', '#3a2a1a'); pl.position.set(0, 0.52, -0.8); grave.add(pl);
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M([0xf0d040, 0xe85a3a, 0xffffff][i % 3])); f.position.set(-0.3 + (i % 3) * 0.3, 0.2, -0.3 + Math.floor(i / 3) * 0.3); grave.add(f); }
  const dm = damier(); dm.position.set(0.0, 0.22, 0.35); dm.rotation.set(-0.15, 0.3, 0); dm.scale.setScalar(0.7); grave.add(dm);
  for (let i = 0; i < 4; i++) { const p = L.makePalm(5 + hash(i) * 2, i); p.position.set((i % 2 ? 1 : -1) * (6 + i), 0, -10 - i * 3); scene.add(p); }
  const tr = mangoTree(1.1); tr.position.set(4.2, 0, -5); scene.add(tr);
  // portail du cimetiere
  const gate = new THREE.Group(); gate.position.set(0.6, 0, 7.0); scene.add(gate);
  for (const x of [-1.2, 1.2]) gate.add(at(box(0.4, 2.2, 0.4, M(0xd8ccb8)), x, 1.1, 0));
  gate.add(at(box(2.8, 0.25, 0.4, M(0xd8ccb8)), 0, 2.3, 0));
  const li = lionel(); scene.add(li.root); li.place(0, 0, -0.4, Math.PI);
  const crit = critter(0.6); scene.add(crit.g); crit.g.position.set(0.55, 0, -0.25); crit.g.rotation.y = Math.PI;
  const aw = awa(); scene.add(aw.root); aw.place(0.6, 0, 6.6, Math.PI);
  const tUn = C.n25;
  const lc = counter(scene, li, [[0, 0], [tUn, 1]], { style: v => v ? 'glow' : 'dim', glow: true });
  const ac = counter(scene, aw, [[0, 5]]);
  const fl = dust(scene, 40, 0, 1.2, -0.5, 3, 0xffe0a0);
  return {
    ...B, update(t) {
      const turn = sstep(C.s26 + 0.9, C.s26 + 1.8, t);
      li.root.rotation.y = Math.PI - turn * Math.PI * 0.92;
      stand(li, t, { hp: (t > tUn - 0.1 && t < C.s26 + 1.0 ? -0.45 * sstep(tUn - 0.1, tUn + 0.4, t) : 0.25) * (1 - turn) + 0.02 * turn, aL: [0.05, 0.1], aR: [0.05, 0.1] });
      li.face(0, t > tUn ? 'awe' : 'sad', t);
      const lookUp = sstep(C.s27, C.s27 + 0.8, t);
      crit.g.rotation.y = Math.PI - turn * 2.6; crit.update(t, 0, {}); crit.body.rotation.x = -0.45 * lookUp;
      stand(aw, t, { aL: [0.3, 0.1], eL: 1.2, aR: [0.3, -0.1], eR: 1.2, hp: 0.05 }); aw.face(0, 'sad', t);
      fl(t);
      scene.updateMatrixWorld(true);
      camKeys(cam, t, [
        { t: SC.cimetiere.start, p: [0.4, 2.2, 6.0], l: [0, 0.8, -1.2], f: 44 }, { t: C.s25 - 0.02, p: [0.3, 1.8, 3.6], l: [0, 0.9, -1.0], f: 44 },
        { t: C.s25, p: [0.0, 1.0, -2.6], l: [0, 1.95, -0.4], f: 46 }, { t: C.s26 + 1.05, p: [0.0, 1.05, -2.4], l: [0, 2.0, -0.4], f: 46 },
        { t: C.s26 + 1.07, p: [1.0, 1.8, -1.7], l: [0.6, 1.25, 6.6], f: 38 }, { t: C.s27 - 0.02, p: [0.95, 1.8, -1.9], l: [0.6, 1.3, 6.6], f: 34 },
        { t: C.s27, p: [0.35, 1.65, 1.8], l: [0, 1.8, -0.4], f: 40 }, { t: SC.cimetiere.end, p: [0.3, 1.7, 1.3], l: [0, 1.85, -0.4], f: 40 },
      ]);
      lc.update(t, cam); ac.update(t, cam);
    }
  };
};

const SHOTS = [['rue', 0, SC.maquis.start], ['maquis', SC.maquis.start, SC.retraite.start], ['retraite', SC.retraite.start, SC.couloir.start], ['couloir', SC.couloir.start, SC.retour.start], ['retour', SC.retour.start, SC.cimetiere.start], ['cimetiere', SC.cimetiere.start, 1e9]];
